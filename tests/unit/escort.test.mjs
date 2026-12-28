import assert from 'node:assert/strict';
import test from 'node:test';
import {createGame,snapshot,fromSnapshot} from '../../src/state.js';
import {describePlace,performInteraction,trackedQuest,objectives} from '../../src/quests.js';
import {acceptLesson,recordLesson} from '../../src/lessons.js';
import {CLASSES,PLACES} from '../../src/world.js';

function offer(role='knight',level=3){
  const g=createGame(role);
  g.player.level=level;
  Object.assign(g.quests,{hunt:'done',provisionIndex:2,provisionStage:'offer'});
  return g;
}
const joint=g=>performInteraction(g,'caretaker','provision-escort');

test('339 끈과 첫 호위를 함께 수락해도 수련 보고 전에는 기술을 받지 않는다',()=>{
  for(const role of Object.keys(CLASSES)){
    const g=offer(role);
    assert.ok(joint(g));
    assert.equal(joint(g),false);
    assert.equal(g.quests.provisionStage,'active');
    assert.equal(trackedQuest(g),'provision');
    for(let i=0;i<3;i++)recordLesson(g,'kill',g.monsters[0]);
    const h=fromSnapshot(snapshot(g));
    assert.equal(h.quests.lesson.progress,3);
    assert.equal(h.quests.provisionLoot,0);
    assert.ok(!h.player.learned.includes('opener'));
    Object.assign(h.player,{x:PLACES.trainer.x,y:PLACES.trainer.y+31});
    assert.ok(performInteraction(h,'trainer','lesson-report'));
    assert.equal(h.player.learned.filter(id=>id==='opener').length,1);
    assert.equal(trackedQuest(h),'provision');
  }
});
test('339 일반 수락과 수련 전환, 수동 고정은 존중한다',()=>{
  const low=offer('knight',2);
  assert.equal(joint(low),false);
  assert.ok(performInteraction(low,'caretaker','provision-accept'));
  assert.equal(low.quests.lesson,null);
  const g=offer('rogue',6);
  acceptLesson(g,'breath');
  assert.equal(joint(g),false);
  assert.equal(g.quests.lesson.id,'breath');
  const h=offer();
  h.quests.pausedLessons.opener=2;
  h.pinnedQuest='well';
  assert.ok(describePlace(h,'caretaker').actions.find(a=>a.id==='provision-escort').detail.includes('적 1마리'));
  assert.ok(joint(h));
  assert.equal(h.quests.lesson.progress,2);
  assert.equal(h.pinnedQuest,'well');
});

import {collectDrop} from '../../src/combat.js';
test('340 가죽 조사와 호위 처치를 구분하고 두 보상은 따로 지급한다',()=>{
  const g=offer();
  assert.ok(joint(g));
  const progress=()=>objectives(g).find(o=>o.id==='provision').text;
  for(let i=1;i<=8;i++){
    recordLesson(g,'kill',g.monsters[0]);
    if(i===3){
      assert.match(g.lessonNotice.text,/가죽/);
      assert.equal(progress(),'가죽 조사 2/8 · 첫 호위 3/3');
    }
    const d={kind:'wolf',coins:1,provision:2,x:g.player.x,y:g.player.y};
    g.drops.push(d);
    assert.ok(collectDrop(g,d));
  }
  assert.match(progress(),/단에게 첫 호위와 가죽/);
  Object.assign(g.player,{x:351,y:706});
  assert.ok(performInteraction(g,'trainer','lesson-report'));
  const restored=fromSnapshot(snapshot(g));
  assert.equal(restored.quests.provisionIndex,2);
  assert.equal(restored.quests.provisionStage,'report');
  assert.equal(performInteraction(restored,'trainer','lesson-report'),false);
  assert.ok(performInteraction(restored,'trainer','provision-complete'));
  assert.equal(restored.quests.provisionIndex,3);
  assert.equal(performInteraction(restored,'trainer','provision-complete'),false);
});

import {provisionPoint} from '../../src/provisions.js';
test('341 끈 재료는 인접 무리로 이동하고 자루 조각은 멧돼지만 추적한다',()=>{
  const g=offer();
  assert.ok(joint(g));
  Object.assign(g.player,{x:882,y:329});
  for(const m of g.monsters)if(m.habitat?.habitatId==='wolf-west')Object.assign(m,{health:0,respawn:26});
  assert.equal(provisionPoint(g).habitatId,'wolf-south');
  const d={kind:'wolf',provision:2,x:895,y:320};
  g.drops.push(d);
  assert.equal(provisionPoint(g),d);
  g.quests.provisionIndex=6;
  assert.equal(provisionPoint(g).kind,'boar');
});

test('342 천 조각은 샘터와 들판을 잇되 제자리 사냥과 곧 돌아올 무리를 우선한다',()=>{
  const g=offer();
  Object.assign(g.player,{x:1121,y:625});
  Object.assign(g.quests,{provisionIndex:6,provisionStage:'active',provisionLoot:2});
  const pack=id=>g.monsters.filter(m=>m.habitat?.habitatId===id);
  const first=pack('boar-path'),second=pack('spring-boar');
  for(const m of first)Object.assign(m,{health:0,respawn:30});
  assert.equal(provisionPoint(g),second[0].habitat);
  g.auto.state='hunting';
  assert.ok(provisionPoint(g).waiting);
  g.auto.state='off';
  first[0].respawn=8;
  assert.ok(provisionPoint(g).waiting);
  first[0].respawn=25;
  const d={x:1110,y:625,provision:6,kind:'boar'};
  g.drops.push(d);
  assert.equal(provisionPoint(g),d);
  g.drops.length=0;
  for(const m of second)Object.assign(m,{health:0,respawn:35});
  assert.ok(provisionPoint(g).waiting);
  Object.assign(g.player,{x:2044,y:217});
  first[0].health=30;
  assert.equal(provisionPoint(g),first[0].habitat);
});

test('342 샘터로 걷기 시작한 뒤 원래 무리가 돌아와도 길을 되돌리지 않는다',()=>{
  const g=offer();
  Object.assign(g.quests,{provisionIndex:6,provisionStage:'active',provisionLoot:2});
  Object.assign(g.player,{x:1121,y:625});
  const group=g.monsters.filter(m=>m.habitat?.habitatId==='boar-path');
  for(const m of group)Object.assign(m,{health:0,respawn:15});
  const target=provisionPoint(g);
  assert.equal(target.habitatId,'spring-boar');
  Object.assign(g.player,{x:1304,y:625});
  for(const m of group)m.respawn=11;
  assert.equal(provisionPoint(g),target);
  group[0].health=60;
  assert.equal(provisionPoint(g),target);
  g.auto.state='hunting';
  assert.equal(provisionPoint(g),group[0].habitat);
});

test('342 샘터에서 동문으로 돌아가는 굽은 길의 중간점에서도 방향 유지',()=>{
  const g=offer();
  Object.assign(g.quests,{provisionIndex:6,provisionStage:'active',provisionLoot:2});
  Object.assign(g.player,{x:2044,y:217});
  const group=g.monsters.filter(m=>m.habitat?.habitatId==='spring-boar');
  for(const m of group)Object.assign(m,{health:0,respawn:15});
  const target=provisionPoint(g);
  assert.equal(target.habitatId,'boar-path');
  for(const m of group)m.respawn=11;
  for(const [x,y] of [[1560,450],[1579,413],[1600,400],[1121,625]]){
    Object.assign(g.player,{x,y});
    assert.equal(provisionPoint(g),target);
  }
});

import {clothNote} from '../../src/provisions.js';
test('343 여덟 조각을 조사할 때마다 달라지는 무늬와 두 매듭은 일지에 남는다',()=>{
  const g=offer();
  Object.assign(g.quests,{provisionIndex:6,provisionStage:'active'});
  assert.equal(clothNote(g),'');
  const pickup=()=>{
    const d={kind:'boar',coins:1,provision:6,x:g.player.x,y:g.player.y};
    g.drops.push(d);
    assert.ok(collectDrop(g,d));
    assert.equal(collectDrop(g,d),false);
  };
  for(const mark of ['빵집','물동이','바퀴','수레','널빤지','배달길','마지막 집','나루네']){
    pickup();
    assert.match(g.message.text,new RegExp(mark));
    assert.equal(clothNote(fromSnapshot(snapshot(g))),g.message.text);
  }
  assert.equal(g.quests.provisionStage,'report');
  pickup();
  assert.doesNotMatch(g.message.text,/자루 조각/);
  assert.equal(g.quests.provisionLoot,8);
  g.quests.provisionIndex++;
  assert.equal(clothNote(g),'');
});

import {questNavigation} from '../../src/quests.js';
test('347 두 마리 중 빠른 재등장과 살아서 돌아오는 개체를 구분한다',()=>{
  const g=offer();
  Object.assign(g.quests,{provisionIndex:6,provisionStage:'active'});
  Object.assign(g.player,{x:1121,y:625});
  g.auto.state='hunting';
  const herd=g.monsters.filter(m=>m.habitat?.habitatId==='boar-path');
  for(const m of herd)Object.assign(m,{health:0,respawn:39});
  const hint=()=>questNavigation(g,'provision').hint;
  for(const [time,limit] of [[42,40],[20.2,25],[10,10],[4.1,5],[2,2],[.05,1]]){
    herd[0].respawn=time;
    assert.ok(hint().endsWith('대기 '+limit+'초\u00a0이내'),hint());
  }
  Object.assign(herd[0],{health:30,returning:true});
  assert.match(hint(),/복귀 중/);
  herd[0].returning=false;
  assert.doesNotMatch(hint(),/복귀|대기/);
});
