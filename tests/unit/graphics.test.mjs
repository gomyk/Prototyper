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

import {speakingFace} from '../../src/conversation-light.js';
import {PLACES} from '../../src/world.js';
test('300 빛의 중심은 대화 속 실제 화자를 따르고 지문·전체 보기·종료에는 사라진다',()=>{
  const g={player:{x:446,y:550,classId:'knight'},arrival:0,arrivalZoom:1};
  const spot=()=>speakingFace(g,PLACES.caretaker,6,id=>SPRITES[id].height);
  assert.equal(spot().x,PLACES.caretaker.x-6);
  g.arrival=1;
  assert.equal(spot().x,452);
  g.arrival=3;
  assert.equal(spot().x,427);
  delete g.arrival;
  Object.assign(g,{talkPlace:'caretaker',talkChild:true,talkZoom:1,talkSpeaker:'child'});
  assert.equal(spot().x,(446+PLACES.caretaker.x)/2);
  g.talkSpeaker=null;
  assert.equal(spot(),null);
  g.talkSpeaker='player';
  g.talkZoom=0;
  assert.equal(spot(),null);
});

import {travelCamera,heroOffset,travelFocus} from '../../src/travel-camera.js';
test('304 다리 확대 중에도 발밑 중심과 피격 흔들림이 물리 픽셀에 맞는다',()=>{
  for(const [w,h,rx,ry] of [[390,844,2,2],[1280,720,1,1],[844,390,1.25,1.251]]){
    const focus=travelFocus(w,h);
    for(let i=0;i<420;i++){
      const player={x:292+.2*i,y:225-1.6*i};
      const {x,y,zoom}=travelCamera(player,w,h,true,rx,ry);
      const t={a:rx*zoom,d:ry*zoom,e:Math.round(-x*rx*zoom),f:Math.round(-y*ry*zoom)};
      const shift=i%2?{x:3,y:-2}:{x:0,y:0};
      const delta=heroOffset(player,t,focus,shift,rx,ry);
      assert.ok(Math.abs((player.x+delta.x)*t.a+t.e-Math.round((focus.x+shift.x)*rx))<1e-6);
      assert.ok(Math.abs((player.y+delta.y)*t.d+t.f-Math.round((focus.y+shift.y)*ry))<1e-6);
    }
  }
});

import {openingFrame} from '../../src/conversation-light.js';
test('310 확대가 끝난 도입에서만 그림을 유지하고 줄·화면·해상도·모션 설정은 구분한다',()=>{
  const g={arrival:0,arrivalZoom:1};
  const box={left:0,top:0,width:320,height:568};
  const surface={width:640,height:1136};
  const a=openingFrame(g,box,surface,false);
  assert.ok(a);
  assert.equal(openingFrame({...g,arrivalZoom:.99},box,surface,false),null);
  assert.equal(openingFrame({arrivalZoom:1},box,surface,false),null);
  assert.notEqual(openingFrame({...g,arrival:1},box,surface,false),a);
  assert.notEqual(openingFrame(g,{...box,width:568},surface,false),a);
  assert.notEqual(openingFrame(g,box,{...surface,width:960},false),a);
  assert.notEqual(openingFrame(g,box,surface,true),a);
});

import {threadCue} from '../../src/conversation-light.js';
import {arrivalLines} from '../../src/arrival.js';
test('311 나루가 꺼내는 빵 봉투는 도입에서만 보인다',()=>{
  const cues=arrivalLines.map((_,arrival)=>threadCue({arrival}));
  assert.equal(cues[3],null);
  assert.equal(cues[arrivalLines.findIndex(([,text])=>text.includes('빵 하나'))],'bag');
  assert.equal(cues[arrivalLines.findIndex(([,text])=>text.includes('굴러갔는지'))],'bag');
  assert.equal(threadCue({talkChild:true,talkPlace:'caretaker',tailThread:true}),null);
  assert.equal(threadCue({talkChild:true,talkPlace:'caretaker'}),null);
  assert.equal(threadCue({talkChild:true,talkPlace:'smith',tailThread:true}),null);
});

import {anchorActor} from '../../src/motion.js';
test('318 몸과 그림자는 최종 물리 픽셀에 고정하고 축과 반동을 보존한다',()=>{
  for(const a of [1,1.25,2,3.9,-2]){
    const t={a,b:0,c:0,d:1.7,e:-101,f:40};
    let matrix;
    const ctx={getTransform:()=>t,setTransform:(...args)=>{matrix=args;}};
    for(let i=-40;i<=40;i++){
      const x=i/8,y=i/7;
      anchorActor(ctx,x,y);
      assert.deepEqual(matrix.slice(0,4),[a,0,0,t.d]);
      assert.ok(Math.abs(matrix[4]-(x*a+t.e))<=.5);
      assert.ok(Math.abs(matrix[5]-(y*t.d+t.f))<=.5);
    }
  }
});

import {actorVisible} from '../../src/scene-art-layout.js';
test('319 가장자리의 돌진과 몸 상태, 그림자 여유를 남기고 먼 인물만 제외한다',()=>{
  const view={left:10,right:330,top:30,bottom:598};
  for(const [x,y] of [[-90,150],[430,150],[100,-18],[100,726]])assert.ok(actorVisible(view,{x,y}));
  for(const [x,y] of [[-91,150],[431,150],[100,-19],[100,727]])assert.ok(!actorVisible(view,{x,y}));
});

import {faceOverlap} from '../../src/boss-layer.js';
test('322 캐릭터 앞쪽에 겹칠 수 있는 보스만 얼굴을 비치게 한다',()=>{
  const p={x:320,y:240};
  for(const h of [74,92]){
    const front=faceOverlap(p,64,{x:310,y:257},h);
    assert.equal(front.x,p.x);
    assert.ok(front.y<210 && front.y>180);
    for(const [x,y] of [[310,200],[320,240],[320,336],[200,241],[455,251]]){
      assert.equal(faceOverlap(p,64,{x,y},h),null);
    }
  }
});

import {villagerOpacity} from '../../src/conversation-light.js';
test('331 나루 클로즈업에서만 주변 인물이 물러난다',()=>{
  const g={talkChild:true,talkPlace:'caretaker'};
  for(const zoom of [0,.5,1]){
    assert.equal(villagerOpacity({...g,talkZoom:zoom},'trainer'),1-zoom);
    assert.equal(villagerOpacity({arrivalZoom:zoom},'trainer'),1-zoom);
    assert.equal(villagerOpacity({...g,talkZoom:zoom},'caretaker'),1);
  }
  assert.equal(villagerOpacity({...g,talkPlace:'trainer',talkZoom:1},'trainer'),1);
  assert.equal(villagerOpacity({...g,talkChild:false,talkZoom:1},'trainer'),1);
});

import {childPose} from '../../src/conversation-light.js';
test('332 나루의 발 위치는 도입과 순찰 대화의 중간을 지나간다',()=>{
  const player={x:458,y:566};
  const g={player,talkChild:true,talkPlace:'caretaker'};
  assert.equal(childPose(g,PLACES.caretaker),null);
  for(const t of [0,.2,.6,1]){
    const p=childPose({...g,arrivalZoom:1-t,talkZoom:t},PLACES.caretaker);
    assert.equal(p.x,427+3*t);
    assert.equal(p.y,565+2*t);
    assert.equal(p.alpha,1);
  }
});

import {castTime} from '../../src/enemy-spells.js';
test('333 남은 시전 시간은 부동소수점 잔차를 빼고 올리되 발동 전에는 0이 아니다',()=>{
  assert.equal(castTime(1.8000000000000003),'1.8초');
  assert.equal(castTime(1.8001),'1.9초');
  assert.equal(castTime(.00000000001),'0.1초');
  assert.equal(castTime(0),'0.0초');
});

test('380 나루가 돌아서도 손에 든 소품은 해당 대사에서만 보인다',()=>{
  const place=PLACES.caretaker;
  for(const side of [-1,1]){
    const player={x:place.x+side*38,y:place.y};
    const report={player,talkChild:true,talkPlace:'caretaker',talkZoom:1,tailThread:true};
    const pose=childPose(report,place);
    assert.equal(pose.facing.x,side);
    assert.equal(pose.paper,null);
    assert.equal(childPose({...report,tailThread:false},place).paper,null);
    assert.equal(childPose({player,arrival:4},place).paper,null);
    assert.equal(childPose({player,arrival:5},place).paper,'bag');
  }
});

test('420 낮은 가로에서만 기술 칸 위에 전투 공간을 확보한다',()=>{
  for(const [width,height] of [[568,320],[844,390],[320,568],[1280,800]]){
    const focus=travelFocus(width,height);
    const player={x:840,y:365};
    const camera=travelCamera(player,width,height,false);
    assert.ok(Math.abs((player.y-camera.y)*camera.zoom-focus.y)<=.51);
    if(height<460)assert.ok(focus.y<=height*.54-12);
    else assert.equal(focus.y,height*(width < height ? .49 : .54));
  }
});
