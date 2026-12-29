import {HUNT_GOAL} from "../../src/rules.js";
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,fromSnapshot,snapshot} from '../../src/state.js';
import {collectDrop} from '../../src/combat.js';

test('271 장작은 조사 성공시에만 갱신하고 합산하지 않는다',()=>{
  const g=createGame('knight');
  Object.assign(g.quests,{hunt:'hunt',huntKills:16});
  for(let i=1;i<=16;i++){
    const d={kind:'wolf',coins:2,x:g.player.x,y:g.player.y,questHunt:true};
    g.drops.push(d);
    assert.ok(collectDrop(g,d));
    assert.equal(collectDrop(g,d),false);
    assert.equal(g.lootLog.at(-1).count,i);
    assert.equal(g.lootLog.at(-1).key,'stitch');
    if(i===1)assert.match(g.message.text,/풀밭/);
    if(i===8)assert.match(g.message.text,/두 묶음/);
    if(i===16)assert.match(g.message.text,/모아에게/);
  }
  assert.equal(fromSnapshot(snapshot(g)).quests.huntLoot,16);
  assert.equal(snapshot(g).lootLog,undefined);
});
import {describePlace} from '../../src/quests.js';
test('272 나루와의 중간 대화가 우물 수리와 순찰 보고를 가리지 않는다',()=>{
  const game=createGame('hunter');
  const visit=()=>describePlace(game,'caretaker');
  assert.equal(visit().visit,undefined);
  game.quests.hunt='hunt';
  for(const [i,word] of [[0,'한쪽 신발'],[2,'내리막'],[9,'안 익은']]){
    game.quests.huntKills=i+1;
    game.quests.huntLoot=i;
    assert.ok(visit().visit.includes(word));
    assert.match(visit().visit,/풀숲/);
    assert.deepEqual(visit().actions.map(a=>a.id),['accept-well']);
  }
  game.quests.well='inspect';
  assert.match(visit().text,/나루　.*\n[\s\S]*손잡이/);
  game.quests.huntKills=game.quests.huntLoot=16;
  assert.equal(visit().actions[0].id,'finish-hunt');
  assert.equal(visit().visit,undefined);
});
import {clothStage} from '../../src/cart-cloth.js';
import {villageMemories} from '../../src/memories.js';
test('273 덮개 길은 조사 수에 맞게 이어지고 보고 전에는 잠든 개가 보이지 않는다',()=>{
  const g=createGame('hunter');
  g.quests.hunt='hunt';
  for(let i=0;i<=16;i++){
    g.quests.huntLoot=i;
    assert.equal(clothStage(i).stitches,i);
    assert.doesNotMatch(clothStage(i).caption,/잠든 개/);
    assert.ok(!villageMemories(g).some(x=>x.cloth));
  }
  g.quests.hunt='done';
  assert.equal(villageMemories(fromSnapshot(snapshot(g))).filter(x=>x.cloth).length,1);
  assert.match(clothStage(16,true).caption,/잠든 개/);
});
import {objectives,questNavigation} from '../../src/quests.js';
import {step} from '../../src/game.js';
test('276 마지막 시체가 사라진 뒤에는 다음 사냥터를 안내한다',()=>{
  const g=createGame('hunter');
  Object.assign(g.player,{x:850,y:465});
  Object.assign(g.quests,{hunt:'hunt',huntKills:16,huntLoot:15});
  const loot={id:'wolf-last',kind:'wolf',x:852,y:466,lifetime:.01,questHunt:true};
  g.drops.push(loot);
  const hunt=()=>objectives(g).find(o=>o.id==='hunt');
  assert.equal(hunt().searchable,1);
  assert.equal(questNavigation(g,'hunt').point,loot);
  step(g,.05,{x:0,y:0,modal:false});
  assert.equal(hunt().searchable,0);
  assert.match(hunt().next,/다른 들짐승/);
  assert.notEqual(questNavigation(g,'hunt').point,loot);
});
import {dialogueLines} from '../../src/dialogue-reader.js';
test('277 수레 옆판 두 곳의 글씨와 답장 해금 순서',()=>{
  const g=createGame('hunter');
  Object.assign(g.quests,{hunt:'done',provisionIndex:5,provisionStage:'active'});
  const board=()=>dialogueLines(describePlace(g,'cart').text).find(l=>l.speaker==='나루의 글씨');
  assert.match(board().words,/짧게 둘/);
  g.quests.provisionStep=1;
  g.quests.horn='report';
  assert.match(board().words,/할머니/);
  assert.ok(!villageMemories(g).some(m=>m.signal));
  g.quests.horn='done';
  assert.ok(villageMemories(fromSnapshot(snapshot(g))).some(m=>m.signal));
});

import {hornPulses} from '../../src/horn-signal.js';
test('279 보낸 신호의 순서에 맞춰 줄이 떨리고 매번 같은 간격을 둔다',()=>{
  for(const [action,pattern] of [['horn-right',[230,230,460]],['horn-wrong',[460,230,230]]]){
    const pulses=hornPulses(action);
    assert.deepEqual(pulses.map(p=>p.duration),pattern);
    assert.equal(pulses[0].delay,0);
    for(let i=1;i<pulses.length;i++)assert.equal(pulses[i].delay-pulses[i-1].delay-pattern[i-1],85);
  }
  assert.deepEqual(hornPulses('horn-finish'),[]);
});

test('280 의뢰를 끝내면 쪽지의 원문과 빠진 마지막 신호를 나루의 기록에서 다시 읽는다',()=>{
  const g=createGame('hunter');
  Object.assign(g.quests,{hunt:'done',provisionIndex:6,horn:'report'});
  const line=dialogueLines(describePlace(g,'cart').text).find(l=>l.speaker==='나루의 글씨');
  assert.ok(!villageMemories(g).some(m=>m.letter));
  g.quests.horn='done';
  const entry=villageMemories(fromSnapshot(snapshot(g))).find(m=>m.letter);
  assert.equal(entry.id,'child');
  assert.equal(entry.letter,line.words);
  assert.match(entry.text,/마지막 한 번/);
});

import {gainXp} from '../../src/state.js';
import {threadNote,threadReward} from '../../src/stitches.js';
import {HUNT_REWARD,QUEST_XP,ENEMY_XP} from '../../src/rules.js';
test('338 장작 네 개마다 조사 경험치를 한 번 받고 장화 보급 뒤 3레벨이 된다',()=>{
  let g=createGame('knight');
  g.quests.hunt='hunt';
  gainXp(g,QUEST_XP.training);
  for(let i=1;i<=16;i++){
    gainXp(g,ENEMY_XP.wolf);
    g.quests.huntKills=i;
    const drop={id:'wolf-west-'+i,kind:'wolf',coins:1,x:g.player.x,y:g.player.y,questHunt:true};
    g.drops.push(drop);
    assert.ok(collectDrop(g,drop));
    const xp=g.player.xp;
    assert.equal(collectDrop(g,drop),false);
    assert.equal(g.player.xp,xp);
    assert.equal(threadReward(i),i%4?0:4);
    if(i%4===0)assert.match(g.message.text,/경험치 \+4/);
    assert.ok(threadNote(i).includes(Math.floor(i/4)+'/4'));
    g=fromSnapshot(snapshot(g));
    assert.equal(g.player.level,i<8?1:2);
    assert.equal(g.player.xp,xp);
  }
  gainXp(g,HUNT_REWARD.xp);
  gainXp(g,6);
  assert.equal(g.player.level,2);
  gainXp(g,6);
  assert.equal(g.player.level,3);
  assert.equal(g.player.xp,0);
});

import {isPatrolReport} from '../../src/chronicle.js';
import {patrolVisit} from '../../src/stitches.js';
test('353 무슨 빵인지 물어본 캐릭터만 귀환 때 밤빵을 떠올린다',()=>{
  for(const askedNaru of [true,false]){
    const g=createGame('knight');
    Object.assign(g.quests,{hunt:'hunt',huntKills:8,huntLoot:7,askedNaru});
    const d={kind:'wolf',coins:2,x:g.player.x,y:g.player.y,questHunt:true};
    g.drops.push(d);
    assert.ok(collectDrop(g,d));
    for(const text of [g.message.text,threadNote(8,askedNaru),patrolVisit(g.quests)]){
      assert.equal(text.includes('밤빵'),askedNaru);
      assert.doesNotMatch(text,/꼬리/);
    }
    Object.assign(g.quests,{huntKills:16,huntLoot:16});
    const report=describePlace(fromSnapshot(snapshot(g)),'caretaker');
    assert.ok(isPatrolReport(report.text));
    assert.equal(report.text.includes('밤빵'),askedNaru);
    assert.match(report.text,/집까지 따라왔어요/);
    g.quests.hunt='done';
    assert.equal(villageMemories(g).some(e=>e.text.includes('밤빵')),askedNaru);
  }
});

test('410 마지막 묶음 표시는 보고 안내나 다음 경험치를 반복하지 않는다',()=>{
  assert.match(threadNote(15),/1개 더/);
  assert.equal(threadNote(HUNT_GOAL),'장작 묶음 4/4');
});

test('412 나루의 발목과 빵을 받으러 가는 방법이 귀환 기록에 이어진다',()=>{
  for(const askedNaru of [false,true]){
    const g=createGame('priest');
    Object.assign(g.quests,{hunt:'hunt',askedNaru,huntKills:16,huntLoot:16});
    const text=describePlace(g,'caretaker').text;
    assert.match(text,/다리.*\n나　.*길/);
    assert.match(text,/신발은 놔둬.*업혀서/);
    assert.equal(text.includes('밤빵'),askedNaru);
    g.quests.hunt='done';
    assert.ok(villageMemories(fromSnapshot(snapshot(g))).some(entry=>entry.text.includes('등을 내밀었다')));
  }
});
