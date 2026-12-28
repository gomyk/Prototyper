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
