import {test} from 'node:test';
import assert from 'node:assert/strict';
import {guideArrow} from '../../src/guide-arrow.js';

test('401 빈 길에서 이전 반경과 각도를 유지한다',()=>{
  const hero={x:402,y:590};
  assert.deepEqual(guideArrow(hero,{x:502,y:590},[]),{x:454,y:566,angle:0});
  assert.deepEqual(guideArrow(hero,{x:402,y:350},[]),{x:402,y:497,angle:-Math.PI/2});
});

test('401 모아와 이름표를 피해도 작업장 방향은 같다',()=>{
  const hero={x:402,y:590}, goal={x:404,y:350};
  const blocks=[{left:382,right:422,top:488,bottom:550},{left:359,right:445,top:452,bottom:489,feet:550}];
  const arrow=guideArrow(hero,goal,blocks);
  assert.equal(arrow.angle,guideArrow(hero,goal,[]).angle);
  assert.ok(blocks.every(b=>arrow.x+12<=b.left || arrow.x-12>=b.right ||
    arrow.y+12<=b.top || arrow.y-12>=b.bottom));
});

test('401 모아 앞을 가로지르는 동안 화살표가 반대편으로 튀지 않는다',()=>{
  const name={left:359,right:445,top:452,bottom:489,feet:550};
  let last;
  for(let x=380;x<=425;x++){
    const pos=guideArrow({x,y:590},{x:404,y:350},[name]);
    if(last)assert.ok(Math.hypot(last.x-pos.x,last.y-pos.y)<2);
    last=pos;
  }
});
