import test from 'node:test';
import assert from 'node:assert/strict';
import {provisionQuests} from '../../src/provisions.js';
test('395 보급 보고 여덟 건은 각각 한 단락이며 보상 장비를 받았다고 미리 쓰지 않는다',()=>{
  assert.equal(new Set(provisionQuests.map(q=>q.reportNote)).size,8);
  for(const q of provisionQuests){
    assert.ok(q.reportNote.length<80);
    assert.doesNotMatch(q.reportNote,/\n|보상|지급|획득/);
    assert.notEqual(q.reportNote,q.story);
  }
});
