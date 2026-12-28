import { nameplateX } from '../../src/map-labels.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { overviewBounds, travelCamera } from '../../src/travel-camera.js';
import { isTargetable, isVisibleEnemy } from '../../src/combat.js';
import { createGame } from '../../src/state.js';

test('북쪽 경계에서 카메라와 미니맵의 연속성, 들판의 북쪽 여백', () => {
  for (const [width, height] of [[320,568],[1000,640],[1920,1080]]) {
    const at = y => travelCamera({ x:292,y },width,height,true);
    for (let y = -330; y < 310; y++) {
      const a = at(y), b = at(y+1);
      assert.ok(Math.abs(a.zoom - b.zoom) < .004);
      assert.ok(Math.abs(a.y - b.y) <= 2);
      const map = overviewBounds({x:292,y},true,true);
      assert.ok(y >= map.y && y < map.y + map.height);
      assert.ok(Math.abs(map.width - overviewBounds({x:292,y:y+1},true,true).width) < 4);
    }
    assert.equal(travelCamera({x:1535,y:271},width,height,true).y,travelCamera({x:1535,y:271},width,height,false).y);
    assert.ok(travelCamera({x:292,y:50},width,height,false).y <= 0);
    for (const x of [109,292,511,550]) {
      const pos={x,y:-602};
      const camera=travelCamera(pos,width,height,true);
      assert.ok((x-camera.x)*camera.zoom > width*.16);
      assert.ok((pos.y-camera.y)*camera.zoom > height*.35);
      const map = overviewBounds(pos,true,true);
      assert.ok(map.y <= pos.y);
    }
  }
});

test('숲 몬스터가 마을에서 보이지만 마을 안에서 자동 조준되지 않는다', () => {
  const game=createGame('hunter');
  game.player.level=5;
  game.quests.restore='restored';
  const hare=game.monsters.find(e=>e.kind==='moss');
  assert.ok(isVisibleEnemy(game,hare));
  assert.ok(!isTargetable(game,hare));
  game.player.y=-5;
  assert.ok(isTargetable(game,hare));
});

test('카메라 이동은 배율 적용 뒤 실제 화면 픽셀에 맞춘다', () => {
  for (const [w,h,rx,ry] of [[390,844,2,2],[1280,800,1,1],[854,480,1.25,1.251]]) {
    for (let i=0;i<80;i++) {
      const player={x:292+i*0.3,y:75-i*1.4};
      const {x,y,zoom}=travelCamera(player,w,h,true,rx,ry);
      for(const t of [x*zoom*rx,y*zoom*ry])assert.ok(Math.abs(t-Math.round(t))<1e-8);
      assert.ok(Math.abs((player.x-x)*zoom-w*(w < h ? .39 : .49))<=.5/rx+1e-8);
      assert.ok(Math.abs((player.y-y)*zoom-h*(w < h ? .49 : .54))<=.5/ry+1e-8);
    }
  }
});

test('이름표는 주변의 체력바와 추적창을 피하고 화면 밖의 이름은 생략한다', () => {
  const bar={left:670,right:750,top:190,bottom:212};
  assert.equal(nameplateX(640,200,110,20,[bar]),615);
  assert.equal(nameplateX(640,225,110,20,[bar]),640);
  const hud={left:230,right:Infinity,top:0,bottom:270};
  assert.equal(nameplateX(272,205,110,20,[hud]),null);
  assert.equal(nameplateX(180,205,110,20,[hud]),175);
});

test('233 시전자의 주문과 이름은 하나의 묶음으로 옆 적 이름표를 피한다',async()=>{
  const {placeMonsterLabel}=await import('../../src/map-labels.js');
  const obstacles=[{left:-Infinity,right:0,top:-Infinity,bottom:Infinity}];
  const caster=placeMonsterLabel(55,267,124,1,obstacles,{casting:true,priority:true});
  const target=placeMonsterLabel(132,267,115,1,obstacles,{priority:true});
  assert.ok(caster && target);
  assert.ok(caster.x>=62);
  const [a,b]=obstacles.slice(1);
  assert.ok(a.bottom<=b.top || b.bottom<=a.top || a.right<=b.left || b.right<=a.left);
});

import { hudBox, plateBelow } from '../../src/map-labels.js';
test('278 이름표는 카메라 여백과 배율을 반영해 메뉴 아래로 돌아 나온다',()=>{
  const camera={x:105,y:250,left:40,top:15,zoom:0.5};
  assert.equal(hudBox({width:0,height:48},camera),null);
  const box=hudBox({width:130,height:50,left:48,right:178,top:110,bottom:160},camera);
  assert.deepEqual(box,{left:115,right:387,top:434,bottom:546});
  assert.equal(plateBelow({x:404,y:565},520,[box]),true);
  assert.equal(plateBelow({x:450,y:565},520,[box]),false);
  assert.equal(plateBelow({x:280,y:660},610,[box]),false);
});

import {faceBounds,monsterBar} from '../../src/map-labels.js';
test('321 근접전의 적 체력바와 퀘스트 표식이 주인공 얼굴을 피한다',()=>{
  const face=faceBounds({x:815,y:362},63);
  for(const [x,y] of [[836,351],[819,370],[858,363]]){
    assert.deepEqual(monsterBar({x,y},y-42,[],face,true),{below:true,barY:y+18});
  }
  const m={x:858,y:363};
  assert.equal(monsterBar(m,321,[],face,false).below,false);
  const hud=[{left:800,right:900,top:371,bottom:401}];
  assert.equal(monsterBar(m,321,hud,face,true).below,false);
  assert.equal(monsterBar({x:945,y:362},320,[],face,true).below,false);
});

import {reserveMonsterBar} from '../../src/map-labels.js';
test('324 두 마리가 붙어도 바와 실밥 표식이 다른 줄에 놓인다',()=>{
  const face=faceBounds({x:815,y:362},63);
  for(const [dx,dy] of [[21,-11],[4,8],[43,1],[0,0]]){
    for(const hud of [[],[{left:600,right:870,top:180,bottom:292}]]){
      const bars=[];
      const a=reserveMonsterBar({x:815+dx,y:362+dy},320+dy,hud,face,true,bars);
      const b=reserveMonsterBar({x:805,y:365+dy},323+dy,hud,face,true,bars);
      assert.ok(a.below);
      assert.ok(Math.abs(b.barY-a.barY)>=24);
      assert.ok(bars[1].bottom<=face.top || bars[1].top>=face.bottom);
      assert.ok(hud.every(box=>bars[1].top>=box.bottom));
    }
  }
});

test('324 가로 기술 바가 아래쪽을 막아도 두 적의 표식은 얼굴 위 빈 줄을 찾는다',()=>{
  const face=faceBounds({x:815,y:362},63);
  const hud=[{left:500,right:1200,top:370,bottom:600}];
  const bars=[];
  for(const m of [{x:836,y:351},{x:805,y:354}]){
    reserveMonsterBar(m,m.y-42,hud,face,true,bars);
    assert.ok(bars.at(-1).bottom<=face.top);
  }
  assert.ok(bars[1].bottom<bars[0].top);
});

import {fitCast} from '../../src/map-labels.js';
test('325 상단이 막힌 시전은 옆으로 배치하고 제한된 공간에서는 주문만 유지한다',()=>{
  const view={left:0,top:0,right:568,bottom:320};
  const m={x:266,y:170};
  const occupied=[{left:0,right:568,top:0,bottom:85},{left:0,right:568,top:195,bottom:320}];
  const p=fitCast(m,90,150,114,1,occupied,view);
  assert.ok(p && !p.compact);
  const box=occupied.at(-1);
  assert.ok(box.left>=301||box.right<=231);
  assert.ok(box.top>=85 && box.bottom<=195);
  const tight=[{left:0,right:568,top:0,bottom:178},{left:0,right:568,top:209,bottom:320}];
  assert.ok(fitCast(m,90,150,114,1,tight,view).compact);
  assert.equal(fitCast({x:-50,y:100},20,150,114,1,[],view),null);
});
