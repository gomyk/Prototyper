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

test('314 원거리 반동과 섬광은 화살이 닿는 프레임에서 시작하고 근접은 즉시 반응한다',async()=>{
  const {impactProgress}=await import('../../src/motion.js');
  for(const role of ['knight','hunter','priest','herbalist']){
    const g=createGame(role),m=g.monsters[0],hp=m.health;
    g.time=42;
    Object.assign(g.player,{x:m.x-21,y:m.y});
    g.accuracyRandom=()=>0;
    assert.ok(basicAttack(g,m));
    assert.ok(m.health<hp);
    const hit=g.effects.find(e=>e.type==='weapon-impact');
    assert.ok(Math.abs(m.impact.time-g.time-(hit.life-hit.duration))<1e-6);
    assert.equal(impactProgress(m.impact,g.time),role==='knight'?0:1);
    assert.equal(impactProgress(m.impact,m.impact.time),0);
    assert.equal(impactProgress(m.impact,g.time+.45),1);
  }
});

test('314 원거리 막타의 전리품은 바로 생성하고 쓰러진 모습만 도착까지 기다린다',async()=>{
  const {awaitingContact}=await import('../../src/motion.js');
  for(const role of ['knight','hunter','priest','herbalist']){
    const g=createGame(role),m=g.monsters[0];
    Object.assign(g.player,{x:m.x-21,y:m.y});
    g.accuracyRandom=()=>0;
    m.health=1;
    assert.ok(basicAttack(g,m));
    assert.equal(g.drops.length,1);
    const drop=g.drops[0];
    assert.equal(awaitingContact(g.effects,drop),role!=='knight');
    assert.equal(awaitingContact(g.effects,{id:'other'}),false);
    assert.equal(awaitingContact(g.effects.map(e=>({...e,life:e.life-.14})),drop),false);
    assert.equal(snapshot(g).drops[0].fallingId,undefined);
  }
});

test('316 달려오는 몬스터의 위치에서 적중하고 이후의 발걸음은 불꽃을 끌고 가지 않는다',async()=>{
  const {step}=await import('../../src/game.js');
  for(const role of ['hunter','priest','herbalist']){
    const g=createGame(role),m=g.monsters[0];
    Object.assign(g.player,{x:m.x-115,y:m.y});
    g.accuracyRandom=()=>0;
    assert.ok(basicAttack(g,m));
    const spark=g.effects.find(e=>e.type==='weapon-impact');
    const bolt=g.effects.find(e=>e.type==='projectile');
    const start=m.x;
    for(let i=0;i<7;i++){
      step(g,.02);
      assert.equal(spark.tx,m.x);
      assert.equal(bolt.tx,m.x);
      assert.equal(spark.ty,m.y);
    }
    assert.notEqual(start,m.x);
    assert.equal(spark.flight,null);
    const stop=spark.tx;
    step(g,.05);
    assert.notEqual(m.x,stop);
    assert.equal(spark.tx,stop);
    assert.equal(snapshot(g).effects,undefined);
  }
});

test('317 연속 공격은 프레임 길이에 관계없이 발사부터 시작해 같은 프레임에 반동과 불꽃이 발생한다',async()=>{
  const {step}=await import('../../src/game.js');
  for(const dt of [1/120,1/60,1/30,.05,.08]){
    const g=createGame('hunter'),m=g.monsters[0];
    Object.assign(g.player,{x:m.x-110,y:m.y});
    g.accuracyRandom=()=>0;
    g.attackIntent=m.id;
    step(g,dt);
    const bolt=g.effects.find(e=>e.type==='projectile');
    assert.equal(bolt.life,bolt.duration);
    const spark=g.effects.find(e=>e.type==='weapon-impact');
    while(g.time-m.impact.time<.04){
      assert.equal(spark.life<=spark.duration,g.time>=m.impact.time);
      step(g,dt);
    }
  }
});

test('326 근접 기본 공격은 직업과 빗나감만 궤적에 전달한다',()=>{
  for(const role of ['knight','beast','rogue'])for(const missed of [true,false]){
    const g=createGame(role),m=g.monsters[0];
    Object.assign(g.player,{x:m.x-21,y:m.y});
    m.level=6;
    g.accuracyRandom=()=>missed?.99:0;
    assert.ok(basicAttack(g,m));
    const slash=g.effects.find(e=>e.type==='slash');
    assert.equal(slash.role,role);
    assert.equal(Boolean(slash.missed),missed);
    assert.equal(g.effects.some(e=>e.type==='weapon-impact'),!missed);
  }
});
