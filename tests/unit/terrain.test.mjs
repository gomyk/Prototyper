import {test} from 'node:test';
import assert from 'node:assert/strict';
import {visibleTiles,resolveTerrain,TILE,PAD,SIZE} from '../../src/terrain-detail.js';
import {terrainCache} from '../../src/terrain-cache.js';

test('228 음수 월드와 화면 경계 타일도 빈틈·중복 없이 화면을 채운다',()=>{
  for(const [width,height] of [[390,844],[1700,980],[TILE,TILE],[2448,1280]]) {
    for(const tx of [-7301,-1,0,1,TILE,4315])for(const ty of [-1504,-1,0,284]){
      const tiles=visibleTiles(width,height,tx,ty);
      assert.equal(new Set(tiles.map(t=>t.x+','+t.y)).size,tiles.length);
      let area=0;
      for(const {x,y} of tiles) {
        assert.ok(x%TILE===0 && y%TILE===0);
        const w=Math.min(x+tx+TILE,width)-Math.max(0,x+tx);
        const h=Math.min(y+ty+TILE,height)-Math.max(0,y+ty);
        assert.ok(w>0 && h>0);
        area+=w*h;
      }
      assert.equal(area,width*height);
    }
  }
});

test('228 평탄한 바탕·알파와 픽셀 범위를 지키고 흐릿한 경계만 강조한다',()=>{
  const src=new Uint8ClampedArray(SIZE*SIZE*4);
  for(let i=0;i<SIZE*SIZE;i++){
    const value=i%SIZE<100?40:i%SIZE<104?75:160;
    src.set([value,value,value,192],i*4);
  }
  resolveTerrain(src,2);
  for(let x=PAD;x<SIZE-PAD;x++){
    const k=(SIZE*50+x)*4;
    assert.equal(src[k],src[k+1]);
    assert.equal(src[k],src[k+2]);
    assert.equal(src[k+3],192);
    if(x<90)assert.equal(src[k],40);
    if(x>115)assert.equal(src[k],160);
  }
  assert.ok(src[(SIZE*50+103)*4]<75);
  assert.ok(src[(SIZE*50+104)*4]>160);
});

test('228 오프스크린 캔버스를 지원하지 않으면 기존 지형을 직접 그린다',()=>{
  const draw=()=>true;
  assert.equal(terrainCache(draw),draw);
});

test('298 작은 화면의 교차 무늬만 억제하고 담장 경계와 원색은 유지한다',()=>{
  const image=new Uint8ClampedArray(SIZE*SIZE*4);
  for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){
    const v=x<140?100+(x+y)%2*40:x<240?90:160;
    image.set([v+5,v,v-6,255],(y*SIZE+x)*4);
  }
  const pixel=(arr,x)=>arr[(100*SIZE+x)*4+1];
  for(const scale of [.6,.9,1,1.2]){
    const src=image.slice();
    resolveTerrain(src,scale);
    assert.ok(pixel(src,101)-pixel(src,100)<40);
    assert.ok(pixel(src,240)-pixel(src,239)>70);
    const start=100*SIZE*4;
    for(let x=70;x<265;x++){
      const k=start+x*4;
      assert.equal(src[k]-src[k+1],5);
      assert.equal(src[k+1]-src[k+2],6);
      assert.equal(src[k+3],255);
    }
  }
});

import {upcomingTiles} from '../../src/terrain-detail.js';

test('302 이동 방향의 경계만 준비하고 정지·순간이동·용량 초과는 건너뛴다',()=>{
  const next=(dx,dy,limit=40)=>upcomingTiles(320,320,-12,-12,dx,dy,visibleTiles(320,320,-12,-12),limit).map(t=>[t.x,t.y]);
  assert.deepEqual(next(0,0),[]);
  assert.deepEqual(next(218,0),[]);
  assert.deepEqual(next(-8,0),[[TILE,0]]);
  assert.deepEqual(next(4,0),[[-TILE,0]]);
  assert.deepEqual(next(0,-4),[[0,TILE]]);
  assert.equal(next(-4,-4).length,3);
  assert.equal(next(-4,-4,2).length,1);
  assert.deepEqual(next(0,-4,1),[]);
});

import {terrainView,visible} from '../../src/landscape.js';
test('313 가림 경로가 화면 가장자리에 한 픽셀이라도 남으면 그린다',()=>{
  for(const [width,height] of [[320,568],[568,320],[1280,800]]){
    for(const zoom of [1,1.5,2,3.9]){
      const view=terrainView({canvas:{width,height},getTransform:()=>({a:zoom,d:zoom,e:-530,f:-990})});
      const b={x:view.left,y:view.top,w:80,h:75};
      assert.equal(visible({...b,x:view.right},view),false);
      assert.equal(visible({...b,y:view.bottom},view),false);
      assert.equal(visible({...b,x:view.right-1/zoom},view),true);
      assert.equal(visible({...b,y:view.bottom-1/zoom},view),true);
      assert.equal(visible({...b,x:view.left-80+1/zoom},view),true);
      assert.equal(visible({...b,y:view.top-75+1/zoom},view),true);
    }
  }
});

import {waveTint} from '../../src/scene-art-layout.js';
test('329 물결은 세로로 짧은 타원과 건물 네 모서리까지 비교한다',()=>{
  const wave={x:100,y:200,radius:100};
  assert.equal(waveTint([80,180,40,40],wave),true);
  assert.equal(waveTint([80,277,40,40],wave),false);
  assert.equal(waveTint([80,270,40,40],wave),null);
  assert.equal(waveTint([0,0,300,300],wave),null);
  assert.equal(waveTint([180,240,10,10],wave),null);
});
