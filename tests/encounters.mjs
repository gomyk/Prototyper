// Compare time from the opening cast to defeat. Keep the target close and
// isolate a single encounter so travel, looting and respawn don't affect it.
import {createGame,createCreature,maxHealth,maxMana} from '../src/state.js';
import {manualSkill,manualFieldSkill,requestBasicAttack,step} from '../src/game.js';
import {useTechnique} from '../src/combat.js';
import {CLASSES} from '../src/world.js';
let seed=241;
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const repeats=Number(process.argv[2]??20);
for(const id of Object.keys(CLASSES)){
  const row=[];
  for(const level of [1,3,6,10]){
    const times=[];
    const template=createGame(id);
    const wolf=template.monsters.find(m=>m.kind==='wolf');
    template.monsters=[];
    for(let n=0;n<repeats;n++){
      const g=structuredClone(template),p=g.player;
      const m=createCreature({id:'trial',kind:'wolf',name:'들짐승',hp:37,damage:6,speed:192,x:wolf.x,y:wolf.y,levels:[level,level]});
      g.monsters=[m];
      Object.assign(p,{level,x:m.x-25,y:m.y,learned:level>=3?['opener']:[]});
      p.health=maxHealth(p);p.mana=maxMana(p);
      Object.assign(g.quests,{training:'learned',secondSkill:level>=6});
      for(let frame=0;frame<600 && m.health>0 && !g.fallen;frame++){
        if(frame===0 || frame%20===0 && !p.skillCooldown)manualSkill(g);
        if(frame===16 && level>=3 && m.health>0)useTechnique(g,'opener',m);
        if(frame===34 && level>=6 && m.health>0)manualFieldSkill(g);
        if(!g.attackIntent && m.health>0)requestBasicAttack(g);
        step(g,.05);
      }
      if(g.fallen||m.health>0)throw Error(id+' '+level);
      times.push(g.time);
    }
    row.push((times.reduce((a,b)=>a+b,0)/repeats).toFixed(2));
  }
  console.log(id,...row);
}
