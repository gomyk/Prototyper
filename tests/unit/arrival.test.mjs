import test from 'node:test';
import assert from 'node:assert/strict';
import {arrivalCamera,arrivalLines} from '../../src/arrival.js';
import {createGame,snapshot,fromSnapshot} from '../../src/state.js';
import {PLACES} from '../../src/world.js';
import {performInteraction} from '../../src/quests.js';

test('243 진행 중에만 모아 대화가 복구된다',()=>{
  const g=createGame('knight');
  assert.equal(fromSnapshot(snapshot(g)).arrival,undefined);
  g.arrival=3;
  assert.equal(fromSnapshot(snapshot(g)).arrival,3);
  assert.ok(performInteraction(g,'caretaker','accept-hunt'));
  assert.equal(fromSnapshot(snapshot(g)).arrival,undefined);
  assert.equal(arrivalLines[0][0],'caretaker');
});
test('243 작은 가로·세로와 PC에서 두 사람 모두 대화창 위에 보인다',()=>{
  const g=createGame('hunter');
  for(const [w,h] of [[320,568],[568,320],[1280,800]]){
    const view=arrivalCamera({x:0,y:0,zoom:1},g.player,w,h,1);
    for(const actor of [g.player,PLACES.caretaker]){
      const x=(actor.x-view.x)*view.zoom;
      const y=(actor.y-view.y)*view.zoom;
      assert.ok(x>0&&x<w&&y>0&&y<h*.63);
    }
  }
});

test('245 첫 배달과 장작 수레 이야기만으로 순찰에 나선다',async()=>{
  const {prologue,voices}=await import('../../src/chronicle.js');
  const text=arrivalLines.map(([,line])=>line).join(' ');
  assert.match(text,/빵집에 장작/);
  assert.match(text,/짐승.*쫓아/);
  assert.doesNotMatch(text+prologue+voices.patrol,/실밥|매듭|짧은 실|열여섯|시체 조사|경험치/);
  assert.ok(arrivalLines.every(([who])=>['caretaker','player','child'].includes(who)));
  assert.doesNotMatch(text+prologue+voices.water+voices.patrolReport,/복원|신탁|색|흑백|버그|패치|초록/);
});
test('267 나루는 심부름 값을 걱정하고 여행자는 봉투를 빌린다',()=>{
  assert.equal(arrivalLines.length,10);
  assert.match(arrivalLines.filter(([id])=>id==='child').flat().join(' '),/빵 하나/);
  assert.match(arrivalLines.at(-1)[1],/봉투 좀 빌려줄래/);
});

import {arrivalScene} from '../../src/arrival.js';
test('350 오후에 모아를 만나고 여행자가 옮겨 둔 장작과 빈 수레를 떠올린다',()=>{
  assert.match(arrivalScene(0).caption,/오후/);
  assert.match(arrivalScene(1).caption,/조금 전/);
  assert.equal(arrivalScene(1).key,'cart');
  assert.match(arrivalLines[1][1],/장작.*돌 위에 올려/);
  assert.match(arrivalLines[2][1],/아침.*발을 접질.*돌아/);
  for(let i=2;i<arrivalLines.length;i++)assert.notEqual(arrivalScene(i).key,'cart');
});

import {arrivalLine} from '../../src/arrival.js';
import {CLASSES} from '../../src/world.js';
test('351 여섯 직업이 나루의 걱정에 각자 답하고 다음 쪽에서 심부름 값으로 이어진다',()=>{
  const heard=new Set();
  for(const [role,kit] of Object.entries(CLASSES)){
    const g=createGame(role);
    g.arrival=4;
    const saved=fromSnapshot(snapshot(g));
    const [who,line]=arrivalLine(saved.arrival,saved.player.classId);
    assert.equal(who,'player');
    assert.match(line,/발목/);
    assert.doesNotMatch(line,new RegExp(kit.skill+'|복원|흑백|버그'));
    heard.add(line);
    assert.match(arrivalLine(5,role)[1],role==='rogue'?/담벼락.*빵 하나/:/안 아파요.*빵 하나/);
    assert.match(arrivalLine(6,role)[1],/풀밭.*굴러간/);
  }
  assert.equal(heard.size,6);
  assert.deepEqual(arrivalLine(4,'missing'),arrivalLines[4]);
});

import {askNaru,openingLine,QUESTION_PAGE} from '../../src/arrival.js';
test('352 질문을 직접 했을 때만 나루가 좋아하는 빵을 기억한다',()=>{
  let g=createGame('priest');
  g.arrival=6;
  assert.equal(askNaru(g),false);
  g.arrival=QUESTION_PAGE;
  assert.match(openingLine(g)[1],/굴러갔는지/);
  assert.equal(askNaru(g),true);
  assert.equal(askNaru(g),false);
  g=fromSnapshot(snapshot(g));
  assert.match(openingLine(g)[1],/밤빵이요/);
  assert.doesNotMatch(openingLine(g)[1],/강아지|꼬리/);
  g.arrival=9;
  const restored=fromSnapshot(snapshot(g));
  assert.equal(restored.arrivalReply,undefined);
  assert.match(openingLine(restored)[1],/밤빵/);
  assert.equal(performInteraction(restored,'caretaker','accept-hunt'),true);
  assert.equal(performInteraction(restored,'caretaker','accept-hunt'),false);
  assert.equal(fromSnapshot(snapshot(restored)).quests.askedNaru,true);
  const other=createGame('knight');
  other.arrival=9;
  assert.match(openingLine(other)[1],/봉투 좀 빌려줄래/);
});

import {newOpeningCues} from '../../src/arrival.js';
test('355 프롤로그 소리는 대화 진행 때 한 번씩 나며 이전 쪽과 재접속은 조용하다',()=>{
  const advance=newOpeningCues(0);
  assert.deepEqual([0,1,0,1,2,3,4,5,4,5,6,7,8,9].map(advance).filter(Boolean),['cart-wood','map-cloth']);
  const resume=newOpeningCues(5);
  assert.deepEqual([5,4,3,2,1,2,3,4,5,6].map(resume).filter(Boolean),[]);
  const another=newOpeningCues(0);
  assert.equal(another(1),'cart-wood');
});

import {storyBookmark} from '../../src/arrival.js';
test('357 각 저장의 책갈피는 읽은 대화나 실제로 찾은 장작만 센다',()=>{
  assert.equal(storyBookmark({}),'');
  assert.equal(storyBookmark({arrival:7,arrivalReply:true}),'나루의 밤빵 · 8/10');
  const quests={hunt:'hunt',huntKills:16,huntLoot:8};
  assert.equal(storyBookmark({quests}),'주운 장작 · 8/16');
  quests.huntLoot=16;
  assert.equal(storyBookmark({quests}),'모아에게 순찰 보고');
});

test('358 나루의 배웅은 대화에서 한 약속을 기억하고 별도 의뢰는 기존 안내를 쓴다',()=>{
  for(const path of ['ask','normal','later']){
    const g=createGame('knight');
    if(path!=='later')g.arrival=arrivalLines.length-1;
    if(path==='ask')g.quests.askedNaru=true;
    assert.ok(performInteraction(g,'caretaker','accept-hunt'));
    assert.match(g.message.text,path==='ask'?/밤빵/:path==='normal'?/동문/:/장작을 주우세요/);
  }
});

import {describePlace} from '../../src/quests.js';
test('359 순찰 보고 뒤에만 나루가 무릎에 묻은 흙을 씻으려 한다',()=>{
  const g=createGame('rogue');
  const line=game=>describePlace(game,'caretaker','accept-well').text;
  g.quests.hunt='hunt';
  assert.match(line(g),/물 한 잔/);
  assert.doesNotMatch(line(g),/꼬리/);
  g.quests.hunt='done';
  const resumed=fromSnapshot(snapshot(g));
  assert.match(line(resumed),/무릎.*흙/);
  assert.match(line(resumed),/작업장/);
  assert.equal(resumed.quests.well,'available');
});

import {keptThread} from '../../src/stitches.js';
test('361 순찰이 끝나거나 장작을 아직 못 찾았다면 부활 창에 헛된 약속을 남기지 않는다',()=>{
  const q={hunt:'hunt',huntLoot:0,huntKills:16};
  assert.equal(keptThread(q),'');
  q.huntLoot=4;
  assert.match(keptThread(q),/4\/16/);
  q.huntLoot=16;
  assert.match(keptThread(q),/모아/);
  q.hunt='done';
  assert.equal(keptThread(q),'');
});
