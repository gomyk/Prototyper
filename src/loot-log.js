import {HUNT_GOAL} from './rules.js';
import {ITEMS,itemRarity,itemAt,ownedEquipmentSlots} from './items.js';

const extras={
  stitch:{name:'장작',icon:'firewood',color:'#f5dab2'},
  coin:{name:'동전',icon:'coin',color:'#ffdc89'},
  thread:{name:'빛실',icon:'charm',color:'#9de9ed'},
};

// Only committed pickups reach this transient list. It is not part of a save.
export function logLoot(game, entries) {
  const recent=(game.lootLog??[]).filter(row=>row.expires>game.time);
  for(const [key,count] of entries){
    if(!count)continue;
    const i=recent.findIndex(row=>row.key===key);
    const previous=i<0?0:recent.splice(i,1)[0].count;
    recent.push({key,count:key==='stitch'?count:previous+count,expires:game.time+4});
  }
  game.lootLog=recent.slice(-5);
}

// Only preview real inventory slots. Counts in the loot log can include
// coins and quest progress, and the stack may already have been sold.
export function recentLootSlot(game, stacks) {
  const entries = game.lootLog ?? [];
  for (let i = entries.length - 1; i >= 0; i--) {
    const {key,expires} = entries[i];
    if (expires <= game.time || !ITEMS[key]) continue;
    const slot = ITEMS[key].gearSlot
      ? ownedEquipmentSlots(game.player).find(id => itemAt(game.player,id) === key)
      : Array.from(stacks).findLast(([,stack]) => stack.kind === key)?.[0];
    if (slot != null) return slot;
  }
  return null;
}

export function createLootLog(list) {
  const nodes=new Map();
  return (game,paintIcon)=>{
    const entries=game.lootLog??[];
    if(!entries.length && !nodes.size)return;
    for(const [entry,node] of nodes){
      if(!entries.includes(entry)||entry.expires<=game.time){
        node.remove();
        nodes.delete(entry);
      }
    }
    for(const entry of entries){
      if(entry.expires<=game.time||nodes.has(entry))continue;
      const {key,count}=entry;
      const item=extras[key]??ITEMS[key];
      const row=document.createElement('li');
      row.dataset.item=key;
      const icon=document.createElement('canvas');
      icon.setAttribute('aria-hidden','true');
      paintIcon(icon,item.icon,key);
      const name=document.createElement('span');
      name.textContent=item.name;
      name.style.color=item.color??(item.gearSlot?itemRarity(item).color:'#f6ecd6');
      const amount=document.createElement('strong');
      amount.textContent=key==='stitch'?count+'/'+HUNT_GOAL:'+'+count;
      row.append(icon,name,amount);
      list.append(row);
      nodes.set(entry,row);
    }
  };
}
