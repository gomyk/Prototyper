import test from 'node:test';
import assert from 'node:assert/strict';
import {stickVector} from '../../src/touch.js';

test('386 스틱 중심에서 걷기까지 속도가 튀지 않고 서서히 늘어난다',()=>{
  for(const radius of [24,36,48]){
    const speed = v => stickVector(v * radius,0,radius).x;
    assert.equal(speed(.14),0);
    assert.ok(speed(.141)>0 && speed(.141)<.002);
    assert.ok(Math.abs(speed(.57)-.5)<1e-12);
    assert.equal(speed(1.5),1);
  }
  assert.deepEqual(stickVector(0,0,0),{x:0,y:0});
});

test('386 손가락이 살짝 비껴도 직진하고 각도를 키우면 원래 대각선으로 이어진다',()=>{
  for(const sign of [-1,1]){
    assert.deepEqual(stickVector(sign*40,-2,35),{x:sign,y:0});
    assert.deepEqual(stickVector(-2,sign*40,35),{x:0,y:sign});
    const v=stickVector(sign*40,5,35);
    assert.ok(v.y>0 && v.y<.12);
    assert.ok(Math.abs(Math.hypot(v.x,v.y)-1)<1e-12);
    const diagonal=stickVector(30,sign*40,35);
    assert.equal(diagonal.x,.6);
    assert.equal(diagonal.y,sign*.8);
  }
});
