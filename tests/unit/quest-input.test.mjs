import test from 'node:test';
import assert from 'node:assert/strict';
import {createQuestInput,QUEST_READ_MS} from '../../src/quest-input.js';

test('385 보고 직후 화면을 그리는 중의 입력은 타이머 이후에도 다음 의뢰를 수락하지 않는다', t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  let time=1000;
  t.mock.method(performance,'now',()=>time);
  const frames=new Map();
  let id=0;
  globalThis.requestAnimationFrame=fn=>{frames.set(++id,fn);return id;};
  globalThis.cancelAnimationFrame=id=>frames.delete(id);
  t.after(()=>{delete globalThis.requestAnimationFrame;delete globalThis.cancelAnimationFrame});
  function paint(){
    const batch=[...frames.values()];
    frames.clear();
    batch.forEach(f=>f());
  }
  const changes=[];
  const gate=createQuestInput(lock=>changes.push(lock));
  gate.lock({afterPaint:true});
  paint();
  time+=900;
  const early=time;
  assert.equal(gate.ready(),false);
  paint();
  time+=QUEST_READ_MS;
  t.mock.timers.tick(QUEST_READ_MS);
  assert.equal(gate.ready(),true);
  assert.equal(gate.ready(early),false);
  assert.deepEqual(changes,[true,false]);
  gate.lock({afterPaint:true});
  paint();gate.clear();paint();
  assert.equal(gate.ready(),true);
  assert.equal(frames.size,0);
  gate.lock();
  time+=QUEST_READ_MS;
  assert.equal(gate.ready(),true);
});
