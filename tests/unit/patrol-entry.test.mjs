import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,snapshot,fromSnapshot,respawnCreatureStats} from '../../src/state.js';
import {CLASSES} from '../../src/world.js';

test('281 길가의 첫 두 개체만 1레벨이고 재생성과 로드는 원래 범위를 따른다',t=>{
  t.mock.method(Math,'random',()=>.999);
  const entry=['wolf-west','wolf-south'];
  for(const role of Object.keys(CLASSES)){
    const game=createGame(role);
    const pack=game.monsters.filter(m=>['wolf-west','wolf-south','wolf-north','wolf-east'].includes(m.id));
    assert.equal(pack.length,4);
    for(const wolf of pack){
      assert.equal(wolf.level,entry.includes(wolf.id)?1:3);
      assert.equal(wolf.hp,wolf.health);
      if(entry.includes(wolf.id)){
        assert.equal(wolf.hp,64);
        const fresh=respawnCreatureStats(wolf);
        assert.equal(fresh.level,3);
        Object.assign(wolf,fresh,{health:39});
      }
    }
    const saved=fromSnapshot(snapshot(game));
    for(const id of entry){
      const wolf=saved.monsters.find(m=>m.id===id);
      assert.deepEqual([wolf.level,wolf.hp,wolf.health],[3,100,39]);
    }
  }
});
