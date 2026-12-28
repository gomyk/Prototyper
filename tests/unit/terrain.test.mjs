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
