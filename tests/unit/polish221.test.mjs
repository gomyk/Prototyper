import test from 'node:test';
import assert from 'node:assert/strict';
import {showCombatText, createCombatTextLayer} from '../../src/combat-text.js';
import {registerImpact,shakeOffset} from '../../src/impact.js';
import {createGame,gainXp,xpToLevel} from '../../src/state.js';
const fixture=()=>({effects:[],effectSerial:0,time:0});
const target={kind:'wolf',x:150,y:300};


test('202 연타 피해 숫자 간격',()=>{
  const g=fixture();
  for(let i=0;i<3;i++)showCombatText(g,target,12,'hit');
  g.effects.shift();
  showCombatText(g,target,6,'hurt');
  assert.deepEqual(g.effects.map(e=>e.lane),[1,2,0]);
});
import {textMargin} from '../../src/combat-text.js';

test('203 가장자리 숫자 잘림 방지',()=>{
  assert.equal(textMargin(320,200),141);
  assert.equal(textMargin(100,200),50);
});

test('204 동작 줄이기에서 고정 전투 문자',()=>{
  assert.deepEqual(shakeOffset({strength:3,start:0},.05,true),{x:0,y:0});
});

test('205 난전에서 특수 판정 보존',()=>{
  const g=fixture();
  showCombatText(g,target,20,'hit','crit');
  for(let i=1;i<=6;i++)showCombatText(g,target,i,'hit');
  assert.deepEqual(g.effects.map(e=>e.value),[20,4,5,6]);
});

test('206 연속 피격 흔들림 완화',()=>{
  const g=fixture();
  registerImpact(g,'crit');g.time=.06;registerImpact(g,'crush');
  assert.equal(g.hitShake.start,0);
});

test('207 피격 흔들림 강도 설정',()=>{
  assert.deepEqual(shakeOffset({start:0,strength:3},0,false,0),{x:0,y:0});
});
import {enemyGain} from '../../src/enemy-audio.js';

test('208 몬스터 효과음 별도 음량',()=>{
  assert.equal(enemyGain('enemy-frost',.4),.4);
  assert.equal(enemyGain('hit',0),1);
});

test('209 몬스터 음량 미리 듣기',()=>{
  assert.equal(enemyGain('enemy-wolf',0),0);
});
import {enemyLabels,ENEMY_MIX} from '../../src/enemy-audio.js';

test('210 공격음과 주문음 선택 청취',()=>{
  assert.deepEqual(Object.keys(enemyLabels).sort(),Object.keys(ENEMY_MIX).sort());
});
import {createEnemyMixer} from '../../src/enemy-audio.js';

test('211 무리 전투에서 주문음 우선',()=>{
  const mix=createEnemyMixer();
  assert.deepEqual(mix(['enemy-boar','enemy-wolf','enemy-frost'],1),['enemy-frost','enemy-boar']);
  assert.deepEqual(mix(['enemy-frost','hit'],50),['hit']);
});
import * as feedback from '../../src/feedback.js';

test('212 재사용 대기 종료 시점 정정',()=>{
  assert.deepEqual([0,.001,.2,.21].map(feedback.cooldownText),['','0.1','0.2','0.3']);
});

test('213 기술 슬롯 마나 부족 안내',()=>{
  assert.equal(feedback.skillHint(0,5,5),'');
  assert.equal(feedback.skillHint(.1,1,5),'0.1');
});

test('214 방어 기술 지속시간',()=>{
  assert.equal(feedback.guardText({time:4,guarding:{until:4}}),'');
});

test('215 지속 회복 횟수 안내',()=>{
  assert.equal(feedback.healingText({healing:[{target:'trainer',ticks:3}]}),'');
});

test('216 대상의 둔화와 출혈 상태',()=>{
  assert.equal(feedback.ailments({bleeding:[{target,ticks:3}]},{}),'');
});

test('217 레벨업 순간 실제 성장량 표시',()=>{
  const g=createGame('knight');gainXp(g,xpToLevel(1)+xpToLevel(2));
  assert.deepEqual(g.levelUp.gains,{health:20,mana:6,power:4});
});

test('218 다음 레벨까지 남은 경험치',()=>{
  const g=createGame('knight');gainXp(g,13);
  assert.equal(xpToLevel(g.player.level)-g.player.xp,45);
});
import {ratingChange} from '../../src/stats.js';

test('219 다음 레벨 전투 수치 비교',()=>{
  assert.equal(ratingChange(.2,.18,true),'−2%p');
  assert.equal(ratingChange(12,17),'+5');
});
import {growthOf} from '../../src/stats.js';

test('220 직업별 성장 산식 설명',()=>{
  assert.equal(growthOf(createGame('rogue').player).power,2.5);
});

test('221 체력 위기 표시',()=>{
  const p=createGame('knight').player;
  assert.deepEqual([0,1,30,31].map(health=>feedback.lowHealth({...p,health})),[false,true,true,false]);
});
