import {createGame,maxHealth,maxMana} from '../src/state.js';
import {CLASSES} from '../src/world.js';
import {manualSkill,requestBasicAttack,step} from '../src/game.js';
import {useTechnique} from '../src/combat.js';
import {creatureHealth} from '../src/rules.js';
// Standalone balance probe. Each cell is median/max seconds over 16 duels.
console.log("class L1 L2 L3 L5 L7 L10");
for(const role of Object.keys(CLASSES)){
 let values=[];
 for(const level of [1,2,3,5,7,10]){
  const times=[];
  for(let run=0;run<16;run++){
   let seed=run*191+339;
   Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   const g=createGame(role),p=g.player;
   const m=g.monsters.find(m=>m.kind===(level>=5?'moss':'wolf')&&!m.pack);
   g.monsters=[m];g.quests.hunt='done';g.quests.training='learned';
   if(level>=5)Object.assign(g.quests,{provisionIndex:8,restore:'restored',forest:'scout'});
   Object.assign(p,{x:m.x-32,y:m.y,level,learned:level>=3?['opener']:[]});
   Object.assign(p,{health:maxHealth(p),mana:maxMana(p)});
   m.level=level;m.health=m.hp=creatureHealth(m.kind,level,m.baseHp,level>=5?5:1);
   g.selectedId=m.id;
   while(m.health>0 && g.time<25 && !g.fallen){
    if(!p.techCooldowns.opener && level>=3)useTechnique(g,'opener',m);
    if(m.health>0&&!p.skillCooldown)manualSkill(g);
    if(m.health>0&&!g.attackIntent)requestBasicAttack(g);
    step(g,.05);
   }
   if(m.health>0)throw Error(role+' level '+level+' run '+run+' failed');
   times.push(g.time);
  }
  times.sort((a,b)=>a-b);
  values.push(((times[7]+times[8])/2).toFixed(1)+'/'+times.at(-1).toFixed(1));
 }
 console.log(role,values.join(' '));
}
