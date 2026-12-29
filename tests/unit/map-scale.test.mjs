import test from 'node:test';
import assert from 'node:assert/strict';
import {mapScale,drawRuler} from '../../src/map-scale.js';
import {detailBounds} from '../../src/travel-camera.js';

test('392 지도 막대는 경로와 같은 월드 단위를 쓰고 화면 너비의 22%를 넘지 않는다',()=>{
  for (const [w,h] of [[260,236],[306,224],[330,300],[598,544]]) {
    for (const scale of [Math.min(w/8006,h/7774),w/detailBounds({x:0,y:0},true,w/h).width]) {
      const bar=mapScale(scale,w);
      assert.ok(bar.length<=w*.22);
      assert.ok(Math.abs(bar.length/scale/10-bar.meters)<.001);
    }
  }
  assert.equal(mapScale(0,320),null);
});

test('392 표시할 모서리가 없다면 지명·퀘스트 기호를 우선한다',()=>{
  drawRuler({},260,236,.1,[{x:24,y:216,radius:12},{x:224,y:216,width:52},{x:30,y:17,radius:10}]);
});
