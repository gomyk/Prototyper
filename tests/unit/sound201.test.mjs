import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../../src/state.js';
import {updateCombat} from '../../src/combat.js';
import {ENEMY_MIX} from '../../src/enemy-audio.js';

for(const id of Object.keys(ENEMY_MIX)){
  const kind=id.slice(6);
  if(['frost','crack','bloom'].includes(kind))continue;
  test(kind+' 공격음은 준비 중에 울리지 않고 빗나가도 한 번 울린다',()=>{
    const g=createGame('knight');
    const m=g.monsters.find(m=>m.kind===kind);
    g.monsters=[m];
    Object.assign(g.quests,{restore:kind==='echo'?'hunt':'restored',echoCount:m.thread,forest:'boss',seals:7});
    Object.assign(g.player,{x:m.x+90,y:m.y,level:10});
    Object.assign(m,{threat:{player:10},target:'player',windup:.04,spell:null,facing:{x:1,y:0}});
    updateCombat(g,.02);
    assert.deepEqual(g.soundEvents,[]);
    updateCombat(g,.03);
    updateCombat(g,.03);
    assert.deepEqual(g.soundEvents,[id]);
    assert.equal(m.pose.type,'lunge');
    assert.equal(g.effects.filter(e=>e.outcome==="evade").length,1);
  });
}

import { INCANTATIONS, interruptSpell } from '../../src/enemy-spells.js';
test('차단한 주문에는 발동음이 없다',()=>{
  for(const spec of Object.values(INCANTATIONS)){
    assert.ok(ENEMY_MIX[spec.sound]);
    const g=createGame('knight');
    const m=g.monsters.find(m=>m.kind==='wolf');
    g.monsters=[m];
    Object.assign(g.player,{x:m.x+12,y:m.y});
    m.casting={...spec,remaining:.02};m.threat.player=2;
    interruptSpell(m);
    updateCombat(g,.05);
    assert.ok(!g.soundEvents.includes(spec.sound));
  }
});
