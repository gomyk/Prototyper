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
