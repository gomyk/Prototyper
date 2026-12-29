import test from 'node:test';
import assert from 'node:assert/strict';
import {PLACES} from '../../src/world.js';
import {landmarkCrop} from '../../src/scene-art-layout.js';

test('387 조사 장소마다 다른 그림을 쓰고 인물은 초상을 유지한다',()=>{
  const used = new Set();
  for (const [id,place] of Object.entries(PLACES)) {
    const crop = landmarkCrop(id);
    if(place.kind === 'person'){
      assert.equal(crop,null);
      continue;
    }
    assert.ok(crop,id);
    const [x,y,w,h]=crop;
    assert.ok(x>=0 && x+w<=512 && y>=0 && y+h<=512);
    assert.ok(!used.has(crop.join()),id);
    used.add(crop.join());
  }
  assert.equal(used.size,16);
  assert.equal(landmarkCrop('unknown'),null);
});

import {questPlace} from '../../src/quests.js';
import {createGame} from '../../src/state.js';
test('393 퀘스트 단계에 맞는 목적지만 일지 그림에 사용한다',()=>{
  const g=createGame('knight');
  for(const [id,stage,target] of [
    ['apiary','water','hive'],['apiary','report','apiary'],
    ['well','inspect','well'],['well','workshop','workshop'],['well','available','caretaker'],
    ['hunt','hunt',null],['forest','scout',null],
  ]){
    g.quests[id]=stage;
    assert.equal(questPlace(g,id),target);
    if(target)assert.ok(PLACES[target].kind==='person'||landmarkCrop(target));
  }
});
