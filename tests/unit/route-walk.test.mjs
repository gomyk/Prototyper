import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../../src/state.js';
import { questNavigation } from '../../src/quests.js';
import { stepExpansion } from '../../src/expansion.js';
import { blocks, move, distance, PLACES, INTERACTION_RANGE } from '../../src/world.js';

// Include the actual trouble spots from desktop/touch checks as well as a grid.
const points = [
  [401,559],[292,559],[402,550],[110,595],[335,370],[292,40],[1011,465],
  [1460,550],[1460,542],[1608,551],[1558,318],[1558,298],[1780,603],
  [1917,541],[1934,527],[2030,607],[123,-488],[511,-551],[98,-120],
  [295,-114],[292,-35],[262,-72],[322,-69],[551,-626],[330,93],[342,800],
];
for (let x=71;x<2120;x+=99) for (let y=65;y<850;y+=92) points.push([x,y]);
for (let x=95;x<560;x+=68) for (let y=-639;y<-78;y+=70) points.push([x,y]);

function reach(x,y,stage,keys,open) {
  const game=createGame('hunter');
  const hero=game.player;
  Object.assign(hero,{x,y,level:6});
  Object.assign(game.quests,{
    hunt:'done',provisionIndex:8,restore:open?'restored':stage,well:open?'restored':'available',
    forest:['intro','inspect','report'].includes(stage)?stage:'enter',
    towerRead:true,secondSkill:['inspect','report'].includes(stage),training:'available',
  });
  const id=stage==='town'?'training':open?'forest':'restore';
  const target=({seed:PLACES.well,town:PLACES.trainer,inspect:PLACES.graytree})[stage]??PLACES.ranger;
  for (let n=0;n<2450;n++) {
    stepExpansion(game);
    if(stage==='trace'?distance(hero,PLACES.mill)<=INTERACTION_RANGE:distance(hero,target)<=INTERACTION_RANGE) return;
    const {point}=questNavigation(game,id);
    const dx=point.x-hero.x,dy=point.y-hero.y;
    if(keys) {
      const ax=Math.abs(dx),ay=Math.abs(dy);
      const ux=ax>ay*.42?Math.sign(dx):0;
      const uy=ay>ax*.42?Math.sign(dy):0;
      const stride=6/Math.max(1,Math.hypot(ux,uy));
      move(hero,ux*stride,uy*stride,undefined,open);
    } else {
      const stride=4/Math.max(4,distance(hero,point));
      move(hero,dx*stride,dy*stride,undefined,open);
    }
  }
  assert.fail(stage+' / '+[x,y]+' 출발, '+[hero.x,hero.y]+'에서 멈춤');
}
for (const keys of [true,false]) {
  test((keys?'방향키로':'스틱으로')+' 샘터, 다리, 숲과 마을을 왕복할 수 있다',()=>{
    let total=0;
    for (const stage of ['trace','seed','restored','intro','inspect','report','town']) {
      const open=!['seed','trace'].includes(stage);
      for (const [x,y] of points) {
        if (blocks({x,y},undefined,open)) continue;
        reach(x,y,stage,keys,open);
        total++;
      }
    }
    assert.ok(total>=1100);
  });
}
