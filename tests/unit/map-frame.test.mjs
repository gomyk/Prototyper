import test from 'node:test';
import assert from 'node:assert/strict';
import {mapFrame} from '../../src/map-frame.js';

test('394 지도는 정지하면 유지하고 방향·축척·이동·장비·경로·복원·화면 변화에 갱신한다',()=>{
  const canvas=Object.assign(new EventTarget(),{clientWidth:280,clientHeight:200,dataset:{}});
  const player={x:1,y:2,facing:{x:0,y:1}};
  const marker={id:'hunt',action:'travel',point:{x:200,y:15},path:[],tracked:true};
  const mini=mapFrame(canvas,true), large=mapFrame(canvas,false);
  let art={},damaged=false;
  const check=(m,l)=>{
    for(const [fn,expected] of [[mini,m],[large,l]]){
      assert.equal(fn(art,player,[{...marker}],2,damaged),expected);
      assert.equal(fn(art,player,[{...marker}],2,damaged),false);
    }
  };
  check(true,true);
  player.facing.y=-1;check(true,false);
  canvas.dataset.detail='true';check(false,true);
  for(const change of [()=>player.x++,()=>marker.point.y++,()=>marker.path=[],()=>marker.tracked=false,
    ()=>damaged=true,()=>art={},()=>canvas.clientWidth++,()=>canvas.dispatchEvent(new Event('contextrestored'))]){
    change();check(true,true);
  }
});
