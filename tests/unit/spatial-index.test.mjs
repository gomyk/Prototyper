import {test} from 'node:test';
import assert from 'node:assert/strict';
import {blocks,BLOCKERS} from '../../src/world.js';
import {insideLand} from '../../src/lands.js';
import {roadDistance} from '../../src/habitats.js';

test('231 좁혀 찾은 충돌과 도로 거리는 전역 검사와 같다',()=>{
  function full(p,r,open) {
    if(!insideLand(p,r,open))return true;
    return BLOCKERS.some(b=>{
      const x=Math.max(b.x,Math.min(p.x,b.x+b.width));
      const y=Math.max(b.y,Math.min(p.y,b.y+b.height));
      return Math.hypot(p.x-x,p.y-y)<r;
    });
  }
  let seed=13;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  for(let i=0;i<24000;i++){
    const point={x:rand()*8100-2900,y:rand()*7900-3200};
    const radius=[4,10,12,14,16,30,32,45][i%8];
    const open=i%3!==0;
    assert.equal(blocks(point,radius,open),full(point,radius,open));
    const limit=[38,67,76,126,130][i%5];
    assert.equal(roadDistance(point,limit),Math.min(limit,roadDistance(point)));
  }
});
