import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,maxHealth} from '../../src/state.js';
import {step,toggleAuto,updateFocus,focusRisk} from '../../src/game.js';
import {CLASSES} from '../../src/world.js';

function atThread(classId,thread) {
  const g=createGame(classId);
  Object.assign(g.quests,{restore:'hunt',echoCount:thread,training:'learned'});
  const target=g.monsters.find(m=>m.kind==='echo' && m.thread===thread);
  Object.assign(g.player,target.home,{level:5});
  g.player.x-=10;
  g.player.health=maxHealth(g.player);
  return g;
}

for (const id of Object.keys(CLASSES)) test(id+' 집중 사냥으로 일곱 잔상과 담비를 공격하고 빛실 회수',()=>{
  for(let i=0;i<8;i++){
    const g=atThread(id,i);
    assert.ok(toggleAuto(g));
    assert.equal(updateFocus(g)?.thread,i);
    for(let j=0;j<400 && g.quests.echoCount===i && g.quests.restore!=='seed';j++)step(g,.05);
    assert.equal(g.quests.echoCount,Math.min(7,i+1));
    assert.equal(g.quests.restore,i===7?'seed':'hunt');
    assert.ok(g.player.autoKills>0);
    assert.ok(!g.drops.some(d=>d.echo));
  }
});
test('가방이 차도 빛실을 회수하지만 위험할 때는 정지',()=>{
  const g=atThread('knight',0);
  g.player.materials=Array(17*99).fill('wolf');
  assert.ok(toggleAuto(g));
  for(let i=0;i<400&&!g.quests.echoCount;i++)step(g,.05);
  assert.equal(g.quests.echoCount,1);
  assert.equal(focusRisk(g),'가방 가득');
  g.quests.echoCount=0;
  g.player.health=1;
  assert.equal(focusRisk(g),'체력 부족');
});
