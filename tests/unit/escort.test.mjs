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
