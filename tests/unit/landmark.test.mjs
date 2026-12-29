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
