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
