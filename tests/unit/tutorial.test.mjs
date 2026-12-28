import test from 'node:test';
import assert from 'node:assert/strict';
import { activatePractice, createGame, fromSnapshot, snapshot } from '../../src/state.js';
import { objectives, questWaypoint, trackedQuest } from '../../src/quests.js';
import { startDodge, step } from '../../src/game.js';
import { blocks, PLACES } from '../../src/world.js';

test('69 벽에 완전히 막힌 회피만 거절하고 평행 이동은 허용한다', () => {
  const game = createGame('knight');
  Object.assign(game.player, { x: 682, y: 566 });
  assert.equal(startDodge(game, { x: 1, y: 0 }), false);
  assert.equal(game.player.dodgeCooldown, 0);
  assert.equal(game.dodge, null);
  assert.match(game.message.text, /가로막혀/);
  assert.equal(startDodge(game, { x: 0, y: -1 }), true);
  assert.ok(game.player.dodgeCooldown > 0);
  step(game, 0.05);
  assert.ok(game.player.y < 566);
  assert.equal(game.player.x, 682);
});

test('65 훈련장 안에서만 저장된 실습을 복원하고 자원은 그대로 둔다', () => {
  const game = createGame('knight');
  game.quests.training = 'practice';
  Object.assign(game.player, { x: 381, y: 676, mana: 23 });
  activatePractice(game);
  const save = snapshot(game);
  const inside = fromSnapshot(save);
  assert.equal(inside.training.active, true);
  assert.equal(inside.player.mana, 23);
  assert.equal(inside.selectedId, 'practice');
  save.player.x = 835;
  save.player.y = 420;
  const outside = fromSnapshot(save);
  assert.equal(outside.training.active, false);
  assert.equal(outside.quests.training, 'practice');
});

test('63 먼저 수락한 우물 목표를 추적하고 수동 고정과 진행 중 순찰을 보존한다', () => {
  const game = createGame('knight');
  game.quests.well = 'inspect';
  assert.equal(trackedQuest(game), 'well');
  assert.equal(questWaypoint(game), PLACES.well);
  game.quests.well = 'workshop';
  assert.equal(questWaypoint(game), PLACES.workshop);
  game.pinnedQuest = 'training';
  assert.equal(trackedQuest(game), 'training');
  game.pinnedQuest = null;
  game.quests.hunt = 'hunt';
  assert.equal(trackedQuest(game), 'hunt');
});

test('53 순찰 양쪽 성벽에서 모서리를 피해 성문으로 안내한다', () => {
  const game = createGame('knight');
  game.quests.hunt = 'hunt';
  for (const [x, y, expected, hint] of [
    [682, 566, { x: 620, y: 566 }, /서쪽 광장/],
    [620, 566, { x: 620, y: 465 }, /북쪽 포석길/],
    [620, 480.5, { x: 620, y: 465 }, /북쪽 포석길/],
    [620, 465, { x: 808, y: 465 }, /동쪽으로 성문/],
  ]) {
    Object.assign(game.player, { x, y });
    assert.deepEqual(questWaypoint(game), expected);
    assert.equal(blocks(expected), false);
    assert.match(objectives(game)[0].hint, hint);
  }
  Object.assign(game.quests, { huntKills: 16, huntLoot: 16 });
  for (const [x, y, expected] of [
    [746, 526, { x: 808, y: 526 }],
    [808, 526, { x: 808, y: 465 }],
    [808, 465, { x: 620, y: 465 }],
    [730, 465, { x: 620, y: 465 }],
    [620, 465, PLACES.caretaker],
  ]) {
    Object.assign(game.player, { x, y });
    assert.deepEqual(questWaypoint(game), expected);
    assert.equal(blocks(expected), false);
  }
});

test('327 회피 먼지는 프레임 수와 무관하게 실제 이동 거리만 따른다',()=>{
  for(const dt of [.01,.03,.07]){
    const g=createGame('knight');
    const {x,y}=g.player;
    startDodge(g,{x:1});
    for(let i=0;i<Math.round(.21/dt);i++)step(g,dt);
    const dust=g.effects.find(e=>e.type==='dodge');
    assert.equal(dust.trail.length,8);
    for(const [i,p] of dust.trail.entries()){
      assert.ok(Math.abs(p.x-x-(i+1)*10)<.01);
      assert.equal(p.y,y);
    }
    step(g,.08);
    assert.ok(!g.effects.includes(dust));
  }
  const g=createGame('knight');
  Object.assign(g.player,{x:662,y:566});
  assert.ok(startDodge(g,{x:1}));
  for(let i=0;i<21;i++)step(g,.01);
  assert.ok(g.player.x<690);
  assert.ok(g.effects.find(e=>e.type==='dodge').trail.every(p=>p.x<=g.player.x));
});

test('328 성벽에서 멈추는 회피는 프레임 간격에 따라 한 칸 이상 어긋나지 않는다',()=>{
  const stops=[1/120,1/60,1/30,.07,.21].map(dt=>{
    const g=createGame('knight');
    Object.assign(g.player,{x:682,y:566});
    assert.ok(startDodge(g,{x:0,y:-1}));
    for(let i=0;i<Math.ceil(.21/dt);i++)step(g,dt);
    assert.equal(g.player.x,682);
    assert.ok(!blocks(g.player));
    assert.equal(g.effects.find(e=>e.type==='dodge').trail.length,4);
    return g.player.y;
  });
  assert.ok(Math.max(...stops)-Math.min(...stops)<1);
});

import {performInteraction} from '../../src/quests.js';
import {CLASSES} from '../../src/world.js';
test('337 보급 수락 직후 실습은 훈련을 안내하며 일지 고정과 구 저장은 보존한다',()=>{
  for(const role of Object.keys(CLASSES)){
    const initial=createGame(role);
    Object.assign(initial.quests,{hunt:'done',huntKills:16,huntLoot:16});
    assert.ok(performInteraction(initial,'caretaker','provision-accept'));
    const data=snapshot(initial);
    for(const auto of [true,false,undefined]){
      data.autoSupplyPin=auto;
      const g=fromSnapshot(data);
      Object.assign(g.player,{x:351,y:706});
      assert.equal(trackedQuest(g),'provision');
      assert.ok(performInteraction(g,'trainer','begin-training'));
      assert.equal(trackedQuest(g),auto?'training':'provision');
      const saved=fromSnapshot(snapshot(g));
      assert.equal(trackedQuest(saved),auto?'training':'provision');
      saved.quests.training='report';
      assert.ok(performInteraction(saved,'trainer','learn-skill'));
      assert.equal(trackedQuest(saved),'provision');
      assert.equal(saved.quests.provisionStage,'active');
    }
  }
});
