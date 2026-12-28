import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../../src/state.js';
import {updateCombat} from '../../src/combat.js';
import {combatLabel} from '../../src/combat-text.js';
import {startDodge} from '../../src/game.js';

function swing(offset,count=1){
  const g=createGame('knight');
  g.monsters=g.monsters.filter(m=>m.kind==='wolf').slice(0,count);
  const {x,y}=g.monsters[0];
  Object.assign(g.player,{x:x+offset,y});
  for(const m of g.monsters)Object.assign(m,{x,y,home:{x,y},threat:{player:1},target:'player',
    spell:null,windup:.03,facing:{x:1,y:0}});
  return g;
}

test('295 버튼을 누르거나 적이 공격을 준비하는 것만으로는 회피가 뜨지 않는다',()=>{
  const g=swing(25);
  const hp=g.player.health;
  assert.equal(startDodge(g,{x:1,y:0}),true);
  updateCombat(g,.01);
  assert.ok(!g.effects.some(e=>e.outcome==='evade'));
  updateCombat(g,.03);
  assert.ok(g.player.health<hp);
  assert.ok(!g.effects.some(e=>e.outcome==='evade'));
});

test('295 거리 밖과 적의 등 뒤에서는 동시에 피한 두 번의 공격을 하나로 표시한다',()=>{
  for(const offset of [54,-10]){
    const g=swing(offset,2);
    const hp=g.player.health;
    updateCombat(g,.04);
    assert.equal(g.player.health,hp);
    assert.equal(g.soundEvents.filter(s=>s==='enemy-wolf').length,2);
    assert.ok(!g.soundEvents.includes('hurt'));
    assert.deepEqual(g.effects.filter(e=>e.type==='damage').map(combatLabel),['회피']);
  }
});

import {performSkill} from '../../src/combat.js';

test('296 포효에 닿은 두 시전자를 따로 표시하고 울타리 너머의 주문은 유지한다',()=>{
  const g=createGame('beast');
  g.quests.training='learned';
  Object.assign(g.player,{x:676,y:409});
  const casters=g.monsters.filter(m=>m.kind==='wolf').slice(0,3);
  for(const [i,m] of casters.entries())Object.assign(m,{x:[749,672,660][i],y:409,casting:{recovery:7}});
  const [blocked,a,b]=casters;
  g.monsters=[blocked];
  const before=g.player.mana;
  assert.equal(performSkill(g,blocked),false);
  assert.equal(g.player.mana,before);
  g.monsters=casters;
  assert.ok(performSkill(g,a));
  assert.ok(blocked.casting);
  assert.equal(blocked.target,null);
  assert.equal(a.casting,null);
  assert.equal(b.casting,null);
  const hits=g.effects.filter(e=>e.outcome==='interrupt');
  assert.deepEqual(hits.map(combatLabel),['차단','차단']);
  assert.deepEqual(hits.map(e=>e.x),[672,660]);
  assert.match(g.message.text,/2마리 시전 차단/);
  assert.equal(g.soundEvents.filter(s=>s==='shield').length,1);
});
