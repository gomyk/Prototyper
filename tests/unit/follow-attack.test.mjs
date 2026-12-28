import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame, snapshot, fromSnapshot} from '../../src/state.js';
import {performSkill, performFieldSkill, useTechnique} from '../../src/combat.js';
import {step, cancelAttack, manualSkill, requestBasicAttack} from '../../src/game.js';
import {LESSONS} from '../../src/techniques.js';
import {CLASSES} from '../../src/world.js';

function setup(id='hunter') {
  const g=createGame(id);
  const m=g.monsters.find(m=>m.kind==='wolf');
  g.monsters=[m];
  Object.assign(g.quests,{training:'learned',secondSkill:true});
  Object.assign(g.player,{x:m.x-20,y:m.y,level:40,mana:40,health:40,dodgeCooldown:1,learned:LESSONS.map(s=>s.id)});
  Object.assign(m,{health:900,hp:900});
  return {g,m};
}

for (const id of Object.keys(CLASSES)) test('235 '+id+' 직업 기술과 숲 기술의 연속 공격 구분',()=>{
  for(const field of [false,true]){
    const {g,m}=setup(id);
    if(field) assert.equal(performFieldSkill(g,m),'');
    else assert.equal(performSkill(g,m),true);
    const attack=(field?['hunter','beast','rogue']:['hunter','beast','rogue','knight']).includes(id);
    assert.equal(g.attackIntent,attack?m.id:null);
    assert.equal(g.auto.state,'off');
    const hp=m.health;
    for(let i=0;i<5;i++) step(g,.05);
    assert.equal(m.health,hp);
    for(let i=0;i<6;i++) step(g,.05);
    assert.equal(m.health<hp,attack);
  }
});

for(const s of LESSONS)test('235 '+s.id+' 성공 후 대상과 재사용 유지',()=>{
  const {g,m}=setup('rogue');
  if(s.id==='cut')m.casting={key:'frost',remaining:1};
  assert.equal(useTechnique(g,s.id,m),true);
  assert.equal(g.attackIntent,m.health<900?m.id:null);
  const before=g.attackIntent;
  assert.equal(useTechnique(g,s.id,m),false);
  assert.equal(g.attackIntent,before);
});

test('235 수동 공격의 남은 시간과 이동 중 정지 및 취소 보장',()=>{
  const {g,m}=setup();
  requestBasicAttack(g);
  const duration=g.swing.remaining;
  manualSkill(g);
  assert.equal(g.swing.remaining,duration);
  const hp=m.health;
  for(let i=0;i<60;i++)step(g,.05,{x:-.01});
  assert.equal(m.health,hp);
  step(g,.05);
  assert.ok(m.health<hp);
  cancelAttack(g);
  const after=m.health;
  for(let i=0;i<60;i++)step(g,.05);
  assert.equal(m.health,after);
});

test('235 단일 기술 처치, 자원 실패, 집중 사냥, 재접속에서 새 공격 없음',()=>{
  const {g,m}=setup();
  g.player.mana=0;
  manualSkill(g);
  assert.equal(g.attackIntent,null);
  g.player.mana=40;
  g.auto.state='hunting';
  performSkill(g,m,'auto');
  assert.equal(g.attackIntent,null);
  g.auto.state='off';
  g.player.skillCooldown=0;
  manualSkill(g);
  assert.equal(g.attackIntent,m.id);
  assert.equal(fromSnapshot(snapshot(g)).attackIntent,null);
  m.health=1;
  assert.ok(useTechnique(g,'opener',m));
  assert.equal(g.attackIntent,null);
});

test('235 광역 피해를 받은 적 중 현재 대상 우선, 죽으면 가장 가까운 생존자',()=>{
  for(const lethal of [false,true]){
    const {g,m}=setup();
    const close={...structuredClone(m),id:'near',x:g.player.x+8};
    const untouched={...structuredClone(m),id:'far',x:g.player.x+108};
    g.monsters.push(close,untouched);
    g.selectedId=m.id;
    if(lethal)m.health=1;
    assert.ok(useTechnique(g,'sweep',m));
    assert.equal(g.attackIntent,lethal?close.id:m.id);
    assert.equal(untouched.health,900);
  }
});
