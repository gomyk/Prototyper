import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../../src/state.js';
import { questNavigation } from '../../src/quests.js';
import { stepExpansion } from '../../src/expansion.js';
import { blocks, move, distance, PLACES, INTERACTION_RANGE } from '../../src/world.js';

for (const stage of ['trace','seed','restored']) {
  test('경로 안내를 직접 따라 목적지 도착 · ' + stage, () => {
    let count=0;
    for (let x=98;x<2120;x+=127) for (let y=170;y<771;y+=89) {
      if (blocks({x,y})) continue;
      count++;
      const game=createGame('knight');
      Object.assign(game.quests,{hunt:'done',provisionIndex:8,restore:stage});
      Object.assign(game.player,{x,y,level:5});
      const p=game.player;
      let arrived=false;
      for (let step=0;step<1600;step++) {
        stepExpansion(game);
        if ((stage==='trace' && distance(p,PLACES.mill)<=INTERACTION_RANGE) || game.quests.forest==='intro' ||
          (stage==='seed' && distance(p,PLACES.well)<=INTERACTION_RANGE)) {
          arrived=true;
          break;
        }
        const target=questNavigation(game).point;
        const factor=5/Math.max(5,distance(p,target));
        move(p,(target.x-p.x)*factor,(target.y-p.y)*factor);
      }
      assert.ok(arrived, [x,y]+' 에서 출발해 '+[p.x,p.y]+' 에서 막힘');
    }
    assert.ok(count>=80);
  });
}

import { describePlace, performInteraction, trackedQuest } from '../../src/quests.js';
import { provisionQuests } from '../../src/provisions.js';

test('여덟 보급 보고와 다음 제안을 혼동하거나 취소 시 수락하지 않는다', () => {
  const replies=new Set();
  for (const [index,entry] of provisionQuests.entries()) {
    const game=createGame('knight');
    Object.assign(game.quests,{hunt:'done',provisionIndex:index,provisionStage:'report'});
    const {x,y}=PLACES[entry.report];
    Object.assign(game.player,{x,y});
    const conversation=describePlace(game,entry.report);
    assert.equal(conversation.actions[0].id,'provision-complete');
    assert.equal(conversation.text,entry.thanks);
    replies.add(conversation.text);
    assert.ok(performInteraction(game,entry.report,'provision-complete'));
    assert.equal(game.quests.provisionStage,'offer');
    assert.equal(performInteraction(game,entry.report,'provision-complete'),false);
    if (index<7) {
      const next=describePlace(game,entry.report,'provision-accept');
      assert.equal(next.text,provisionQuests[index+1].story);
      assert.equal(game.quests.provisionStage,'offer');
      assert.ok(performInteraction(game,entry.report,'provision-accept'));
      assert.equal(trackedQuest(game),'provision');
    } else {
      assert.equal(trackedQuest(game),'restore');
    }
  }
  assert.equal(replies.size,8);
});
