import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,fromSnapshot,snapshot} from '../../src/state.js';
import {PLACES} from '../../src/world.js';
import {performInteraction} from '../../src/quests.js';
import {wellPulses} from '../../src/well-sound.js';

test('289 고정쇠가 빠졌을 때 두 번, 끼우면 한 번만 울린다',()=>{
  const g=createGame('knight');
  for(const [site,action,clicks] of [['caretaker','accept-well',0],['well','inspect-well',2],
    ['workshop','take-pin',0],['well','repair-well',1]]){
    Object.assign(g.player,PLACES[site]);
    assert.ok(performInteraction(g,site,action),action);
    assert.equal(wellPulses(g.message.crank).length,clicks);
    assert.equal(fromSnapshot(snapshot(g)).message.crank,undefined);
  }
  assert.equal(g.quests.well,'restored');
  assert.equal(performInteraction(g,'well','repair-well'),false);
});
