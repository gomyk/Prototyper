import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,snapshot,fromSnapshot} from '../../src/state.js';
import {meadowRoads,meadowObjects} from '../../src/meadow.js';
import {meadowOpacity} from '../../src/meadow-art.js';
import {blocks,PLACES,distance,CREATURES} from '../../src/world.js';
import {objectives,performInteraction,questNavigation,questPlace,trackedQuest,nearbyPlace} from '../../src/quests.js';
import {FIELD_NOTES} from '../../src/field-notes.js';

test('들꽃 고개의 진입로 두 곳과 모든 갈림길에 반경 24 통행 공간이 있다',()=>{
  for(const road of meadowRoads)for(let i=1;i<road.length;i++){
    const a=road[i-1],b=road[i];
    const n=Math.ceil(distance(a,b)/3);
    for(let j=0;j<=n;j++){
      const p={x:a.x+(b.x-a.x)*j/n,y:a.y+(b.y-a.y)*j/n};
      assert.equal(blocks(p,24),false,JSON.stringify(p));
    }
  }
  for(const site of ['apiary','hive'])assert.equal(blocks(PLACES[site]),false);
});

test('도로 안쪽 꽃나무는 줄기만 막고, 뒤에 있는 플레이어만 비쳐 보인다',()=>{
  const tree=meadowObjects.find(o=>o.x===3460&&o.y===2990);
  assert.ok(blocks(tree));
  for(const [dx,dy,alpha] of [[0,-40,.38],[0,40,1],[145,-40,1]]){
    const p={x:tree.x+dx,y:tree.y+dy};
    assert.equal(blocks(p),false);
    assert.equal(meadowOpacity(tree,p),alpha);
  }
});

test('들꽃 고개의 네 무리는 각각 세 마리이며 도감 좌표는 실제 무리의 중심이다',()=>{
  const zone=FIELD_NOTES.find(z=>z.key==='meadow');
  assert.equal(zone.packs.length,4);
  const all=CREATURES.filter(m=>m.pack?.startsWith('meadow-'));
  assert.equal(all.length,12);
  for(const m of all){
    assert.equal(blocks(m),false);
    for(const n of all)if(n!==m)assert.ok(distance(m,n)>189);
    const p=zone.packs.find(p=>Math.abs(p.left*zone.w/100+2440-m.habitat.x)<1 &&
      Math.abs(p.top*zone.h/100+2360-m.habitat.y)<1);
    assert.equal(p.size,3);
  }
});

test('가판대 의뢰는 현장에서 발견하고, 왕복·재접속 후 한 번만 정산한다',()=>{
  let game=createGame('knight');
  const visible=()=>objectives(game).some(o=>o.id==='apiary');
  const arrive=id=>{
    const {x,y}=PLACES[id];
    Object.assign(game.player,{x,y});
    assert.equal(nearbyPlace(game),id);
  };
  const use=(site,action)=>performInteraction(game,site,'apiary-'+action);
  const reload=()=>game=fromSnapshot(snapshot(game));
  assert.equal(visible(),false);
  assert.equal(use('apiary','accept'),false);
  arrive('apiary');
  assert.ok(visible());
  assert.equal(use('apiary','finish'),false);
  assert.ok(use('apiary','accept'));
  assert.equal(use('hive','water'),false);
  for(const [site,action] of [['hive','water'],['apiary','finish']]){
    reload();
    assert.equal(trackedQuest(game),'apiary');
    assert.equal(questPlace(game,'apiary'),site);
    const route=questNavigation(game);
    assert.ok(route.path.length>10);
    for(const p of route.path)assert.equal(blocks(p),false);
    arrive(site);
    const {coins,xp}=game.player;
    assert.ok(use(site,action));
    assert.equal(game.player.coins,coins+(action==='finish'?12:0));
    assert.equal(game.player.xp,xp+(action==='finish'?20:0));
  }
  reload();
  assert.equal(visible(),false);
  assert.equal(use('apiary','finish'),false);
  assert.equal(game.quests.apiary,'done');
});

test('이전 네 마리 저장의 남은 개체와 잘못된 필드 단계는 복구를 방해하지 않는다',()=>{
  const saved=snapshot(createGame('hunter'));
  saved.monsters.push({...saved.monsters[0],id:'south-0-3'});
  saved.monsters=saved.monsters.filter(m=>!m.id.startsWith('meadow-'));
  saved.pinnedQuest='apiary';
  for(const value of [undefined,'__proto__',{}]){
    saved.quests.apiary=value;
    const game=fromSnapshot(saved);
    assert.equal(game.quests.apiary,'offer');
    assert.notEqual(game.pinnedQuest,'apiary');
    assert.equal(game.monsters.filter(m=>m.id.startsWith('meadow-')).length,12);
    assert.ok(!game.monsters.some(m=>m.id==='south-0-3'));
  }
});

import {hornTrail} from '../../src/meadow.js';
import {roadDistance} from '../../src/habitats.js';
import {valleyRoute} from '../../src/valley-route.js';

test('383 바람뿔과 벌통 왕복은 남쪽 샛길을 통과한다',()=>{
  const game=createGame('hunter');
  for(const [from,to] of [['hornEast','hive'],['hive','hornEast']]){
    Object.assign(game.player,{x:PLACES[from].x,y:PLACES[from].y});
    const route=valleyRoute(game,PLACES[to]);
    const crossing=route.path.filter(p=>p.x>2185&&p.x<2440);
    assert.ok(crossing.length>=4);
    for(const p of crossing){
      assert.ok(Math.abs(p.y-3640)<40);
      assert.ok(roadDistance(p)<24);
      assert.equal(blocks(p,24),false);
    }
  }
  for(const point of hornTrail)assert.ok(roadDistance(point)<1);
  for(const zone of ['meadow','south']){
    const notes=FIELD_NOTES.find(z=>z.key===zone);
    assert.ok(notes.roads.some(r=>r.length===hornTrail.length && r.some(([x])=>x<100) && r.some(([x])=>x>0)));
  }
});

test('383 샛길 양방향 저장 복구와 기존 길목의 무리 간격',()=>{
  for(const id of ['knight','hunter','priest','beast','rogue','herbalist']){
    const g=createGame(id);
    Object.assign(g.quests,{hunt:'done',well:'restored',restore:'restored',forest:'done',apiary:'water'});
    g.pinnedQuest='apiary';
    for(const x of [2120,2270,2380,2570]){
      Object.assign(g.player,{x,y:3640});
      const loaded=fromSnapshot(snapshot(g));
      assert.deepEqual([loaded.player.x,loaded.player.y,loaded.quests.apiary,loaded.pinnedQuest],[x,3640,'water','apiary']);
    }
  }
  for(const m of CREATURES.filter(m=>m.pack?.startsWith('meadow-')||m.pack?.startsWith('south-'))){
    assert.ok(roadDistance(m)>=126,m.id);
  }
});

import {waterState,hitsDish} from '../../src/hive-scene.js';
import {conversationCamera} from '../../src/arrival.js';
import {apiaryDialogue} from '../../src/apiary.js';

test('384 물그릇은 직접 엎어진 것을 바로잡은 뒤에만 차고 재접속하면 벌이 앉아 있다',()=>{
  const g=createGame('priest');
  Object.assign(g.player,{x:3980,y:3826});
  assert.equal(waterState(g,false).filled,false);
  g.quests.apiary='water';
  assert.equal(apiaryDialogue(g,'hive').actions[0].label,'돌을 놓고 물 붓기');
  assert.equal(performInteraction(g,'hive','apiary-water'),true);
  assert.deepEqual(waterState(g,false),{filled:true,landing:0});
  assert.equal(waterState(g,true).landing,1);
  g.time+=.675;
  assert.equal(waterState(g,false).landing,.5);
  const loaded=fromSnapshot(snapshot(g));
  assert.deepEqual(waterState(loaded,false),{filled:true,landing:1});
  assert.equal(performInteraction(loaded,'hive','apiary-water'),false);
  loaded.quests.apiary='done';
  assert.equal(waterState(loaded,false).filled,true);
});

test('384 물그릇과 물병은 양옆에서 가로 대화를 열어도 보이고 터치가 닿는다',()=>{
  const pt=PLACES.hive;
  assert.equal(hitsDish({x:3927,y:3781},pt),true);
  assert.equal(hitsDish({x:3956,y:3776},pt),true);
  assert.equal(hitsDish({x:3881,y:3781},pt),false);
  for(const [width,height] of [[320,568],[568,320],[844,390],[1280,800]]){
    for(const dx of [-70,0,70]){
      const player={x:pt.x+dx,y:pt.y+10};
      const camera=conversationCamera({x:0,y:0,zoom:1},player,pt,width,height,1);
      const screen=x=>(x-camera.x)*camera.zoom;
      assert.ok(screen(pt.x-73)>2);
      assert.ok(screen(pt.x+49)<(height<=510?width*.39:width)-2);
    }
  }
});

test('388 작은 화면에서 목표에 이미 적힌 지명만 생략하고 큰 지도 길 안내는 남긴다',()=>{
  const g=createGame('knight');
  Object.assign(g.player,{x:2375,y:3640,level:10});
  Object.assign(g.quests,{hunt:'done',provisionIndex:8,well:'restored',restore:'restored',forest:'done',apiary:'water'});
  g.pinnedQuest='apiary';
  const entry=objectives(g).find(o=>o.id==='apiary');
  const route=questNavigation(g);
  assert.ok(entry.text.includes('꽃밭 벌통'));
  assert.equal(entry.touchHint,'남은 거리 약 '+route.meters+'m');
  assert.match(route.hint,/꽃밭 벌통까지/);
});

test('389 지붕 양쪽과 발이 회전한 대화 패널 밖에 남고 닫으면 원래 카메라로 돌아간다',()=>{
  const base={x:0,y:0,zoom:1};
  for (const pt of [PLACES.hive,PLACES.apiary,PLACES.well]) {
    const f=pt.focus;
    for (const [w,h,left,top] of [[320,568,14,208],[568,320,225,25],[844,390,330,25],[1280,800,335,440]]) {
      for (const dx of [-70,0,70]) {
        const player={x:pt.x+dx,y:pt.y+(dx?20:72)};
        const panel={top,left};
        assert.equal(conversationCamera(base,player,pt,w,h,0,false,panel),base);
        const {zoom,x,y}=conversationCamera(base,player,pt,w,h,1,false,panel);
        for (const [wx,wy] of [[pt.x-f.left,pt.y-f.top],[pt.x+f.right,pt.y+f.bottom],[player.x,player.y+6]]) {
          assert.ok((wx-x)*zoom>8 && (wx-x)*zoom<(h<=510?left:w)-8);
          assert.ok((wy-y)*zoom>8 && (wy-y)*zoom<(h<=510?h:top)-8);
        }
      }
    }
  }
});
