// QA only. Fixed simulation clock, normal movement, attack timing, loot and
// quest actions. Never load a prepared quest save or move an actor directly.
import assert from 'node:assert/strict';
import {createGame, snapshot, fromSnapshot, maxHealth, basicRange} from '../src/state.js';
import {distance, PLACES,INTERACTION_RANGE} from '../src/world.js';
import {step,startDodge,manualSkill,manualFieldSkill,requestBasicAttack,updateFocus} from '../src/game.js';
import {beginRevival,collectDrop,inCombat,useTechnique} from '../src/combat.js';
import {performInteraction,questPlace,questNavigation,huntReady} from '../src/quests.js';
import {currentProvision,provisionDialogue,isProvisionDrop} from '../src/provisions.js';
import {toggleEquipment,useItem} from '../src/inventory.js';
import {ITEMS,bagSlotsUsed,ownedEquipmentSlots,itemAt,isEquipped} from '../src/items.js';
import {LOOT_RANGE} from '../src/rules.js';

import {nextLesson,activeLesson,acceptLesson,lessonTarget} from '../src/lessons.js';
import {skillRank} from '../src/techniques.js';

// By default this remains a no-death balance check. For story QA, exercise
// returning to the quest after an ordinary village revival as well.
const continueStory=process.argv.includes('--revive');
let revivals=0;
const trainingRoute=process.argv.includes('--lessons');
let seed=Number(process.argv.find(s=>s.startsWith('--seed='))?.slice(7)??173);
assert.ok(Number.isInteger(seed));
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const g=createGame(process.argv[2]??'hunter');
const p=g.player,q=g.quests;
let traveled=0,phase='hunt',last='',since=0;
function info(...more){
  console.log(Math.round(g.time)+'s',Math.round(traveled/10)+'m',p.level+'Lv',p.kills+' kills',
    Math.round(p.health)+'hp',bagSlotsUsed(p)+' slots',[Math.round(p.x),Math.round(p.y)],...more);
}
function tick(input){
  const start={x:p.x,y:p.y};
  step(g,.05,input);
  traveled+=distance(start,p);
  g.soundEvents.length=0;
  if(g.fallen){
    info('death',g.message);
    if(!continueStory || revivals>=5)throw Error('Death');
    const progress=JSON.stringify(q);
    for(let i=0;i<100 && !beginRevival(g);i++)step(g,.05);
    assert.ok(g.revival);
    while(g.revival)step(g,.05);
    assert.ok(!g.fallen);
    assert.equal(JSON.stringify(q),progress);
    revivals++;
    since=g.time;
    info('revived',revivals);
  }
}

function equip(){
  for(const slot of ownedEquipmentSlots(p)){
    const key=itemAt(p,slot);
    if(slot==='weapon'||isEquipped(p,slot)||ITEMS[key].level>p.level)continue;
    if(slot.startsWith('reserve:')&& !ITEMS[key].rarity)continue;
    toggleEquipment(g,slot,key);
  }
}
function act(key,cmd){
  assert.ok(performInteraction(g,key,cmd),key+' '+cmd);
  equip();tick();
}
function toward(target){
  const d=Math.max(10,distance(p,target));
  tick({x:(target.x-p.x)/d,y:(target.y-p.y)/d});
}
function fight(target){
  if(p.health<maxHealth(p)*.57 && p.materials.includes('tonic'))useItem(g,p.materials.indexOf('tonic'),'tonic');
  if(p.mana<12 && p.materials.includes('ether'))useItem(g,p.materials.indexOf('ether'),'ether');
  if(phase==='lesson'){
    if(q.lesson.id==='breath' && inCombat(g) && !p.dodgeCooldown && !g.dodge)
      startDodge(g,{x:p.x>target.x?-1:1,y:0});
  }
  if(p.learned.includes('breath') && p.health<maxHealth(p)*.65 && !p.techCooldowns.breath) useTechnique(g,'breath',target);
  if(p.learned.includes('opener') && !p.techCooldowns.opener && p.mana>=20)useTechnique(g,'opener',target);
  if(target.health<=0){tick();return;}
  if(!p.skillCooldown&&q.training==='learned'&&p.mana>=12)manualSkill(g);
  if(q.secondSkill&&!p.secondCooldown&&target.health>0)manualFieldSkill(g);
  if(target.health>0 && g.attackIntent!==target.id)requestBasicAttack(g);
  tick();
}
const patrolOnly=process.argv.includes('--patrol');
const paired=process.argv.includes('--escort');
let escortStart=0,escortWait=0;
let emptyGround=0;
let trained=false;
for(let frame=0;frame<60000;frame++){
  if(trainingRoute && trained && (!paired || q.provisionIndex>2) && !q.lesson && nextLesson(g) && p.learned.length<3)
    assert.ok(acceptLesson(g,nextLesson(g).id));
  if(patrolOnly && q.hunt==='done'){
    assert.equal(fromSnapshot(snapshot(g)).quests.hunt,'done');
    info('patrol', {emptyGround:Math.round(emptyGround),revivals});
    process.exit(0);
  }
  if(q.forest==='done' && !q.lesson)break;
  if(q.hunt==='hunt'&&!trained)phase='training';
  else if(q.lesson && !(paired && q.provisionIndex===2 && q.provisionStage==='active'))phase='lesson';
  else if(q.hunt!=='done')phase='hunt';
  else if(q.provisionIndex<8)phase='provision';
  else phase=q.restore==='restored'?'forest':'restore';
  const state=[phase,q.lesson?.id??'-',q.lesson?.progress??'-',q.hunt,q.training,q.huntLoot,q.provisionIndex,q.provisionStage,q.provisionStep,q.provisionLoot,q.restore,q.traceStep,q.echoCount,q.forest,q.forestKills,q.towerRead,q.seals].join(' ');
  if(last!==state){last=state;since=g.time;info(state);}
  const site=questPlace(g,phase);
  const route=questNavigation(g,phase);
  if(phase==='hunt' && route?.point.waiting)emptyGround+=.05;
  if(paired && q.provisionIndex===2 && route?.point.waiting)escortWait+=.05;
  if(g.time-since>140){info('stalled',route?.point,site,g.message);throw Error(state);}
  if(phase==='training'&&q.training==='practice'){manualSkill(g);tick();continue;}
  if(site&&distance(p,PLACES[site])<INTERACTION_RANGE-2){
    if(phase==='training'){
      if(q.training==='available')act(site,'begin-training');
      else{act(site,'learn-skill');trained=true;}
    }else if(phase==='hunt')act(site,q.hunt==='available'?'accept-hunt':'finish-hunt');
    else if(phase==='lesson')act(site,'lesson-report');
    else if(phase==='provision'){
      if(paired && q.provisionIndex===2 && q.provisionStage==='offer'){
        escortStart=g.time;
        act(site,'provision-escort');
      }else{
        act(site,provisionDialogue(g,site).action.id);
        if(paired && escortStart && q.provisionIndex===3){
          assert.ok(p.learned.includes('opener'));
          info('escort',{elapsed:Math.round(g.time-escortStart),waiting:Math.round(escortWait),revivals});
          escortStart=0;
        }
      }
    }
    else if(phase==='restore')act(site,q.restore==='trace'?'exp-trace':'exp-plant');
    else act(site,site==='tower'?'exp-tower':({intro:'exp-intro',inspect:'exp-tree',report:'exp-boots',final:'exp-finish'})[q.forest]);
    continue;
  }
  const drop=g.drops.find(d=>distance(d,p)<=LOOT_RANGE&&(d.questHunt||isProvisionDrop(g,d)||d.echo||d.gear));
  if(drop&&collectDrop(g,drop)){equip();tick();continue;}
  const target=updateFocus(g);
  const required=phase==='lesson'&&!activeLesson(g).ready||phase==='hunt'&&!huntReady(g)||phase==='provision'&&currentProvision(g)?.loot&&q.provisionStage==='active'||
    phase==='restore'&&q.restore==='hunt'||phase==='forest'&&['scout','boss'].includes(q.forest);
  const underAttack=g.monsters.some(m=>m.kind!=='training'&&m.target==='player'&&m.health>0);
  if(!underAttack&&!g.attackIntent&&(p.health<maxHealth(p)*.96 || p.mana<28)){tick();continue;}
  if(target&&distance(target,p)<=basicRange(p)&&(underAttack||g.attackIntent===target.id||required&&
    (phase==='lesson'&&lessonTarget(g,target)||phase==='hunt'&&['boar','wolf'].includes(target.kind)||phase==='provision'&&['boar','wolf'].includes(target.kind)||
    phase==='restore'&&target.kind==='echo'||phase==='forest'&&(q.forest==='scout'||target.seal!==undefined||target.kind==='forestboss')))){
    fight(target);continue;
  }

  if(!route){info('no route',phase);break;}
  toward(route.point);
}
info('end',q);
assert.equal(q.forest,'done');
assert.ok(p.level>=10);
assert.equal(fromSnapshot(snapshot(g)).quests.forest,'done');

if(trainingRoute){
  const saved=fromSnapshot(snapshot(g)).player;
  assert.deepEqual(saved.learned,['opener','breath','sweep']);
  assert.ok(saved.learned.every(id=>saved.slots.includes(id)));
  assert.equal(skillRank(saved,'opener'),2);
}
