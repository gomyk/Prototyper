import test from 'node:test';
import assert from 'node:assert/strict';
import {plateStyle,healthPixels,monsterHealth} from '../../src/monster-plate.js';

test('297 저체력 한 픽셀과 일반·선택·정예 테두리 구분',()=>{
  for(const scale of [.6,1,1.25,1.5,2,2.75]){
    assert.equal(healthPixels(scale,0).fill,0);
    assert.equal(healthPixels(scale,.001).fill,1);
    const full=healthPixels(scale,1);
    assert.equal(full.fill,full.width);
  }
  const colors=[[false,false],[true,false],[true,true]].map(args=>plateStyle(...args).rim);
  assert.equal(new Set(colors).size,3);
});

test('297 달리는 적의 막대가 픽셀 경계를 지나도 가로세로 크기는 고정된다',()=>{
  const boxes=[];
  const ctx={getTransform:()=>({a:1.25,d:1.24,e:6.2,f:2.8}),
    setTransform(...args){assert.ok(args.every(Number.isInteger));},
    fillRect(...args){boxes.push(args);},save(){},restore(){}};
  for(const x of [0,.2,.6,1])monsterHealth(ctx,x,x,.45,plateStyle(true,false));
  for(let i=4;i<boxes.length;i++)assert.deepEqual(boxes[i],boxes[i%4]);
});

import {SPRITES,portraitCrop} from '../../src/scene-art-layout.js';
test('299 모든 화자의 초상화가 원본 칸 안에 정수 픽셀 정사각형으로 들어간다',()=>{
  for(const [id,{source:[left,top,width,height]}] of Object.entries(SPRITES)){
    const [x,y,w,h]=portraitCrop(id);
    assert.equal(w,h);
    assert.ok([x,y,w,h].every(Number.isInteger));
    assert.ok(x>=left && y>=top && x+w<=left+width && y+h<=top+height,id);
  }
});
