import assert from 'node:assert/strict';
import test from 'node:test';
import {createGame,snapshot,fromSnapshot} from '../../src/state.js';
import {describePlace,performInteraction,trackedQuest,objectives} from '../../src/quests.js';
import {acceptLesson,recordLesson} from '../../src/lessons.js';
import {CLASSES,PLACES} from '../../src/world.js';

function offer(role='knight',level=3){
  const g=createGame(role);
  g.player.level=level;
  Object.assign(g.quests,{hunt:'done',provisionIndex:2,provisionStage:'offer'});
  return g;
}
const joint=g=>performInteraction(g,'caretaker','provision-escort');

test('339 끈과 첫 호위를 함께 수락해도 수련 보고 전에는 기술을 받지 않는다',()=>{
  for(const role of Object.keys(CLASSES)){
    const g=offer(role);
    assert.ok(joint(g));
    assert.equal(joint(g),false);
    assert.equal(g.quests.provisionStage,'active');
    assert.equal(trackedQuest(g),'provision');
    for(let i=0;i<3;i++)recordLesson(g,'kill',g.monsters[0]);
    const h=fromSnapshot(snapshot(g));
    assert.equal(h.quests.lesson.progress,3);
    assert.equal(h.quests.provisionLoot,0);
    assert.ok(!h.player.learned.includes('opener'));
    Object.assign(h.player,{x:PLACES.trainer.x,y:PLACES.trainer.y+31});
    assert.ok(performInteraction(h,'trainer','lesson-report'));
    assert.equal(h.player.learned.filter(id=>id==='opener').length,1);
    assert.equal(trackedQuest(h),'provision');
  }
});
test('339 일반 수락과 수련 전환, 수동 고정은 존중한다',()=>{
  const low=offer('knight',2);
  assert.equal(joint(low),false);
  assert.ok(performInteraction(low,'caretaker','provision-accept'));
  assert.equal(low.quests.lesson,null);
  const g=offer('rogue',6);
  acceptLesson(g,'breath');
  assert.equal(joint(g),false);
  assert.equal(g.quests.lesson.id,'breath');
  const h=offer();
  h.quests.pausedLessons.opener=2;
  h.pinnedQuest='well';
  assert.ok(describePlace(h,'caretaker').actions.find(a=>a.id==='provision-escort').detail.includes('적 1마리'));
  assert.ok(joint(h));
  assert.equal(h.quests.lesson.progress,2);
  assert.equal(h.pinnedQuest,'well');
});
