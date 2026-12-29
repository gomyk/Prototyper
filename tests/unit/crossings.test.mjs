import test from 'node:test';
import assert from 'node:assert/strict';
import { WIDE as PANORAMA } from '../../src/lands.js';
import { overviewBounds,travelCamera } from '../../src/travel-camera.js';
import { blocks, PLACES, distance, INTERACTION_RANGE } from '../../src/world.js';
import { createGame,snapshot,fromSnapshot } from '../../src/state.js';
import { questNavigation } from '../../src/quests.js';

test('방울다리 중심, 돌계단과 흰꽃나무 아래 길은 열리고 물가와 지붕은 닫힌다',()=>{
  for(let y=-188;y<=400;y++) for (const x of [282,292,302]) assert.ok(!blocks({x,y}));
  for(const x of [160,365,540]) for (const y of [15,61,112]) assert.ok(blocks({x,y}));
  for(let x=1370;x<1740;x++) assert.ok(!blocks({x,y:590}));
  for(let y=180;y<310;y++) assert.ok(!blocks({x:1765,y}));
  assert.ok(blocks({x:1490,y:509}));
  assert.ok(distance({x:292,y:-95},PLACES.ranger) < INTERACTION_RANGE);
  assert.ok(PLACES.ranger.x>330);
});
test('닫힌 다리가 마을 화면과 지도에서 보이고 모든 카메라가 배경 안에 머문다',()=>{
  for(const [w,h] of [[320,568],[375,812],[412,915],[1024,768],[1280,800],[1920,1080],[768,1024]]){
    const player={x:292,y:38};
    const camera=travelCamera(player,w,h,false);
    assert.ok((-115-camera.y)*camera.zoom>24);
    assert.ok((38-camera.y)*camera.zoom>h*.32);
    for(const local of [true,false])assert.ok(overviewBounds(player,false,local).y < -130);
    for(const open of [true,false]) for(let x=31;x<2210;x+=32) for(const y of [-640,-150,38,580,862]){
      if(blocks({x,y},12,open))continue;
      const c=travelCamera({x,y},w,h,open);
      assert.ok(c.x>=PANORAMA.x && c.x+w/c.zoom<=PANORAMA.x+PANORAMA.width+.01);
      assert.ok(c.y>=PANORAMA.y && c.y+h/c.zoom<=PANORAMA.y+PANORAMA.height+.01);
    }
  }
});
test('옛 지붕 좌표의 저장은 계단으로 옮기고 아랫길의 저장과 귀환 방향은 유지한다',()=>{
  const g=createGame('hunter');
  Object.assign(g.player,{x:500,y:70,level:4});
  Object.assign(g.quests,{hunt:'done',provisionIndex:8,restore:'seed'});
  const restored=fromSnapshot(snapshot(g));
  assert.equal(restored.player.x,292);
  assert.equal(restored.player.y,70);
  assert.equal(restored.quests.restore,'seed');
  Object.assign(g.player,{x:1530,y:590});
  const east=fromSnapshot(snapshot(g));
  assert.equal(east.player.x,1530);
  assert.match(questNavigation(east).hint,/아랫길/);
});


test('들판 경계에 빠질 틈이 없고 예전 바위가 사라진 잔디는 지나간다',()=>{
  for (let x=744;x<2120;x++){
    assert.ok(blocks({x,y:112}));
    assert.equal(blocks({x,y:795}), x < 868 || x > 974);
  }
  for(const [x,y] of [[1270,620],[1361,230],[895,352],[1765,210]]) assert.ok(!blocks({x,y}));
});


import { watercourse } from '../../src/watercourse.js';
test('물길 장식은 모션 감소에서 정지하고, 흑백일 때 등불을 켜지 않는다',()=>{
  let pixels=0,lights=0;
  const ctx={save(){},restore(){},fillRect(){pixels++},beginPath(){},ellipse(){},stroke(){},
    createRadialGradient(){lights++;return {addColorStop(){}}}};
  const g=createGame('knight');
  Object.assign(g.player,{x:292,y:0});
  watercourse(ctx,g,'color',true);
  assert.equal(pixels,0);
  watercourse(ctx,g,'gray',false);
  assert.ok(pixels>0);
  assert.equal(lights,0);
  watercourse(ctx,g,'color',false,{x:292,y:517,radius:25});
  assert.equal(lights,0);
  watercourse(ctx,g,'color',false);
  assert.equal(lights,9);
});


import { detailBounds,edgeWaypoint } from '../../src/travel-camera.js';
test('주변 지도는 위치와 종횡비를 보존하고 멀리 있는 목표 방향을 가리킨다',()=>{
  for(const p of [{x:292,y:38},{x:111,y:-629},{x:2105,y:723}]){
    const map=detailBounds(p,p.y<0,1.7);
    assert.ok(p.x>map.x && p.x<map.x+map.width && p.y>map.y && p.y<map.y+map.height);
    assert.ok(Math.abs(map.width/map.height-1.7)<.001);
  }
  assert.deepEqual(edgeWaypoint({x:160,y:90},{x:800,y:90},320,180),{x:306,y:90});
  assert.deepEqual(edgeWaypoint({x:160,y:90},{x:160,y:-800},320,180),{x:160,y:14});
});


import { questMapMarkers } from '../../src/quests.js';
import { mapLabels } from '../../src/map-labels.js';

test('계단 중앙에서 다리를 건너면 이동 표식 하나가 솔의 대화로 바뀐다',()=>{
  const g=createGame('knight');
  Object.assign(g.quests,{hunt:'done',provisionIndex:8,restore:'restored',forest:'enter'});
  Object.assign(g.player,{level:5,x:292,y:153});
  const actions=()=>questMapMarkers(g).filter(m=>m.id==='forest').map(m=>m.action);
  assert.deepEqual(actions(),['travel']);
  Object.assign(g.player,{y:-95});
  g.quests.forest='intro';
  assert.deepEqual(actions(),['interact']);
  assert.match(questNavigation(g).hint,/솔과 대화/);
  for(let y=170;y>=-110;y-=2){
    const c=travelCamera({x:292,y},1280,800,true);
    assert.ok(Math.abs((292-c.x)*c.zoom/1280-.49)<.003);
  }
});
test('주변 지도 지명은 화면 가장자리에서 잘리거나 화살표를 가리지 않는다',()=>{
  const names=mapLabels(260,150,[{x:130,y:9,width:68},{x:130,y:19,width:50},{x:-50,y:60,width:55}],[{x:130,y:11,radius:12}]);
  assert.equal(names.length,2);
  for(const n of names) {
    assert.ok(n.x-n.width/2>0 && n.x+n.width/2<260 && n.y>=10);
    assert.ok(Math.abs(n.x-130)>n.width/2+12);
  }
});


test('바뀐 들판 경계에 걸린 저장과 줍지 않은 재료를 같은 길로 옮긴다',()=>{
  const g=createGame('knight');
  for(const [x,y] of [[1498,42],[844,801],[1520,789],[2080,598]]){
    const data=snapshot(g);
    Object.assign(data.player,{x,y});
    data.drops=[{x,y,id:'wolf-west-1',kind:'wolf',coins:3,lifetime:28}];
    const loaded=fromSnapshot(data);
    assert.equal(loaded.drops.length,1);
    assert.equal(loaded.drops[0].coins,3);
    assert.ok(loaded.player.x>=744 && distance(loaded.player,{x,y})<175);
    assert.equal(distance(loaded.player,loaded.drops[0]),0);
    assert.ok(!blocks(loaded.player));
  }
  const invalid=snapshot(g);
  Object.assign(invalid.player,{x:'200',y:'52'});
  assert.equal(fromSnapshot(invalid).player.x,g.player.x);
});


test('다리 난간 옆 경유점은 솔을 가리키며 직진 중 우회를 요청하지 않는다',()=>{
  const g=createGame('hunter');
  Object.assign(g.quests,{hunt:'done',provisionIndex:8,restore:'restored',forest:'intro'});
  for(const x of [265,287,292,312])for(let y=-1;y>=-90;y--){
    Object.assign(g.player,{level:5,x,y});
    const route=questNavigation(g,'forest');
    assert.match(route.hint,/솔/);
    assert.doesNotMatch(route.hint,/장애물/);
  }
});


test('샘터 물과 바위는 막고 마른 모래길은 발 반경까지 통과시킨다',()=>{
  for(let x=2030;x<=2100;x++){
    for(let y=628;y<=640;y++) assert.equal(blocks({x,y}),false);
  }
  for(const x of [2062,2080,2092,2114]){
    for(const y of [570,599,612,620]) assert.equal(blocks({x,y}),true);
  }
});

import {routePins} from '../../src/map-labels.js';

test('390 전체 지도에서 들꽃 고개 이름을 목적지 위로 옮긴다',()=>{
  const names=mapLabels(260,230,[{x:205,y:192,width:64,region:true}],
    [{x:211,y:204,radius:12},{x:168,y:203,radius:7}]);
  assert.equal(names.length,1);
  assert.equal(names[0].x,205);
  assert.ok(names[0].y<182);
});

test('390 전체 지도에서 경로 첫 점은 빼고 실제 목적지와 다른 의뢰만 남긴다',()=>{
  const bend={id:'apiary',path:[{x:15,y:34}],tracked:true,active:true,action:'travel'};
  const goal={id:'apiary',tracked:true,active:true,action:'search'};
  const quest={id:'horn',action:'interact'};
  assert.deepEqual(routePins([bend,goal,quest]),[goal,quest]);
  assert.deepEqual(routePins([bend,quest]),[bend,quest]);
  assert.deepEqual(routePins([bend,goal],()=>false),[bend,goal]);
  assert.deepEqual(routePins([{...bend,path:[]},goal]),[{...bend,path:[]},goal]);
});
