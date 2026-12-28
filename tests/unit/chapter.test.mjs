import test from 'node:test';
import assert from 'node:assert/strict';
import {conversationCamera} from '../../src/arrival.js';
import {PLACES,SPAWN} from '../../src/world.js';

test('246 대화 상대와 플레이어가 패널 바깥에 함께 보인다',()=>{
  const base={x:0,y:0,zoom:1};
  for(const [w,h] of [[320,568],[568,320],[1280,800]]){
    const place=PLACES.caretaker;
    assert.equal(conversationCamera(base,SPAWN,place,w,h,0),base);
    const {x,y,zoom}=conversationCamera(base,SPAWN,place,w,h,1);
    assert.ok(zoom>1);
    for(const actor of [place,SPAWN]){
      assert.ok((actor.x-x)*zoom>0 && (actor.x-x)*zoom<(h===320?w*.39:w));
      assert.ok((actor.y-y)*zoom>0 && (actor.y-y)*zoom<(h===320?h:h*.36));
    }
  }
});
import {dialogueLines} from '../../src/dialogue-reader.js';
test('247 화자와 지문은 기존 텍스트로 복원된다',()=>{
  assert.deepEqual(dialogueLines('나　안녕하세요.\n바람이 분다.'),[{speaker:'나',words:'안녕하세요.'},{speaker:'',words:'바람이 분다.'}]);
});

import {chapterCases} from '../chapter-cases.js';
function chapterRound(n,name,keyword){
  test(n+' '+name,()=>{
    const rows=chapterCases(n);
    assert.ok(rows.length);
    assert.match(rows.join(' '),keyword);
    for(const row of rows){
      const lines=dialogueLines(row);
      assert.ok(lines.length>=2 || n===265,row);
      assert.ok(lines.every(line=>line.words.length<108 && line.words.length>0),row);
      assert.doesNotMatch(row,/undefined|패치|버그|관리자|초기화/);
    }
  });
}
chapterRound(250,'빵집 길과 장부',/꼬리/);
chapterRound(251,'우물의 두 소리',/달칵, 달칵/);
chapterRound(252,'여섯 직업의 실습 강평',/보폭/);
chapterRound(253,'한과 칼의 소리',/검등/);
chapterRound(254,'기술 수련별 서로 다른 문답',/뒤꿈치/);
chapterRound(255,'앞발 두 개와 작은 한 쌍',/새끼/);
chapterRound(256,'사과 그림과 손도장',/엄지/);
chapterRound(257,'어깨끈과 구조 신호',/짧게 둘/);
chapterRound(258,'창을 닫은 뒤에만 보이는 실',/불을 꺼도 반짝/);
chapterRound(259,'긴 응답을 기다리는 수레',/긴 소리가 오지 않는다/);
chapterRound(260,'난파선과 물에 비친 배',/마른 갑판/);
chapterRound(261,'기와에 대한 서로 다른 기억',/기와/);
chapterRound(262,'달리지 않은 쇠구슬',/주머니에/);
chapterRound(263,'나이테 세 줄과 한 번의 칼자국',/칼끝/);
chapterRound(264,'첫 장의 명부에 강아지가 남는다',/새끼도 한 마리/);

chapterRound(265,'되찾은 작은 발자국',/첫 줄에 빵집/);
import {createGame} from '../../src/state.js';
import {villageMemories} from '../../src/memories.js';
test('265 장부·배·방울의 기록은 직접 조사하기 전 나타나지 않는다',()=>{
  const g=createGame('knight');
  const text=()=>villageMemories(g).map(m=>m.text).join(' ');
  assert.doesNotMatch(text(),/작은 발자국|뱃머리|쇠구슬/);
  Object.assign(g.quests,{hunt:'done',provisionIndex:8,restore:'trace',traceStep:1});
  assert.doesNotMatch(text(),/뱃머리|쇠구슬/);
  g.quests.traceStep=2;
  assert.match(text(),/뱃머리/);
  assert.doesNotMatch(text(),/쇠구슬/);
});
test('268 나루의 한 뼘 더 긴 골목은 순찰을 마쳐야 열린다',()=>{
  const g=createGame('hunter');
  const result=()=>villageMemories(g).find(m=>m.id==='child');
  assert.equal(result(),undefined);
  g.quests.hunt='done';
  assert.match(result().text,/꼬리/);
});
import {describePlace} from '../../src/quests.js';
test('269 나루가 짚은 이름은 보고 뒤에만 드러나며 어깨덮개 보상을 가리지 않는다',()=>{
  const g=createGame('hunter');
  g.player.level=10;
  Object.assign(g.quests,{hunt:'done',well:'restored',provisionIndex:8,restore:'restored',forest:'final',mantleClaimed:true});
  const story=()=>describePlace(g,'caretaker');
  assert.doesNotMatch(story().text,/제 이름/);
  assert.match(describePlace(g,'ranger').text,/개가 문 앞에서 자거든요/);
  g.quests.forest='done';
  assert.match(story().text,/제 이름/);
  g.quests.mantleClaimed=false;
  assert.equal(story().actions[0].id,'exp-mantle');
});
import {snapshot,fromSnapshot} from '../../src/state.js';
test('269 명부 귀환 회상은 실제 귀환 대화를 연 캐릭터에만 남는다',()=>{
  const g=createGame('knight');
  g.quests.homecomingRead=true;
  const load=()=>fromSnapshot(snapshot(g));
  assert.equal(load().quests.homecomingRead,undefined);
  g.quests.forest='done';
  assert.equal(load().quests.homecomingRead,true);
  assert.equal(villageMemories(load())[0].title,'여덟째 집 옆의 이름');
});
import {speakerLabel} from '../../src/dialogue-reader.js';
test('270 동명이인도 화자를 구분하고 이름 생략 시 원문을 유지한다',()=>{
  assert.equal(speakerLabel('나','나루'),'나 · 나루');
  assert.equal(speakerLabel('나루','모아'),'나루');
  assert.equal(speakerLabel('나',''),'나');
});

import {trioShift} from '../../src/arrival.js';
import {speakingFace} from '../../src/conversation-light.js';
test('330 아래에서 모아에게 다가가도 나루 양옆의 화자와 조명이 같이 이동한다',()=>{
  const point=PLACES.caretaker;
  for(const classId of ['knight','beast','rogue','hunter','herbalist','priest']){
    for(const direction of [-1,1]){
      const player={classId,x:point.x+direction,y:point.y+59};
      const shift=trioShift(player,point,1);
      const g={player,talkChild:true,talkPlace:'caretaker',talkZoom:1};
      for(const [speaker,p,sign] of [['player',player,1],['caretaker',point,-1]]){
        const face=speakingFace({...g,talkSpeaker:speaker},point,shift.x,()=>60,shift.y);
        assert.equal(face.x,p.x+shift.x*sign);
        assert.equal(face.y,p.y+shift.y*sign-60*.74);
      }
      assert.ok(Math.abs(player.x-point.x+2*shift.x)>=86);
      assert.equal(player.y-point.y+2*shift.y,16);
      assert.equal(player.y,point.y+59);
    }
  }
});

import {homecomingFor,isHomecoming,voices,trailNotes} from '../../src/chronicle.js';
test('365 두 가지 귀환 모두 마지막 세 쪽에서 이름을 찾는다',()=>{
  for(const askedNaru of [true,false]){
    const g=createGame('knight');
    Object.assign(g.quests,{askedNaru,hunt:'done',well:'restored',restore:'restored',
      provisionIndex:8,mantleClaimed:true,forest:'done',towerRead:true});
    const saved=fromSnapshot(snapshot(g));
    const text=homecomingFor(saved.quests);
    assert.ok(isHomecoming(text));
    assert.equal(text.includes('밤이 더 많은 쪽'),askedNaru);
    assert.match(text,/성벽에 딱 붙어서/);
    const lines=dialogueLines(text);
    assert.equal(lines.length,10);
    assert.match(lines.at(-1).words,/제 이름/);
    assert.ok(lines.slice(0,-1).every(l=>!l.words.includes('제 이름')));
    assert.equal(saved.quests.homecomingRead,undefined);
  }
  assert.ok(!isHomecoming(voices.ending));
  assert.doesNotMatch([voices.tower,voices.tree,voices.boots,trailNotes.trace].join(' '),/매듭|풍차 밧줄|여덟 갈래/);
});
