import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../../src/state.js';
import {questNavigation} from '../../src/quests.js';
import {blocks,move,distance,PLACES,PLAYER_SPEED,INTERACTION_RANGE} from '../../src/world.js';

function follow(game,dest,keys,dt,seconds){
  const p=game.player;
  for(let k=0;k<seconds/dt && distance(p,dest)>INTERACTION_RANGE;k++){
    const {point}=questNavigation(game,'provision');
    let dx=point.x-p.x,dy=point.y-p.y;
    if(keys){
      const ax=Math.abs(dx),ay=Math.abs(dy);
      dx=ax>ay*.42?Math.sign(dx):0;
      dy=ay>ax*.42?Math.sign(dy):0;
    }
    const stride=dt*PLAYER_SPEED/Math.max(1,Math.hypot(dx,dy));
    move(p,dx*stride,dy*stride,undefined,false);
  }
  assert.ok(distance(p,dest)<=INTERACTION_RANGE,JSON.stringify({x:p.x,y:p.y,keys,dt}));
}

test('335 모아 근처 54개 위치에서 작업장까지 우물에 걸리지 않는다',()=>{
  const game=createGame('knight');
  Object.assign(game.quests,{hunt:'done',provisionStage:'active',provisionIndex:0});
  let n=0;
  for(const x of [338,351,362,372,378,384,395,402,428,456,468]){
    for(const y of [490,532,550,565,580,602,615]){
      if(blocks({x,y})||distance({x,y},PLACES.caretaker)>INTERACTION_RANGE)continue;
      for(const keys of [true,false])for(const dt of [1/30,1/60,.02]){
        Object.assign(game.player,{x,y});
        follow(game,PLACES.workshop,keys,dt,4);
        n++;
      }
    }
  }
  assert.equal(n,324);
});

test('336 물동이 조사 후 장터로 향할 때 8방향 이동도 통로에 맞춘다',()=>{
  const game=createGame('knight');
  Object.assign(game.quests,{hunt:'done',provisionStage:'active',provisionIndex:3,provisionStep:1});
  let n=0;
  for(const x of [222,234,255,272,292,311,328,345,361]){
    for(const y of [558,562,577,585]){
      if(blocks({x,y})||distance({x,y},PLACES.well)>INTERACTION_RANGE)continue;
      for(const keys of [true,false])for(const dt of [1/30,1/60,.02]){
        Object.assign(game.player,{x,y});
        follow(game,PLACES.market,keys,dt,12);
        n++;
      }
    }
  }
  assert.equal(n,132);
});

import {roadDistance} from '../../src/habitats.js';
test('346 시계탑 조사자는 산등성이의 강한 토끼를 지나기 전에 중앙 숲길로 합류한다',()=>{
  const g=createGame('beast'),p=g.player;
  Object.assign(g.quests,{hunt:'done',well:'restored',restore:'restored',forest:'inspect',forestKills:16});
  p.level=7;
  let n=0;
  for(const x of [153,375,410,446,478,503])for(const y of [-193,-242,-274,-300]){
    if(blocks({x,y}))continue;
    for(const keys of [true,false])for(const dt of [1/30,.05,1/60]){
      Object.assign(p,{x,y});
      for(let i=0;i<7/dt && p.y>-635;i++){
        const {point}=questNavigation(g,'forest');
        let dx=point.x-p.x,dy=point.y-p.y;
        if(keys){
          const ax=Math.abs(dx),ay=Math.abs(dy);
          dx=ax>ay*.42?Math.sign(dx):0;
          dy=ay>ax*.42?Math.sign(dy):0;
        }
        const stride=dt*PLAYER_SPEED/Math.max(1,Math.hypot(dx,dy));
        move(p,dx*stride,dy*stride);
        if(p.y< -414)assert.ok(roadDistance(p,130)<=37,JSON.stringify({x,y,keys,dt}));
      }
      assert.ok(p.y<=-635);
      n++;
    }
  }
  assert.equal(n,120);
});

test('346 탁본을 뜬 뒤 회랑 출구 양쪽에서 8방향으로도 숲까지 내려간다',()=>{
  const g=createGame('beast'),p=g.player;
  Object.assign(g.quests,{hunt:'done',well:'restored',restore:'restored',forest:'inspect',forestKills:16,towerRead:true});
  p.level=7;
  for(const x of [230,254,266.08,290,340,360,403])for(const y of [-836,-850,-892]){
    if(blocks({x,y}))continue;
    for(const dt of [1/60,.05]){
      Object.assign(p,{x,y});
      for(let i=0;i<5/dt && p.y< -620;i++){
        const {point}=questNavigation(g,'forest');
        const dx=point.x-p.x,dy=point.y-p.y;
        const u=Math.abs(dx)>Math.abs(dy)*.42?Math.sign(dx):0;
        const v=Math.abs(dy)>Math.abs(dx)*.42?Math.sign(dy):0;
        const stride=dt*PLAYER_SPEED/Math.max(1,Math.hypot(u,v));
        move(p,u*stride,v*stride);
      }
      assert.ok(p.y>=-620,JSON.stringify({x,y,dt,position:[p.x,p.y]}));
    }
  }
});

test('346 저속 방향키로 회랑과 나무 사이 모서리에서 빠져나온다',()=>{
  const g=createGame('beast'),p=g.player;
  Object.assign(g.quests,{hunt:'done',well:'restored',restore:'restored',forest:'inspect',forestKills:16});
  p.level=7;
  for(const [x,y,towerRead] of [[282.9922,-523.0202,false],[268.9905,-679.9099,true]]){
    g.quests.towerRead=towerRead;
    Object.assign(p,{x,y});
    for(let i=0;i<360 && (towerRead?p.y< -502:p.y> -690);i++){
      const {point}=questNavigation(g,'forest');
      const dx=point.x-p.x,dy=point.y-p.y;
      const u=Math.abs(dx)>Math.abs(dy)*.42?Math.sign(dx):0;
      const v=Math.abs(dy)>Math.abs(dx)*.42?Math.sign(dy):0;
      const stride=PLAYER_SPEED/180/Math.max(1,Math.hypot(u,v));
      move(p,u*stride,v*stride);
    }
    assert.ok(towerRead?p.y>=-502:p.y<=-690,[p.x,p.y].join(','));
  }
});
