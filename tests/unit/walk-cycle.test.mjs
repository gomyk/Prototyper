import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceWalk,walkFrame} from '../../src/walk-cycle.js';
import {createGame,snapshot} from '../../src/state.js';

test('305 느리게 걸어도 같은 거리에서 같은 발을 내민다',()=>{
  for(const speed of [1,2,4,10]){
    const game=createGame('knight');
    const poses=[];
    for(let x=0;x<160;x+=speed){
      advanceWalk(game,speed,false);
      const index=walkFrame(game.walkPhase);
      if(index!==poses.at(-1))poses.push(index);
    }
    assert.deepEqual(poses.slice(0,8),[0,1,2,3,0,1,2,3]);
    assert.equal(snapshot(game).walkPhase,undefined);
    assert.equal(snapshot(game).player.walkPhase,undefined);
  }
});

test('305 벽에 막혀 서거나 회피하면 보행만 멈춘다',()=>{
  const g={};
  advanceWalk(g,31,false);
  assert.equal(walkFrame(g.walkPhase),1);
  advanceWalk(g,0,false);
  assert.equal(g.walking,false);
  assert.equal(g.walkPhase,0);
  advanceWalk(g,45,true);
  assert.equal(g.walkPhase,0);
  assert.equal(g.walking,true);
});

test('306 반 걸음 뒤 두 발이 교대하고 모션 감소에서는 수직 운동을 멈춘다',async()=>{
  const {bootMotion}=await import('../../src/walk-cycle.js');
  for(let i=0;i<40;i++){
    const p=i/80;
    const a=bootMotion(p,false),b=bootMotion(p+.5,false);
    assert.equal(a.reach+b.reach,0);
    assert.equal(a.lift+b.lift,0);
    assert.equal(a.rise,b.rise);
    const quiet=bootMotion(p,true);
    assert.equal(quiet.lift,0);
    assert.equal(quiet.rise,0);
    assert.ok(Math.abs(quiet.reach)<=1);
  }
});
