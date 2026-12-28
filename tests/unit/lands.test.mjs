import assert from 'node:assert/strict';
import test from 'node:test';
import {blocks, regionAt, SPAWN, move} from '../../src/world.js';
import { LINKS } from '../../src/lands.js';

// Same grid, radius and phase as the 145 build. Only count cells that
// can be reached from the well on foot, not decorative map padding.
const baseline={town:248400,field:422500,spring:351300,forest:223800,elite:20000};
const group={'사과향 마을':'town','우물가 마을':'town','바람목 초지':'field','회색 들판':'field',
  '정예 구역':'field','동쪽 샘터':'spring','갈대 물길':'spring','겹빛 숲':'forest','해시계 회랑':'forest','들꽃 고개':'meadow'};
test('광장에서 실제로 연결된 통행 면적은 145판의 여덟 배 이상이다',()=>{
  const w=836,h=810,seen=new Uint8Array(w*h),queue=new Int32Array(w*h);
  let n=0,k=0;
  const counts={town:0,field:0,spring:0,forest:0,elite:0,meadow:0};
  queue[n++]=(Math.round(SPAWN.y/10)+330)*w+Math.round(SPAWN.x/10)+300;
  seen[queue[0]]=1;
  while(k<n){
    const index=queue[k++];
    const p={x:(index%w-300)*10,y:(Math.floor(index/w)-330)*10};
    if(blocks(p))continue;
    const label=regionAt(p);
    counts[group[label]]+=100;
    if(label==='정예 구역') counts.elite+=100;
    for(const i of [index-1,index+1,index-w,index+w])if(!seen[i]){
      seen[i]=1;
      queue[n++]=i;
    }
  }
  console.log('meadow',counts.meadow);
  assert.ok(counts.meadow>4400000);
  for(const zone in baseline){
    console.log(zone,baseline[zone],counts[zone],(counts[zone]/baseline[zone]).toFixed(2)+'x');
    assert.ok(counts[zone] >= 8*baseline[zone],zone);
  }
});
test('동서남북 연결부는 릴레이 이동 없이 왕복하며 숲 잠금은 유지된다',()=>{
  for(const [key,point] of Object.entries(LINKS)){
    const horizontal=key==='east'||key==='west';
    const p={...point};
    const axis=horizontal?'x':'y';
    const span=key==='north'?165:key==='west'?180:220;
    p[axis]-=span;
    for(const step of [1,-1])for(let i=0;i<span*2;i++){
      const old=p[axis];
      move(p,horizontal?step:0,horizontal?0:step);
      assert.equal(p[axis],old+step,key+' at '+p[axis]);
    }
    if(key==='north')assert.ok(blocks(point,12,false));
  }
});

test('방울다리에서 내려올 때 직선으로 걷다가 집 모서리에 걸리면 통로 쪽으로만 미끄러진다',async()=>{
  const {createGame}=await import('../../src/state.js');
  const {step,startDodge}=await import('../../src/game.js');
  const g=createGame('knight');
  for(const x of [262,266,273,292,314,320,324]){
    Object.assign(g.player,{x,y:90});
    for(let i=0;i<60;i++)step(g,.05,{y:1});
    assert.ok(g.player.y>376,'x='+x);
    assert.ok(g.player.x>=274&&g.player.x<=312);
    if(x===292)assert.equal(g.player.x,x);
  }
  Object.assign(g.player,{x:262,y:106});
  step(g,.04,{x:-1,y:1});
  assert.ok(g.player.x<=262);
  Object.assign(g.player,{x:262,y:106});
  assert.equal(startDodge(g,{x:0,y:1}),false);
  step(g,.04);
  assert.equal(g.player.x,262);
});
