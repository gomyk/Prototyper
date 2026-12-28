import {CREATURES} from './world.js';
import {REGIONS} from './lands.js';
import {ROADS} from './habitats.js';
import {INCANTATIONS} from './enemy-spells.js';

// The map shows home ranges, never live actors or save data.
export const FIELD_NOTES=['south','east','north','meadow'].map(key=>{
  const {x,y,w,h,name}=REGIONS[key];
  const local=p=>[(p.x-x)/w*100,(p.y-y)/h*100];
  const roads=ROADS.filter(road=>road.some(p=>p.x>x&&p.y>y&&p.x<x+w&&p.y<y+h))
    .map(road=>road.map(local));
  const packs=CREATURES.filter(m=>m.pack?.startsWith(key+'-')&&m.id.endsWith('-0')).map(m=>{
    const spell=INCANTATIONS[m.spell];
    const members=CREATURES.filter(a=>a.pack===m.pack);
    const [left,top]=local(m.habitat);
    return {left,top,name:m.name,kind:m.kind,levels:m.levels.join('–'),size:members.length,
      spell:spell?{...spell,key:m.spell}:null};
  });
  return {key,name,w,h,roads,packs};
});
