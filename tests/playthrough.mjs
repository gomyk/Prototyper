// QA only. Fixed simulation clock, normal movement, attack timing, loot and
// quest actions. Never load a prepared quest save or move an actor directly.
import assert from 'node:assert/strict';
import {createGame, snapshot, fromSnapshot, maxHealth, basicRange} from '../src/state.js';
import {distance, PLACES,INTERACTION_RANGE} from '../src/world.js';
import {step,manualSkill,manualFieldSkill,requestBasicAttack,updateFocus} from '../src/game.js';
import {collectDrop} from '../src/combat.js';
import {performInteraction,questPlace,questNavigation,huntReady} from '../src/quests.js';
import {currentProvision,provisionDialogue,isProvisionDrop} from '../src/provisions.js';
import {toggleEquipment,useItem} from '../src/inventory.js';
import {ITEMS,bagSlotsUsed,ownedEquipmentSlots,itemAt,isEquipped} from '../src/items.js';
import {LOOT_RANGE} from '../src/rules.js';

let seed=173;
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
  if(g.fallen){info('death',g.message);throw Error('Death');}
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
  if(!p.skillCooldown&&q.training==='learned'&&p.mana>=12)manualSkill(g);
  if(q.secondSkill&&!p.secondCooldown&&target.health>0)manualFieldSkill(g);
  if(target.health>0 && g.attackIntent!==target.id)requestBasicAttack(g);
  tick();
}
let trained=false;
for(let frame=0;frame<40000&&q.forest!=='done';frame++){
  if(q.hunt==='hunt'&&!trained)phase='training';
  else if(q.hunt!=='done')phase='hunt';
  else if(q.provisionIndex<8)phase='provision';
  else phase=q.restore==='restored'?'forest':'restore';
  const state=[phase,q.hunt,q.training,q.huntLoot,q.provisionIndex,q.provisionStage,q.provisionStep,q.provisionLoot,q.restore,q.traceStep,q.echoCount,q.forest,q.forestKills,q.towerRead,q.seals].join(' ');
  if(last!==state){last=state;since=g.time;info(state);}
  const site=questPlace(g,phase);
  const route=questNavigation(g,phase);
  if(g.time-since>75){info('stalled',route?.point,site,g.message);throw Error(state);}
  if(phase==='training'&&q.training==='practice'){manualSkill(g);tick();continue;}
  if(site&&distance(p,PLACES[site])<INTERACTION_RANGE-2){
    if(phase==='training'){
      if(q.training==='available')act(site,'begin-training');
      else{act(site,'learn-skill');trained=true;}
    }else if(phase==='hunt')act(site,q.hunt==='available'?'accept-hunt':'finish-hunt');
    else if(phase==='provision')act(site,provisionDialogue(g,site).action.id);
    else if(phase==='restore')act(site,q.restore==='trace'?'exp-trace':'exp-plant');
    else act(site,site==='tower'?'exp-tower':({intro:'exp-intro',inspect:'exp-tree',report:'exp-boots',final:'exp-finish'})[q.forest]);
    continue;
  }
  const drop=g.drops.find(d=>distance(d,p)<=LOOT_RANGE&&(d.questHunt||isProvisionDrop(g,d)||d.echo||d.gear));
  if(drop&&collectDrop(g,drop)){equip();tick();continue;}
  const target=updateFocus(g);
  const required=phase==='hunt'&&!huntReady(g)||phase==='provision'&&currentProvision(g)?.loot&&q.provisionStage==='active'||
    phase==='restore'&&q.restore==='hunt'||phase==='forest'&&['scout','boss'].includes(q.forest);
  const underAttack=g.monsters.some(m=>m.kind!=='training'&&m.target==='player'&&m.health>0);
  if(!underAttack&&!g.attackIntent&&(p.health<maxHealth(p)*.96 || p.mana<28)){tick();continue;}
  if(target&&distance(target,p)<=basicRange(p)&&(underAttack||g.attackIntent===target.id||required&&
    (phase==='hunt'&&['boar','wolf'].includes(target.kind)||phase==='provision'&&['boar','wolf'].includes(target.kind)||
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
