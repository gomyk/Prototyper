import test from 'node:test';
import assert from 'node:assert/strict';
import { overviewBounds, travelCamera } from '../../src/travel-camera.js';
import { isTargetable, isVisibleEnemy } from '../../src/combat.js';
import { createGame } from '../../src/state.js';

test('북쪽 경계에서 카메라와 미니맵의 연속성, 들판의 북쪽 여백', () => {
  for (const [width, height] of [[320,568],[1000,640],[1920,1080]]) {
    const at = y => travelCamera({ x:292,y },width,height,true);
    for (let y = -330; y < 310; y++) {
      const a = at(y), b = at(y+1);
      assert.ok(Math.abs(a.zoom - b.zoom) < .004);
      assert.ok(Math.abs(a.y - b.y) <= 2);
      const map = overviewBounds({x:292,y},true,true);
      assert.ok(y >= map.y && y < map.y + map.height);
      assert.ok(Math.abs(map.width - overviewBounds({x:292,y:y+1},true,true).width) < 4);
    }
    assert.equal(travelCamera({x:1535,y:271},width,height,true).y,travelCamera({x:1535,y:271},width,height,false).y);
    assert.ok(travelCamera({x:292,y:50},width,height,false).y <= 0);
    for (const x of [109,292,511,550]) {
      const pos={x,y:-602};
      const camera=travelCamera(pos,width,height,true);
      assert.ok((x-camera.x)*camera.zoom > width*.16);
      assert.ok((pos.y-camera.y)*camera.zoom > height*.35);
      const map = overviewBounds(pos,true,true);
      assert.ok(map.y <= pos.y);
    }
  }
});

test('숲 몬스터가 마을에서 보이지만 마을 안에서 자동 조준되지 않는다', () => {
  const game=createGame('hunter');
  game.player.level=5;
  game.quests.restore='restored';
  const hare=game.monsters.find(e=>e.kind==='moss');
  assert.ok(isVisibleEnemy(game,hare));
  assert.ok(!isTargetable(game,hare));
  game.player.y=-5;
  assert.ok(isTargetable(game,hare));
});
