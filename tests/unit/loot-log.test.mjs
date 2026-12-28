import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,snapshot} from '../../src/state.js';
import {collectDrop} from '../../src/combat.js';

test('240 실제 획득한 장비만 표시하고 재료와 동전을 합산한 뒤 만료',()=>{
  const g=createGame('hunter');
  function drop(){
    const d={kind:'wolf',x:g.player.x,y:g.player.y,coins:2,charm:true};
    g.drops.push(d);
    return d;
  }
  const d=drop();
  assert.equal(collectDrop(g,d),true);
  assert.equal(collectDrop(g,d),false);
  assert.ok(collectDrop(g,drop()));
  assert.deepEqual(g.lootLog.map(x=>[x.key,x.count]),[['charm',1],['wolf',2],['coin',4]]);
  assert.equal(snapshot(g).lootLog,undefined);
  g.time+=4.1;
  assert.ok(collectDrop(g,drop()));
  assert.deepEqual(g.lootLog.map(x=>[x.key,x.count]),[['wolf',1],['coin',2]]);
});
