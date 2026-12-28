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
