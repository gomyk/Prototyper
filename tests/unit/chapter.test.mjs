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
chapterRound(256,'물금과 손도장',/엄지/);
chapterRound(257,'반대로 감은 여덟째 매듭',/짧게 둘/);
chapterRound(258,'창을 닫은 뒤에만 보이는 실',/바늘귀/);
chapterRound(259,'긴 응답을 기다리는 수레',/긴 소리가 오지 않는다/);
chapterRound(260,'난파선과 물에 비친 배',/마른 갑판/);
chapterRound(261,'기와에 대한 서로 다른 기억',/기와/);
chapterRound(262,'달리지 않은 쇠구슬',/주머니에/);
chapterRound(263,'나이테 세 줄과 한 번의 칼자국',/칼끝/);
chapterRound(264,'첫 장의 명부에 강아지가 남는다',/새끼도 한 마리/);
