import test from 'node:test';
import assert from 'node:assert/strict';
import {activeStatuses} from '../../src/status-art.js';
import {createGame} from '../../src/state.js';
import {performFieldSkill,updateCombat,useTechnique} from '../../src/combat.js';
test('242 보호막과 자원 회복은 효과가 끝나는 프레임에 없어진다',()=>{
  const g=createGame('knight');
  g.quests.secondSkill=true;
  assert.equal(performFieldSkill(g),'');
  g.player.learned=['spring'];
  g.player.mana=1;
  assert.ok(useTechnique(g,'spring'));
  assert.deepEqual(activeStatuses(g,g.player),['guard','mana']);
  for(let i=0;i<41;i++){g.time+=.1;updateCombat(g,.1);}
  assert.deepEqual(activeStatuses(g,g.player),['guard']);
  g.time=5;
  assert.deepEqual(activeStatuses(g,g.player),[]);
});
test('242 출혈과 둔화는 해당 대상에만 표시하며 귀환과 사망 때 제거',()=>{
  const g=createGame('rogue'),m=g.monsters[0];
  m.slow=2;g.bleeding=[{target:m,ticks:2}];
  assert.deepEqual(activeStatuses(g,m),['slow','bleed']);
  assert.deepEqual(activeStatuses(g,g.monsters[1]),[]);
  m.returning=true;
  assert.deepEqual(activeStatuses(g,m),[]);
  m.returning=false;m.health=0;
  assert.deepEqual(activeStatuses(g,m),[]);
});
