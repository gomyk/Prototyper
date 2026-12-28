import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,fromSnapshot,snapshot} from '../../src/state.js';
import {collectDrop} from '../../src/combat.js';

test('271 실밥은 조사 성공시에만 갱신하고 합산하지 않는다',()=>{
  const g=createGame('knight');
  Object.assign(g.quests,{hunt:'hunt',huntKills:16});
  for(let i=1;i<=16;i++){
    const d={kind:'wolf',coins:2,x:g.player.x,y:g.player.y,questHunt:true};
    g.drops.push(d);
    assert.ok(collectDrop(g,d));
    assert.equal(collectDrop(g,d),false);
    assert.equal(g.lootLog.at(-1).count,i);
    assert.equal(g.lootLog.at(-1).key,'stitch');
    if(i===1)assert.match(g.message.text,/두 개/);
    if(i===8)assert.match(g.message.text,/한 뼘/);
    if(i===16)assert.match(g.message.text,/장갑/);
  }
  assert.equal(fromSnapshot(snapshot(g)).quests.huntLoot,16);
  assert.equal(snapshot(g).lootLog,undefined);
});
