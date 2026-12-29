import {logLoot,recentLootSlot} from '../../src/loot-log.js';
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

test('404 최근 보상 중 가방에 남은 장비나 마지막 묶음만 미리 본다',()=>{
  const g=createGame('hunter');
  const stacks=new Map([['first',{kind:'wolf'}],['second',{kind:'wolf'}]]);
  logLoot(g,[['wolf',1],['coin',2],['stitch',1]]);
  assert.equal(recentLootSlot(g,stacks),'second');
  assert.equal(recentLootSlot(g,new Map()),null);
  const d={kind:'wolf',x:g.player.x,y:g.player.y,coins:2,charm:true};
  g.drops.push(d);
  assert.ok(collectDrop(g,d));
  assert.equal(recentLootSlot(g,stacks),'accessory');
  g.time+=5;
  assert.equal(recentLootSlot(g,stacks),null);
});
