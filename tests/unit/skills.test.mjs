import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame, snapshot, fromSnapshot, gainXp, xpToLevel, maxMana, maxHealth} from '../../src/state.js';
import {CLASSES} from '../../src/world.js';
import {resourceName, resourceSubject} from '../../src/resource.js';
import {skillHint} from '../../src/feedback.js';

test('222 직업 자원 이름과 저장 호환',()=>{
  for(const id of Object.keys(CLASSES)){
    const g=createGame(id);
    g.player.mana=15;
    const p=fromSnapshot(snapshot(g)).player;
    const energy=['beast','hunter','rogue'].includes(id);
    assert.equal(p.mana,15);
    assert.equal(resourceSubject(p),energy?'기력이':'마나가');
    assert.equal(skillHint(0,p.mana,17,resourceName(p)),energy?'기력 부족':'마나 부족');
  }
});
