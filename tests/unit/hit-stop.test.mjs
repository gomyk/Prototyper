import {test} from 'node:test';
import assert from 'node:assert/strict';
import {queueHitStop,combatFrame} from '../../src/impact.js';
import {basicAttack,updateCombat} from '../../src/combat.js';
import {createGame,snapshot} from '../../src/state.js';
import {contactPhase} from '../../src/projectile.js';

function setup(role='knight'){
  const g=createGame(role);
  const target=g.monsters.find(m=>m.id==='wolf-west');
  Object.assign(g.player,{x:target.x-20,y:target.y});
  g.combatRandom=()=>.99;
  g.accuracyRandom=()=>0;
  return {g,target};
}
test('415 평타와 원거리 탄착 시점을 구별하며 저장에 남지 않는다',()=>{
  for(const role of ['knight','hunter']){
    const {g,target}=setup(role);
    assert.equal(basicAttack(g,target),true);
    assert.equal(g.hitStop.at,g.time+.035+(role==='hunter'?.16*contactPhase:0));
    assert.equal(g.hitStop.remaining,.034);
    assert.equal(snapshot(g).hitStop,undefined);
  }
});
test('415 피해 강도와 다중 명중은 가장 긴 한 번으로 제한한다',()=>{
  const g={time:9};
  queueHitStop(g,null,true,false);
  assert.equal(g.hitStop.remaining,.05);
  queueHitStop(g,'crush',true,false);
  assert.equal(g.hitStop.remaining,.062);
  queueHitStop(g,null,true,true);
  assert.equal(g.hitStop.remaining,.068);
  queueHitStop(g,'crit',true,false);
  queueHitStop(g,null,true,false);
  assert.equal(g.hitStop.remaining,.076);
});
test('415 초당 15~144프레임에서 멈춘 총량이 똑같다',()=>{
  for(const fps of [15,30,60,90,144]){
    const g={time:0};
    queueHitStop(g,'crit',false,false);
    for(let i=0;i<fps;i++) g.time+=combatFrame(g,1/fps,{},false);
    assert.ok(Math.abs(g.time-.924)<1e-7);
    assert.equal(g.hitStop,null);
  }
});
test('415 회피, 이동, 메뉴와 동작 줄이기에서는 즉시 진행한다',()=>{
  for(const mode of ['dodge','fallen','revival','modal','x','y','reduce']){
    const g={time:0,[mode]:true};
    queueHitStop(g,'crit',false,false);
    g.time=.04;
    assert.equal(combatFrame(g,.016,{[mode]:true},mode==='reduce'),.016);
    assert.equal(g.hitStop,null);
  }
});
test('415 빗나감과 출혈은 멈추지 않는다',()=>{
  const {g,target}=setup();
  target.level=8;
  g.accuracyRandom=()=>.9999;
  const before=target.health;
  basicAttack(g,target);
  assert.equal(target.health,before);
  assert.ok(!g.hitStop);
  g.bleeding=[{target,next:0,ticks:2,amount:4}];
  updateCombat(g,.02);
  assert.ok(target.health<before);
  assert.ok(!g.hitStop);
});
