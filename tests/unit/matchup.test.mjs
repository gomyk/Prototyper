import test from 'node:test';
import assert from 'node:assert/strict';
import {attackMatchup} from '../../src/stats.js';
import {createGame,snapshot,fromSnapshot} from '../../src/state.js';
import {basicAttack,performSkill,useTechnique} from '../../src/combat.js';

test('241 레벨 격차 5 이상은 적중 8%, 피해 25%로 제한',()=>{
  const g=createGame('hunter'),m=g.monsters[0];
  for(const [n,chance] of [1,.94,.85,.66,.38,.08,.08].entries()){
    m.level=n+1;
    assert.equal(attackMatchup(g.player,m).chance,chance);
  }
  g.accuracyRandom=()=>.99;
  const hp=m.health;
  Object.assign(g.player,{x:m.x-13,y:m.y});
  assert.ok(basicAttack(g,m));
  assert.equal(m.health,hp);
  assert.equal(g.effects.at(-1).outcome,'miss');
  g.quests.training='learned';
  Object.assign(g.player,{x:m.x-13,y:m.y,learned:['sting']});
  assert.ok(performSkill(g,m));
  assert.equal(m.health,hp);
  assert.ok(!m.slow);
  assert.ok(useTechnique(g,'sting',m));
  assert.equal(g.bleeding.length,0);
  g.combatRandom=()=>.9;
  g.accuracyRandom=()=>.01;
  assert.ok(basicAttack(g,m));
  assert.equal(m.health,hp-3);
});

test('241 저장 이관 시 이전 체력 비율, 죽은 적과 다음 저장 보존',()=>{
  const save=snapshot(createGame('knight'));
  delete save.encounterVersion;
  Object.assign(save.monsters[0],{level:1,health:37});
  Object.assign(save.monsters[1],{level:1,health:0,respawn:5});
  const g=fromSnapshot(save);
  assert.equal(g.monsters[0].health,64);
  assert.equal(g.monsters[1].health,0);
  g.monsters[0].health=31;
  assert.equal(fromSnapshot(snapshot(g)).monsters[0].health,31);
});

test('308 빗나간 공격은 무기만 휘두르고 적중하면 화살촉 도착부터 불꽃이 보인다',()=>{
  for(const role of ['knight','hunter','rogue','priest','beast','herbalist']){
    const g=createGame(role),m=g.monsters[0];
    Object.assign(g.player,{x:m.x-18,y:m.y});
    m.level=6;
    g.accuracyRandom=()=>.99;
    assert.ok(basicAttack(g,m));
    assert.equal(g.effects.some(e=>e.type==='weapon-impact'),false);
    assert.equal(g.effects.at(-1).outcome,'miss');
    const attack=g.effects[0];
    assert.ok(['slash','projectile'].includes(attack.type));
    g.effects=[];
    g.accuracyRandom=()=>0;
    assert.ok(basicAttack(g,m));
    const hit=g.effects.find(e=>e.type==='weapon-impact');
    const delay=attack.type==='slash'?0:attack.duration*.86;
    assert.ok(Math.abs(hit.life-hit.duration-delay)<1e-6);
  }
});

test('309 원거리 무기는 손에서 출발해 방향과 무관하게 같은 시점에 적에게 닿는다',async()=>{
  const {boltPath,contactPhase}=await import('../../src/projectile.js');
  for(const role of ['hunter','priest','herbalist']){
    for(const [tx,ty] of [[-135,0],[135,0],[0,105],[0,-90],[2,0],[0,0]]){
      const e={x:0,y:0,tx,ty,role};
      const start=boltPath(e,0),end=boltPath(e,contactPhase);
      assert.ok(start.y<=-35);
      assert.ok(Number.isFinite(start.angle));
      assert.equal(end.x,tx);
      assert.equal(end.y,ty-26);
      assert.ok(Math.abs(start.x)<=Math.abs(tx));
    }
  }
});
