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

import {ledgerEntry} from '../../src/ledger.js';
import {villageMemories} from '../../src/memories.js';
import {describePlace} from '../../src/quests.js';

test('291 장부의 작은 앞발은 모아에게 보고한 뒤에만 기록된다',()=>{
  const g=createGame('knight');
  Object.assign(g.quests,{hunt:'done',well:'restored',provisionStage:'active'});
  Object.assign(g.player,{x:404,y:391});
  const story=describePlace(g,'workshop').text;
  assert.equal(story,ledgerEntry);
  assert.doesNotMatch(story,/새끼/);
  assert.ok(performInteraction(g,'workshop','provision-inspect'));
  assert.equal(villageMemories(g).filter(m=>m.ledger).length,0);
  Object.assign(g.player,PLACES.caretaker);
  assert.match(describePlace(g,'caretaker').text,/새끼/);
  assert.ok(performInteraction(g,'caretaker','provision-complete'));
  assert.equal(villageMemories(fromSnapshot(snapshot(g))).filter(m=>m.ledger).length,1);
});
