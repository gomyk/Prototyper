import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame, gainXp, maxHealth, maxMana, attackPower, snapshot, fromSnapshot, xpToLevel} from '../../src/state.js';
import {CLASSES} from '../../src/world.js';
import {attributes,growthOf} from '../../src/stats.js';

test('여섯 직업 자동 성장, 두 레벨 동시 획득 및 저장 복구',()=>{
  for(const id of Object.keys(CLASSES)){
    const g=createGame(id), p=g.player;
    const start=attributes(p),growth=growthOf(p);
    const initial=[maxHealth(p),maxMana(p),attackPower(p)];
    gainXp(g,xpToLevel(1)+xpToLevel(2));
    assert.equal(p.level,3);
    for(const k in start)assert.ok(attributes(p)[k]>start[k]);
    assert.equal(maxHealth(p)-initial[0],growth.health*2);
    assert.equal(maxMana(p)-initial[1],growth.mana*2);
    assert.equal(attackPower(p)-initial[2],growth.power*2);
    const restored=fromSnapshot(snapshot(g)).player;
    assert.deepEqual(attributes(restored),attributes(p));
    assert.equal(maxHealth(restored),maxHealth(p));
  }
});
