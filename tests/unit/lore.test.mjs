import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { CLASSES, CREATURES, PLACES } from '../../src/world.js';
import { SPRITES } from '../../src/scene-art-layout.js';
import { entries, roster, steps, regionNames } from '../../docs/lore/model.mjs';
import { ties, storyOnly } from '../../docs/lore/canon.mjs';
import { voices, groveNotes, trailNotes } from '../../src/chronicle.js';
import { provisionQuests } from '../../src/provisions.js';

test('등장 인물, 직업과 몬스터는 이미지 및 구현 식별자가 있는 시트를 가진다',()=>{
  const required=new Set([...Object.keys(CLASSES), ...Object.keys(PLACES).filter(k=>PLACES[k].kind==='person'),
    ...CREATURES.map(e=>e.kind), ...Object.keys(storyOnly)]);
  assert.deepEqual(new Set(Object.keys(roster)),required);
  for(const e of entries) {
    assert.ok(e.name && e.past && e.look && e.voice && e.purpose);
    assert.ok(existsSync('src/art/'+e.file+'.png'));
    assert.ok(existsSync('docs/lore/plates/'+e.id+'.png'));
    if (!storyOnly[e.id]) assert.deepEqual(e.source,SPRITES[e.id].source);
    for(const key of e.zones) assert.ok(regionNames[key]);
    assert.doesNotMatch(e.notes.join(' '),/undefined|NaN/);
  }
});
test('의뢰와 관계의 상대, 구역, 보상, 소스가 실제로 연결된다',()=>{
  for(const [a,b] of ties) assert.ok(roster[a]&&roster[b]&&a!==b);
  assert.equal(new Set(steps.map(s=>s.id)).size,steps.length);
  for(const step of steps) {
    assert.ok(step.cast.every(k=>roster[k])&&step.zones.every(k=>regionNames[k]));
    assert.ok(step.why && step.result && existsSync('src/'+step.source.split('/').at(-1)));
  }
  for(const [i,q] of provisionQuests.entries()) {
    const s=steps.find(step=>step.id==='provision.'+(i+1));
    assert.ok(s.cast.includes(q.giver)&&s.cast.includes(q.report));
    assert.equal(s.why,q.story);
    assert.equal(s.reply,q.thanks);
  }
});
test('주민 시점의 단서가 제작용 비밀을 먼저 폭로하지 않는다',()=>{
  for(const row of [voices,groveNotes,trailNotes,...provisionQuests]) {
    assert.doesNotMatch(JSON.stringify(row),/Agent|서버|개발자|파일|패치|초기화/);
  }
  assert.match(voices.patrol,/나루/);
  assert.match(voices.tree,/나이테/);
  assert.match(voices.ending,/이름을 먼저/);
});

import { createGame, snapshot, fromSnapshot } from '../../src/state.js';
import { villageMemories } from '../../src/memories.js';

test('마을 기록은 저장된 진행만 읽으며 재접속 뒤 동일하다',()=>{
  const game=createGame('beast');
  assert.deepEqual(villageMemories(game).map(m=>m.id),['beast']);
  Object.assign(game.quests,{hunt:'done',provisionIndex:8,restore:'trace'});
  assert.ok(!villageMemories(game).some(m=>m.id==='echo'));
  game.quests.restore='hunt';
  assert.ok(villageMemories(game).some(m=>m.id==='echo'));
  assert.ok(!villageMemories(game).some(m=>m.id==='ranger'));
  Object.assign(game.quests,{restore:'restored',forest:'done',well:'restored',secondSkill:true});
  game.player.level=10;
  const pages=villageMemories(game);
  assert.equal(pages[0].id,'forestboss');
  assert.ok(pages.every(m=>SPRITES[m.id]));
  assert.deepEqual(villageMemories(fromSnapshot(snapshot(game))),pages);
});


import { readFileSync } from 'node:fs';
test('인수인계용 색인의 그림, 인물 관계와 퀘스트가 최신 원본과 일치한다',()=>{
  const index=JSON.parse(readFileSync('docs/lore/index.json','utf8'));
  assert.deepEqual(index.quests,JSON.parse(JSON.stringify(steps)));
  assert.deepEqual(index.relations.map(t=>[t.a,t.b,t.relation,t.reason]),ties);
  assert.deepEqual(index.actors.map(a=>a.id),entries.map(e=>e.id));
  for (const actor of index.actors) {
    const {image,motion,links,...fields}=actor;
    const expected=roster[actor.id];
    assert.deepEqual(fields,JSON.parse(JSON.stringify({...expected,links:undefined})));
    assert.deepEqual(links.map(l=>[l.id,l.relation,l.reason]),expected.links);
    for(const file of [image,...motion]) assert.ok(existsSync('docs/lore/'+file));
  }
  for(const zone of index.regions) {
    assert.equal(zone.name,regionNames[zone.id]);
    assert.ok(zone.intro && zone.past && zone.play && existsSync('docs/lore/'+zone.image));
  }
});

test('보급 여덟 의뢰의 부탁과 보고에서 담당 주민과 주인공이 서로 대답한다',()=>{
  for(const [i,quest] of provisionQuests.entries()) {
    for(const [role,dialogue] of [[quest.giver,quest.story],[quest.report,quest.thanks]]) {
      const lines=dialogue.split('\n');
      assert.ok(lines.length>=3,quest.title);
      const speakers=lines.map(line=>line.split('　')[0]);
      const withNaru=i<2 || (i===7 && dialogue===quest.thanks);
      const expected=['나',PLACES[role].name.split(' ').at(-1)];
      if(withNaru)expected.push('나루');
      assert.deepEqual(new Set(speakers),new Set(expected));
      assert.ok(speakers.every((speaker,i)=>speaker!==speakers[i-1]));
    }
  }
});
