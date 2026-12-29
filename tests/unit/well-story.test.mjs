import {wellNotes} from '../../src/chronicle.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,fromSnapshot,snapshot} from '../../src/state.js';
import {PLACES} from '../../src/world.js';
import {performInteraction} from '../../src/quests.js';
import {wellPulses} from '../../src/well-sound.js';

test('289 고정쇠가 빠졌을 때 두 번, 끼우면 한 번만 울린다',()=>{
  const g=createGame('knight');
  for(const [site,action,clicks] of [['caretaker','accept-well',0],['well','inspect-well',2],
    ['workshop','take-pin',0],['well','repair-well',1]]){
    Object.assign(g.player,PLACES[site]);
    assert.ok(performInteraction(g,site,action),action);
    assert.equal(wellPulses(g.message.crank).length,clicks);
    assert.equal(fromSnapshot(snapshot(g)).message.crank,undefined);
  }
  assert.equal(g.quests.well,'restored');
  assert.equal(performInteraction(g,'well','repair-well'),false);
});

import {ledgerEntry} from '../../src/ledger.js';
import {villageMemories} from '../../src/memories.js';
import {describePlace} from '../../src/quests.js';

test('291 장부의 작은 앞발은 모아에게 보고한 뒤에만 기록된다',()=>{
  const g=createGame('knight');
  Object.assign(g.quests,{hunt:'done',well:'restored',provisionStage:'active'});
  Object.assign(g.player,{x:404,y:391});
  const story=describePlace(g,'workshop').text;
  assert.equal(story,ledgerEntry);
  assert.doesNotMatch(story,/새끼/);
  assert.ok(performInteraction(g,'workshop','provision-inspect'));
  assert.equal(villageMemories(g).filter(m=>m.ledger).length,0);
  Object.assign(g.player,PLACES.caretaker);
  assert.match(describePlace(g,'caretaker').text,/새끼/);
  assert.ok(performInteraction(g,'caretaker','provision-complete'));
  assert.equal(villageMemories(fromSnapshot(snapshot(g))).filter(m=>m.ledger).length,1);
});

function forestVisit(site,towerRead=false){
  const g=createGame('knight');
  Object.assign(g.player,{x:PLACES[site].x,y:PLACES[site].y+41,level:10});
  Object.assign(g.quests,{hunt:'done',well:'restored',restore:'restored',provisionIndex:8,
    forest:'inspect',secondSkill:true,mantleClaimed:true,towerRead});
  return fromSnapshot(snapshot(g));
}

test('292 바늘을 읽기만 하면 기록이 생기지 않는다',()=>{
  const g=forestVisit('tower');
  assert.match(describePlace(g,'tower').text,/똑같은 자국이 나란히 세 개/);
  assert.ok(!villageMemories(g).some(m=>m.rubbing));
  assert.ok(performInteraction(g,'tower','exp-tower'));
  const notes=villageMemories(fromSnapshot(snapshot(g))).filter(m=>m.rubbing);
  assert.equal(notes.length,1);
  assert.doesNotMatch(notes[0].text,/칼|나이테/);
});

import {SPRITES} from '../../src/scene-art-layout.js';
test('292 탁본을 받은 캐릭터의 모든 기록에 초상화가 있다',()=>{
  const notes=villageMemories(forestVisit('graytree',true));
  for(const {id,title} of notes)assert.ok(SPRITES[id]?.source,title);
  assert.equal(notes.filter(m=>m.text.includes('탁본')).length,1);
});

test('293 솔에게 나무를 보고하기 전에는 칼을 쓴 횟수를 기록하지 않는다',()=>{
  const g=forestVisit('graytree',true);
  const tree=()=>villageMemories(fromSnapshot(snapshot(g))).find(m=>m.tree);
  assert.equal(tree(),undefined);
  assert.ok(performInteraction(g,'graytree','exp-tree'));
  assert.match(tree().text,/탁본을 보여/);
  assert.doesNotMatch(tree().text,/딱 한 번/);
  Object.assign(g.player,PLACES.ranger);
  assert.ok(performInteraction(g,'ranger','exp-boots'));
  assert.match(tree().text,/딱 한 번/);
  assert.doesNotMatch(tree().text,/탁본을 보여/);
});

test('294 이름을 손끝으로 읽은 캐릭터의 명부에만 서명이 남는다',()=>{
  const g=forestVisit('caretaker',true);
  const recorded=()=>villageMemories(fromSnapshot(snapshot(g))).filter(m=>m.signature);
  g.quests.forest='done';
  assert.deepEqual(recorded(),[]);
  g.quests.homecomingRead=true;
  assert.equal(recorded().length,1);
  assert.match(recorded()[0].text,/나루의 이름/);
  g.quests.forest='final';
  assert.deepEqual(recorded(),[]);
});

import {patrolReceiptFor} from '../../src/chronicle.js';
test('363 모아는 밤빵을 물어본 여행자에게만 밤을 양보한 일을 말한다',()=>{
  for (const askedNaru of [false,true]){
    const g=createGame('priest');
    Object.assign(g.quests,{askedNaru,hunt:'done'});
    const saved=fromSnapshot(snapshot(g));
    const text=patrolReceiptFor(saved.quests);
    assert.equal(text.includes('없어서 못 먹죠'),askedNaru);
    assert.equal(villageMemories(saved).some(m=>m.text.includes('자기 몫')),askedNaru);
    assert.match(text,/소매.*펴/);
  }
});
test('363 우물의 부품은 상자 표기와 끼우는 방향으로 구별한다',()=>{
  const g=createGame('rogue');
  for (const [well,site,clue] of [['inspect','well',/고정쇠가 빠졌/],['workshop','workshop',/둥근 쪽이 위/],['repair','well',/둥근 쪽이 위/]]){
    g.quests.well=well;
    const story=describePlace(fromSnapshot(snapshot(g)),site).text;
    assert.match(story,clue);
    assert.doesNotMatch(story,/실 길이|실이랑|물결이 아래/);
  }
});

test('399 우물 원인과 고정쇠 방향은 직접 살펴본 뒤 일지에 남는다',()=>{
  assert.doesNotMatch(wellNotes.available, /헛돈|고정쇠|둥근/);
  assert.match(wellNotes.inspect, /헛돈/);
  assert.doesNotMatch(wellNotes.inspect, /고정쇠|작업장/);
  assert.match(wellNotes.workshop, /고정쇠/);
  assert.doesNotMatch(wellNotes.workshop, /둥근/);
  assert.match(wellNotes.repair, /둥근 쪽을 위로/);
});
