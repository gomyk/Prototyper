import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../../src/state.js';
import { CREATURES, blocks } from '../../src/world.js';
import { ROADS,roadDistance } from '../../src/habitats.js';
import { inSpell,INCANTATIONS } from '../../src/enemy-spells.js';
import { updateCombat, performSkill } from '../../src/combat.js';

test('같은 종류끼리 네 마리씩 모이며 새 서식지는 길에서 126 이상 벗어난다',()=>{
  const packs=new Map();
  for(const m of CREATURES){
    if(m.kind==='training')continue;
    assert.ok(!blocks(m),m.id);
    assert.ok(roadDistance(m)>45,m.id);
    if(!m.pack)continue;
    assert.ok(roadDistance(m)>=126,m.id);
    const group=packs.get(m.pack)??[];
    group.push(m.kind);packs.set(m.pack,group);
  }
  assert.ok(packs.size>=30);
  for(const list of packs.values()){
    assert.equal(list.length,4);assert.equal(new Set(list).size,1);
  }
});

test('도로 위에서는 새 교전이 시작되지 않고 선제공격 후에는 추격한다',()=>{
  const g=createGame('knight');
  Object.assign(g.quests,{restore:'restored',hunt:'done',provisionIndex:8});
  g.player.level=6;
  for(const road of ROADS){
    for(let i=1;i<road.length;i++){
      const a=road[i-1],b=road[i];
      const steps=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/9);
      for(let n=1;n<=steps;n++){
        const point={x:a.x+(b.x-a.x)*n/steps,y:a.y+(b.y-a.y)*n/steps};
        assert.ok(!blocks(point),JSON.stringify(point));
        Object.assign(g.player,point);updateCombat(g,.05);
        const aggro=g.monsters.find(m=>m.target==='player');
        assert.ok(!aggro,aggro?.id+' near '+JSON.stringify(point));
      }
    }
  }
  Object.assign(g.player,{x:834,y:465});
  const m=g.monsters[0];
  Object.assign(m,{x:834,y:423,threat:{player:10}});
  updateCombat(g,.04);
  assert.equal(m.target,'player');
});

function duel(key, classId='knight'){
  const g=createGame(classId);
  g.combatRandom=()=>.99;
  Object.assign(g.quests,{restore:'restored',training:'learned',hunt:'done',provisionIndex:8});
  const m=g.monsters.find(m=>m.spell===key&&m.pack);
  g.monsters=[m];
  Object.assign(g.player,{level:8,x:m.x,y:m.y+42});
  m.threat.player=10;
  if(key==='bloom')m.health=12;
  updateCombat(g,.02);
  assert.equal(m.casting.key,key);
  return {g,m};
}
function tick(g,t){for(let i=0;i<t*50;i++)updateCombat(g,.02)}
test('서리 낙인은 처음 시전한 바닥만 맞고 지진 안팎에 안전지대가 있다',()=>{
  for(const evade of [false,true]){
    const {g}=duel('frost');
    const hp=g.player.health;
    if(evade)g.player.x+=80;
    tick(g,2);
    assert.equal(g.player.health<hp,!evade);
  }
  for(const [x,expected] of [[34,false],[48,true],[130,true],[160,false]])
    assert.equal(inSpell({...INCANTATIONS.crack,x:0,y:0},{x,y:0}),expected);
});
test('꽃가루는 자기 무리만 치유하고 네 가지 공격 기술은 시전을 차단한다',()=>{
  const {g,m}=duel('bloom');
  const outsider={...m,id:'outsider',pack:'other',casting:null,health:3,threat:{},target:null,spell:null};
  g.monsters.push(outsider);tick(g,2.1);
  assert.ok(m.health>12);assert.equal(outsider.health,3);
  for(const classId of ['knight','hunter','rogue','beast']){
    const {g,m}=duel('crack',classId);
    m.hp=m.health=200;
    assert.ok(performSkill(g,m));
    assert.equal(m.casting,null);
    assert.ok(m.spellWait>0);
  }
});


import {FIELD_NOTES} from '../../src/field-notes.js';
test('서식지 도감은 실제 무리의 모든 시전자와 30개 위치를 가리킨다',()=>{
  const packs=FIELD_NOTES.flatMap(l=>l.packs);
  assert.equal(packs.length,30);
  assert.equal(packs.filter(p=>p.spell).length,20);
  for(const land of FIELD_NOTES){
    assert.ok(land.roads.length>0);
    for(const p of land.packs){
      assert.ok(p.left>0 && p.top>0 && p.left<100 && p.top<100);
      assert.equal(p.size,4);
      if(p.spell)assert.equal(p.spell.cast,INCANTATIONS[p.spell.key].cast);
    }
  }
});
