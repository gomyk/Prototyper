import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame, gainXp, maxHealth, maxMana, attackPower, snapshot, fromSnapshot, xpToLevel} from '../../src/state.js';
import {CLASSES} from '../../src/world.js';
import {attributes,growthOf} from '../../src/stats.js';

test('여섯 직업 자동 성장, 두 레벨 동시 획득 및 저장 복구',()=>{
  for(const id of Object.keys(CLASSES)){
    const g=createGame(id), p=g.player;
    const start=attributes(p),growth=growthOf(p);
    const initial=[maxHealth(p),maxMana(p),attackPower(p)];
    gainXp(g,xpToLevel(1)+xpToLevel(2));
    assert.equal(p.level,3);
    for(const k in start)assert.ok(attributes(p)[k]>start[k]);
    assert.equal(maxHealth(p)-initial[0],growth.health*2);
    assert.equal(maxMana(p)-initial[1],growth.mana*2);
    assert.equal(attackPower(p)-initial[2],growth.power*2);
    const restored=fromSnapshot(snapshot(g)).player;
    assert.deepEqual(attributes(restored),attributes(p));
    assert.equal(maxHealth(restored),maxHealth(p));
  }
});

import {combatStats} from '../../src/stats.js';
test('성장과 직업별 방어·저항·공격 판정',()=>{
  const at=(id,level)=>combatStats({...createGame(id).player,level});
  for(const id of Object.keys(CLASSES)){
    const a=at(id,1),b=at(id,10);
    for(const key of ['armor','resistance','critChance','crushChance','resistChance'])assert.ok(b[key]>a[key]);
    assert.ok(b.critChance+b.crushChance<1);
  }
  assert.ok(at('knight',5).armor>at('priest',5).armor);
  assert.ok(at('priest',5).resistance>at('knight',5).resistance);
});

import {rollStrike} from '../../src/stats.js';
test('직접 타격은 한 판정만 적용',()=>{
  const s={critChance:.125,crushChance:.125};
  assert.deepEqual([0,.125,.25].map(r=>rollStrike(12,s,r).damage),[24,18,12]);
});

import {enemyStrike} from '../../src/stats.js';
test('일반 적과 우두머리의 공격 범주',()=>{
  assert.deepEqual([0,.05,.08].map(r=>enemyStrike(6,false,r).damage),[12,9,6]);
  assert.equal(enemyStrike(6,true,.08).outcome,'crush');
});

import {incomingSpell} from '../../src/stats.js';
test('저항 시 무효, 실패 시 장비와 수비 적용',()=>{
  const s={resistChance:.1,mitigation:.2};
  assert.equal(incomingSpell(100,s,.25,.09),0);
  assert.equal(incomingSpell(100,s,.25,.1),60);
});

import {combatLabel} from '../../src/combat-text.js';
test('특수 판정 문자와 방향',()=>{
  assert.equal(combatLabel({tone:'hurt',outcome:'crush',value:8}),'강타 −8');
  assert.equal(combatLabel({outcome:'resist',value:0}),'저항');
});

import {registerImpact,shakeOffset} from '../../src/impact.js';
test('강한 피격은 겹치지 않고 160ms 내 끝나며 동작 줄이기에서 비활성',()=>{
  const g={time:1};
  for(let i=0;i<5;i++)registerImpact(g,'spell');
  assert.deepEqual(shakeOffset(g.hitShake,1,false),{x:3,y:0});
  assert.deepEqual(shakeOffset(g.hitShake,1,true),{x:0,y:0});
  assert.deepEqual(shakeOffset(g.hitShake,1.17,false),{x:0,y:0});
});
