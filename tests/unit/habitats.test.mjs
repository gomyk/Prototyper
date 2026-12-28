import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../../src/state.js';
import { CREATURES, blocks } from '../../src/world.js';
import { ROADS,roadDistance } from '../../src/habitats.js';
import { inSpell,INCANTATIONS } from '../../src/enemy-spells.js';
import { updateCombat, performSkill } from '../../src/combat.js';

test('같은 종류끼리 세 마리씩 모이며 새 서식지는 길에서 126 이상 벗어난다',()=>{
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
    assert.equal(list.length,3);assert.equal(new Set(list).size,1);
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
    assert.equal(g.effects.filter(e=>e.outcome==='interrupt').length,1);
    assert.equal(m.casting,null);
    assert.ok(m.spellWait>0);
  }
});


import {FIELD_NOTES} from '../../src/field-notes.js';
test('서식지 도감은 실제 무리의 모든 시전자와 34개 위치를 가리킨다',()=>{
  const packs=FIELD_NOTES.flatMap(l=>l.packs);
  assert.equal(packs.length,34);
  assert.equal(packs.filter(p=>p.spell).length,22);
  for(const land of FIELD_NOTES){
    assert.ok(land.roads.length>0);
    for(const p of land.packs){
      assert.ok(p.left>0 && p.top>0 && p.left<100 && p.top<100);
      assert.equal(p.size,3);
      if(p.spell)assert.equal(p.spell.cast,INCANTATIONS[p.spell.key].cast);
    }
  }
});

import {huntingGround} from '../../src/habitats.js';
import {questNavigation} from '../../src/quests.js';
import {lessonPoint,acceptLesson} from '../../src/lessons.js';
import {provisionPoint,provisionQuests} from '../../src/provisions.js';
import {expansionObjective} from '../../src/expansion.js';
import {fromSnapshot,snapshot} from '../../src/state.js';

test('227 일반 몬스터는 통행 가능한 같은 종 군집의 중앙에서 113 이내에 생성',()=>{
  const ordinary=CREATURES.filter(m=>['wolf','boar','briar','moss'].includes(m.kind)&&m.seal===undefined);
  assert.equal(new Set(ordinary.map(m=>m.habitat)).size,42);
  for(const m of ordinary){
    const center=m.habitat;
    assert.ok(center && !blocks(center),m.id);
    const group=ordinary.filter(n=>n.habitat===center);
    assert.equal(group.length,m.pack?3:2);
    assert.ok(group.every(n=>n.kind===center.kind));
    for(const k of ['x','y'])assert.equal(center[k],Math.round(group.reduce((s,n)=>s+n[k],0)/group.length));
    assert.ok(Math.hypot(center.x-m.x,center.y-m.y)<113);
  }
});

test('227 순찰, 보급, 수련과 숲의 안내는 개체 대신 무리 중앙을 유지',()=>{
  const g=createGame('knight');
  Object.assign(g.player,{x:844,y:369,level:5});
  Object.assign(g.quests,{hunt:'hunt',provisionIndex:provisionQuests.findIndex(q=>q.loot==='boar'),provisionStage:'active'});
  assert.ok(acceptLesson(g,'opener'));
  const wolf=g.monsters[0].habitat;
  const boar=g.monsters.find(m=>m.id==='boar-path').habitat;
  assert.equal(questNavigation(g,'hunt').point,wolf);
  assert.equal(lessonPoint(g),wolf);
  for(const m of g.monsters.filter(m=>m.habitat===wolf))Object.assign(m,{health:0,x:1500,y:1500});
  const waiting=questNavigation(g,'hunt').point;
  assert.deepEqual(waiting,{...wolf,waiting:true});
  assert.equal(huntingGround(g,m=>m.kind==='wolf').x,wolf.x);
  const loaded=fromSnapshot(snapshot(g));
  assert.equal(loaded.monsters[0].x,loaded.monsters[0].home.x);
  g.quests.hunt='done';
  assert.equal(provisionPoint(g),boar);
  Object.assign(g.quests,{restore:'restored',forest:'scout'});
  Object.assign(g.player,{x:145,y:-196});
  assert.equal(expansionObjective(g,'forest').point,g.monsters.find(m=>m.id==='forest-hare').habitat);
});

test('334 빈 동문 무리에서는 안전한 이웃 중심만 안내하고 시체를 먼저 찾는다',()=>{
  const g=createGame('knight');
  g.quests.hunt='hunt';
  Object.assign(g.player,{x:882,y:329});
  const pack=id=>g.monsters.filter(m=>m.habitat?.habitatId===id);
  const north=pack('wolf-west'),south=pack('wolf-south'),boars=pack('boar-path');
  for(const m of north)Object.assign(m,{health:0,respawn:24});
  for(const m of boars)m.level=3;
  for(const m of south)m.level=1;
  const destination=()=>questNavigation(g,'hunt').destination??questNavigation(g,'hunt').point;
  assert.equal(destination(),south[0].habitat);
  g.drops.push({id:'wolf-west-1',questHunt:true,x:884,y:329,lifetime:25});
  assert.equal(destination(),g.drops[0]);
  g.drops.length=0;
  south[1].level=3;
  assert.ok(destination().waiting);
  south[1].health=0;
  south[0].level=2;
  assert.equal(destination(),south[0].habitat);
  north[0].respawn=2;
  assert.ok(destination().waiting);
  north[0].health=1;
  assert.equal(destination(),north[0].habitat);
});
