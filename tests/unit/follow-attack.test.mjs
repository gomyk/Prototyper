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

import {placeCombatLabel} from '../../src/combat-text.js';
test('236 피격은 왼쪽으로 분리하고 먼저 뜬 숫자가 사라져도 원래 배치를 유지한다',()=>{
  const bounds={width:320,height:640};
  const hit={x:155,y:220,w:50,h:21,side:1};
  const hurt={x:125,y:210,w:22,h:22,side:-1};
  const label=placeCombatLabel(hurt,bounds,[hit]);
  assert.ok(label.x+label.w<=hit.x-hit.w);
  assert.deepEqual(placeCombatLabel(hurt,bounds,[],label),label);
  assert.equal(placeCombatLabel({...hurt,x:120},bounds,[],label).x,label.x-5);
});
test('236 같은 위치 연타는 세로로, 모서리의 긴 숫자는 화면 안쪽으로 분리한다',()=>{
  const bounds={width:320,height:640};
  const hit={x:85,y:120,w:82,h:22,side:1};
  const next=placeCombatLabel(hit,bounds,[hit]);
  assert.equal(next.y,76);
  const edge=placeCombatLabel({...hit,x:0,y:0},bounds,[next,hit]);
  assert.ok(edge.x>=hit.w && edge.y>=hit.h);
  assert.ok(edge.y+edge.h<=next.y-next.h);
});
test('236 좁은 화면에서 일지와 첫 치명타 사이의 다음 타격은 메뉴 옆으로 이동한다',()=>{
  const hud={x:245,y:95,w:67.5,h:85};
  const first={x:160,y:212,w:51,h:16,side:1};
  const next=placeCombatLabel({...first,y:180},{width:320,height:640},[hud,first]);
  assert.ok(next.x+next.w<=hud.x-hud.w+.5);
  assert.ok(next.y+next.h<=first.y-first.h);
});
test('236 일지와 연속 치명타 사이에 공간이 부족해도 기술 바까지 숫자를 내리지 않는다',()=>{
  const occupied=[
    {x:245,y:95,w:67.5,h:85},{x:80,y:125,w:70,h:20},
    {x:160,y:515,w:155,h:28},{x:160,y:210,w:52,h:17,side:1},
  ];
  const next=placeCombatLabel({x:165,y:180,w:52,h:17,side:1},{width:320,height:640},occupied);
  assert.ok(Math.hypot(next.x-165,next.y-180)<85);
  assert.ok(occupied.every(other=>Math.abs(other.x-next.x)>=other.w+next.w-.5 || Math.abs(other.y-next.y)>=other.h+next.h-.5));
});

import {updateFocus} from '../../src/game.js';
test('237 도발한 적이 사거리 밖이어도 더 가까운 적으로 넘어가지 않고 기본 공격 직접 입력으로 전환한다',()=>{
  const {g,m}=setup('knight');
  g.player.x=m.x-105;
  performSkill(g,m);
  const close={...structuredClone(m),id:'near',x:g.player.x+10};
  g.monsters.push(close);
  assert.equal(updateFocus(g),m);
  assert.equal(g.attackIntent,m.id);
  requestBasicAttack(g);
  assert.equal(g.attackIntent,close.id);
});
test('237 광역 기술만 닿는 거리에서도 적이 다가오면 한 번만 첫 타격',()=>{
  const {g,m}=setup('rogue');
  g.player.x=m.x-98;
  assert.ok(useTechnique(g,'sweep',null));
  assert.equal(updateFocus(g),m);
  const hp=m.health;
  g.swing.remaining=0;
  step(g,.01);
  assert.equal(m.health,hp);
  m.x=g.player.x+51;
  step(g,.01);
  assert.ok(m.health<hp);
  const after=m.health;
  step(g,.01);
  assert.equal(m.health,after);
});
for (const cause of ['거리','벽','귀환']) test('237 '+cause+' 때문에 놓친 적에게 자동으로 재공격하지 않는다',()=>{
  const {g,m}=setup('knight');
  manualSkill(g);
  const pos={x:g.player.x,y:g.player.y};
  const victim={x:m.x,y:m.y};
  if(cause==='거리')g.player.x=m.x-180;
  if(cause==='귀환')m.returning=true;
  if(cause==='벽'){
    Object.assign(g.player,{x:676,y:409});
    Object.assign(m,{x:749,y:409});
  }
  assert.equal(updateFocus(g),undefined);
  assert.equal(g.attackIntent,null);
  Object.assign(g.player,pos);
  Object.assign(m,victim,{returning:false});
  assert.equal(updateFocus(g),m);
  assert.equal(g.attackIntent,null);
});

import {screenPlate} from '../../src/combat-text.js';
test('239 화면 배율과 카메라 위치에 따라 피격 수치가 이름표와 시전을 피한다',()=>{
  for(const zoom of [.75,1,1.5,2]){
    const plate=screenPlate({left:186,right:310,top:380,bottom:428},{x:103,y:173,zoom});
    assert.equal(plate.x,145*zoom);
    assert.equal(plate.h,24*zoom+1);
    const value=placeCombatLabel({x:plate.x-30,y:plate.y,w:27,h:17,side:-1},{width:420,height:900},[plate]);
    assert.ok(Math.abs(value.x-plate.x)>=plate.w+27-.5 || Math.abs(value.y-plate.y)>=plate.h+17-.5);
  }
});
