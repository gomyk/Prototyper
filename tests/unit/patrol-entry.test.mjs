import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,snapshot,fromSnapshot,respawnCreatureStats} from '../../src/state.js';
import {CLASSES} from '../../src/world.js';

test('281 길가의 첫 두 개체만 1레벨이고 재생성과 로드는 원래 범위를 따른다',t=>{
  t.mock.method(Math,'random',()=>.999);
  const entry=['wolf-west','wolf-south'];
  for(const role of Object.keys(CLASSES)){
    const game=createGame(role);
    const pack=game.monsters.filter(m=>['wolf-west','wolf-south','wolf-north','wolf-east'].includes(m.id));
    assert.equal(pack.length,4);
    for(const wolf of pack){
      assert.equal(wolf.level,entry.includes(wolf.id)?1:3);
      assert.equal(wolf.hp,wolf.health);
      if(entry.includes(wolf.id)){
        assert.equal(wolf.hp,64);
        const fresh=respawnCreatureStats(wolf);
        assert.equal(fresh.level,3);
        Object.assign(wolf,fresh,{health:39});
      }
    }
    const saved=fromSnapshot(snapshot(game));
    for(const id of entry){
      const wolf=saved.monsters.find(m=>m.id===id);
      assert.deepEqual([wolf.level,wolf.hp,wolf.health],[3,100,39]);
    }
  }
});

import {maxHealth,recoveryRates} from '../../src/state.js';
import {recoverySeconds} from '../../src/feedback.js';
test('285 자연 회복 예정 시간은 6직업의 회복량을 따르고 전투·위험·만피 때 숨는다',()=>{
  for(const role of Object.keys(CLASSES)){
    const {player}=createGame(role);
    for(const level of [1,6,10]){
      player.level=level;
      player.health=maxHealth(player);
      assert.equal(recoverySeconds(player,false),0);
      player.health-=2.3*recoveryRates(player).health;
      assert.equal(recoverySeconds(player,false),3);
      assert.equal(recoverySeconds(player,true),0);
      player.health=maxHealth(player)/4;
      assert.equal(recoverySeconds(player,false),0);
      player.health=0;
      assert.equal(recoverySeconds(player,false),0);
    }
  }
});

import {objectives} from '../../src/quests.js';
test('286 추격과 휴식, 순찰 시체와 놓친 장작을 구별한다',()=>{
  const game=createGame('knight'),q=game.quests;
  Object.assign(game.player,{health:64,x:846,y:465});
  Object.assign(q,{hunt:'hunt',huntKills:1,huntLoot:1});
  game.selectedId='wolf-west';
  const task=()=>objectives(game).find(entry=>entry.id==='hunt');
  assert.match(task().next,/체력 회복 중/);
  game.player.lastHit=1;
  assert.match(task().hint,/전투가 끝나면/);
  const wolf=game.monsters.find(m=>m.id==='wolf-west');
  wolf.target='player';
  assert.match(task().next,/추격/);
  wolf.target=null;
  game.player.y=352;
  assert.match(task().hint,/포석길/);
  q.huntKills++;
  assert.match(task().next,/장작 찾기/);
  game.drops.push({x:846,y:352,kind:'wolf',questHunt:true,lifetime:10});
  assert.match(task().next,/장작 줍기/);
  game.drops=[];
  q.huntLoot++;
  game.player.health=120;
  assert.match(task().next,/기본 공격/);
});

import {pursuerCount} from '../../src/feedback.js';
test('288 추격 수는 플레이어를 향해 움직이는 적만 센다',()=>{
  const wolf={kind:'wolf',moving:true,target:'player',health:64};
  const rest=[{target:null},{moving:false},{target:'trainer'},{returning:true},{health:0},{kind:'training'}];
  assert.equal(pursuerCount(rest.map(change=>({...wolf,...change}))),0);
  assert.equal(pursuerCount([wolf,{...wolf,kind:'boar'}]),2);
});

test('407 공격 중에 시작을 권하지 않고 장작과 보고를 우선한다',()=>{
  const g=createGame('knight'), wolf=g.monsters.find(m=>m.id==='wolf-west');
  g.quests.hunt='hunt';
  Object.assign(g.player,{x:840,y:365});
  g.selectedId=wolf.id;
  const step=()=>objectives(g).find(entry=>entry.id==='hunt').next;
  assert.match(step(),/기본 공격 시작/);
  g.attackIntent=wolf.id;
  assert.equal(step(),'연속 공격 중');
  g.movementActive=true;
  assert.match(step(),/멈추면/);
  g.attackIntent=null;
  g.movementActive=false;
  g.auto.state='hunting';
  assert.match(step(),/자동으로/);
  wolf.y+=160;
  assert.equal(step(),'공격 거리 밖');
  g.auto.state='paused';
  assert.match(step(),/일시 정지/);
  g.drops.push({x:840,y:365,questHunt:true});
  assert.match(step(),/장작 줍기/);
  Object.assign(g.quests,{huntKills:16,huntLoot:16});
  assert.doesNotMatch(step(),/사냥|장작/);
});

import {patrolCombatCue} from '../../src/quests.js';
test('408 순찰 카드가 거리, 줍기, 집중 정지와 수동 중단을 구별한다',()=>{
  const g=createGame('knight'), target={...g.player,id:'wolf-west'};
  assert.match(patrolCombatCue(g,null,false),/가까이/);
  assert.match(patrolCombatCue(g,target,false),/기본 공격/);
  g.attackIntent=target.id;
  assert.match(patrolCombatCue(g,target,false),/연속/);
  g.movementActive=true;
  assert.match(patrolCombatCue(g,target,false),/멈추면/);
  assert.match(patrolCombatCue(g,target,true),/표식/);
  g.auto.state='hunting';
  assert.match(patrolCombatCue(g,target,true),/자동/);
  Object.assign(g.auto,{state:'paused',pause:'가방 가득'});
  assert.match(patrolCombatCue(g,target,true),/가방 가득/);
});
