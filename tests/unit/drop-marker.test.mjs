import test from 'node:test';
import assert from 'node:assert/strict';
import {dropMarker,markerHit} from '../../src/drop-marker.js';

test('402 사냥감 옆 표식과 직접 터치 범위가 같은 쪽을 따른다',()=>{
  const hero={x:0,y:0};
  for(const side of [-1,1]){
    const body={x:15*side,y:0};
    const marker=dropMarker(body,hero,false);
    assert.equal(Math.sign(marker.x-body.x),side);
    assert.ok(markerHit({x:body.x+29*side,y:-17},marker));
    assert.ok(!markerHit({x:body.x-29*side,y:-17},marker));
  }
});

test('402 장비도 있으면 오른쪽 테두리와 의뢰 표식은 겹치지 않는다',()=>{
  const marker=dropMarker({x:30,y:20},{x:0,y:0},true);
  assert.ok(marker.x+12<30+24-14);
});

test('402 사냥감이 캐릭터 뒤에 있어도 노란 표식은 얼굴 옆에 남는다',()=>{
  const hero={x:200,y:400};
  for(const x of [194,200,206]) {
    assert.ok(Math.abs(dropMarker({x,y:370},hero,false).x-hero.x)>=31);
  }
});
