import {indexBounds} from './spatial-index.js';
import {meadowRoads} from './meadow.js';
import { at } from './lands.js';

const path=(key,points)=>points.map(([x,y])=>key?at(key,x,y):{x,y});
// Trail centre lines traced on the source plates, in draw order.
export const ROADS=[
  ...meadowRoads,
  path(null,[[709,465],[1015,465],[1160,335],[1260,308],[1430,274],[1600,241],[1760,215],[1880,290],[1923,314],[2038,356],[2107,432],[2240,433]]),
  path(null,[[1015,465],[1190,515],[1360,568],[1550,587],[1665,570],[1790,505],[1820,403],[1870,341],[1923,314]]),
  path(null,[[2107,432],[2070,489],[2015,547],[2002,599],[2042,625]]),
  path(null,[[910,465],[930,663],[935,880],[908,980]]),
  path(null,[[292,22],[292,-257],[292,-520],[292,-765]]),
  path(null,[[292,-345],[182,-397],[97,-456]]),
  path(null,[[292,-345],[403,-385],[510,-455]]),
  path('south',[[377,20],[348,108],[421,234],[386,358],[506,413],[586,472],[465,582],[518,672],[735,762],[733,833],[595,917],[445,968],[414,1105],[547,1217],[646,1231],[721,1170]]),
  path('south',[[386,358],[207,418],[154,520],[188,605],[42,723],[65,826],[28,940],[101,1021],[253,1068],[414,1105]]),
  path('east',[[0,273],[148,282],[277,245],[345,256],[440,330],[598,308],[704,365],[816,367],[898,391],[909,449],[708,531],[713,566],[819,622],[771,717],[659,731],[489,675],[332,752],[352,812],[554,953],[733,982],[940,937],[949,918]]),
  path('north',[[606,1254],[611,1102],[549,994],[625,879],[523,772],[527,727],[641,633],[581,515],[625,460],[625,267],[641,213]]),
  path('north',[[625,879],[753,842],[937,860],[1009,797],[977,738]]),
  path('north',[[523,772],[387,772],[308,734],[346,680],[304,659]]),
  path('north',[[549,994],[467,954],[341,1011],[241,1024]]),
];
const segments=ROADS.flatMap(road=>road.slice(1).map((b,i)=>{
  const a=road[i],dx=b.x-a.x,dy=b.y-a.y;
  return {x:a.x,y:a.y,dx,dy,n:dx*dx+dy*dy};
}));
const roadsNear=indexBounds(segments,({x,y,dx,dy})=>({
  left:Math.min(x,x+dx),top:Math.min(y,y+dy),right:Math.max(x,x+dx),bottom:Math.max(y,y+dy)
}),126);
export function roadDistance(p,limit=Infinity) {
  let best=limit*limit;
  for(const {x,y,dx,dy,n} of roadsNear(p,limit)) {
    const t=Math.max(0,Math.min(1,((p.x-x)*dx+(p.y-y)*dy)/n));
    const ax=p.x-x-t*dx,ay=p.y-y-t*dy;
    best=Math.min(best,ax*ax+ay*ay);
  }
  return Math.sqrt(best);
}

const camps=[
  ['south','wolf',207,160],['south','wolf',612,222],['south','boar',805,305],
  ['south','boar',308,562],['south','boar',721,570],['south','wolf',380,748],
  ['south','wolf',857,857],['south','boar',227,977],['south','wolf',334,1212],
  ['south','boar',717,1347],
  ['east','wolf',280,139],['east','wolf',531,156],['east','boar',762,205],
  ['east','boar',158,469],['east','wolf',472,467],['east','boar',1124,560],
  ['east','wolf',640,838],['east','boar',117,694],['east','wolf',782,865],
  ['north','moss',371,1111],['north','moss',920,1089],['north','briar',1069,942],
  ['north','moss',433,865],['north','briar',740,719],['north','briar',141,592],
  ['north','moss',736,548],['north','briar',1032,444],['north','moss',324,362],
  ['north','briar',836,245],['north','moss',220,187],
  ['meadow','wolf',430,360],['meadow','boar',910,1120],
  ['meadow','wolf',1780,605],['meadow','boar',2060,1490],
];


// Find space for the whole group before placing any member. One home at
// each corner of an equilateral triangle leaves the centre empty.
function formation(origin,blocks,others) {
  const clear=p=>!blocks(p,30) && roadDistance(p,126)>=126 &&
    others.every(o=>Math.hypot(o.x-p.x,o.y-p.y)>=111);
  const offset=(p,r,a)=>({x:Math.round(p.x+r*Math.cos(a)),y:Math.round(p.y+r*Math.sin(a))});
  for(let i=0;i<640;i++){
    const center=offset(origin,Math.sqrt(i)*13,i*2.39996);
    if(!clear(center))continue;
    for(let k=0;k<12;k++){
      const ring=[0,1,2].map(j=>offset(center,112,k*Math.PI/18+j*2*Math.PI/3));
      if(ring.every(clear))return ring;
    }
  }
  throw Error('군집 중심을 찾지 못했습니다 '+JSON.stringify(origin));
}

export function populate(templates,blocks){
  const out=[];
  for(const [index,[land,kind,x,y]] of camps.entries()){
    const base=templates.find(t=>t.kind===kind);
    const levels=land==='north'?(y>860?[6,7]:y>510?[7,8]:[9,10]):[1,3];
    const homes=formation(at(land,x,y),blocks,out);
    for(const [count,p] of homes.entries()){
      const spell=count===0 && index%3!==0 ? ({wolf:'frost',boar:'crack',moss:'bloom',briar:'crack'})[kind] : undefined;
      const title=({frost:'서리숨 들짐승',crack:kind==='briar'?'뿌리울림 가시등':'돌발굽 멧돼지',bloom:'꽃술사 이끼뿔'})[spell];
      out.push({...base,...p,levels,spell,pack:land+'-'+index,id:land+'-'+index+'-'+count,name:title??base.name});
    }
  }
  return out;
}

const groups=[
  ['wolf-west','wolf-north'], ['wolf-south','wolf-east'], ['boar-path','boar-east'],
  ['spring-wolf','basin-wolf'], ['spring-boar','basin-boar'],
  ['forest-hare','grove-hare'], ['forest-briar','grove-briar'], ['ridge-hare','ridge-mate']
];
const species={wolf:'들짐승',boar:'멧돼지',moss:'이끼뿔',briar:'가시등'};

export function assignHabitats(creatures) {
  const byId=new Map(creatures.map(m=>[m.id,m]));
  function assign(id,members) {
    const mean=key=>Math.round(members.reduce((n,m)=>n+m[key],0)/members.length);
    const kind=members[0].kind;
    const place=Object.freeze({x:mean('x'),y:mean('y'),kind,habitatId:id,name:species[kind]+' 무리'});
    for(const member of members)member.habitat=place;
  }
  for(const ids of groups)assign(ids[0],ids.map(id=>byId.get(id)));
  const packs=new Map();
  for(const m of creatures)if(m.pack){
    if(!packs.has(m.pack))packs.set(m.pack,[]);
    packs.get(m.pack).push(m);
  }
  for(const [id,members] of packs)assign(id,members);
}

// Keep the destination independent of patrols, aggro, and respawn timers.
// Only loot, named targets and quest NPCs need individual coordinates.
export function huntingGround(game,eligible){
  let closest, distance=Infinity;
  for(const monster of game.monsters){
    const place=monster.habitat;
    if(!place || !eligible(monster))continue;
    const d=(game.player.x-place.x)**2+(game.player.y-place.y)**2;
    if(d<distance){closest=place;distance=d;}
  }
  if(!closest)return;
  return game.monsters.some(m=>m.habitat===closest && m.health>0 && !m.returning)
    ? closest : {...closest,waiting:true};
}

// Keep the first patrol local to the east gate. Evaluate the whole group:
// an easy wolf at the road edge may have a stronger packmate behind it.
const gateHerds=new Set(['wolf-west','wolf-south','boar-path']);
export function patrolGround(game){
  const home=huntingGround(game,m=>m.kind==='wolf'||m.kind==='boar');
  if(!home?.waiting || !gateHerds.has(home.habitatId))return home;
  const nearby=new Map();
  for(const m of game.monsters){
    const place=m.habitat;
    if(!gateHerds.has(place?.habitatId))continue;
    if(place.habitatId===home.habitatId){
      if(m.returning || !(m.respawn>3))return home;
      continue;
    }
    if(m.health<=0 || m.returning)continue;
    const group=nearby.get(place)??{highest:0,count:0};
    group.highest=Math.max(group.highest,m.level);
    group.count++;
    nearby.set(place,group);
  }
  let next=home,nearest=405;
  for(const [place,group] of nearby){
    if(group.highest>game.player.level+(group.count===1?1:0))continue;
    const d=Math.hypot(place.x-game.player.x,place.y-game.player.y);
    if(d<=nearest){next=place;nearest=d;}
  }
  return next;
}

// The spring herd is a longer detour than the gate patrol. Keep stationary
// hunting local, and avoid sending the player out just before a respawn.
const crossings=new WeakMap();
export function clothGround(game){
  const home=huntingGround(game,m=>m.kind==='boar');
  const crossing=crossings.get(game);
  const gap=point=>Math.hypot(game.player.x-point.x,game.player.y-point.y);
  if(game.auto.state!=='off' || game.player.level<3){
    crossings.delete(game);
    return home;
  }
  // Retain a route the player has started following, even if the first
  // herd returns. This is a display hint only, never a saved objective.
  if(crossing){
    const {target,startDistance}=crossing;
    if(gap(target)>90 && gap(target)<startDistance-12 &&
      game.monsters.some(m=>m.habitat===target && m.health>0 && !m.returning))return target;
    if(gap(target)<=90 || !home?.waiting || gap(target)>startDistance+12 || !game.monsters.some(m=>m.habitat===target && m.health>0 && !m.returning))
      crossings.delete(game);
  }
  if(!home?.waiting)return home;
  const other=home.habitatId==='boar-path'?'spring-boar':
    home.habitatId==='spring-boar'?'boar-path':null;
  if(!other)return home;
  let alternative;
  for(const m of game.monsters){
    if(m.habitat?.habitatId===home.habitatId && (m.returning || !(m.respawn>12)))return home;
    if(m.habitat?.habitatId===other && m.health>0 && !m.returning)alternative=m.habitat;
  }
  if(alternative && !crossings.has(game))
    crossings.set(game,{target:alternative,startDistance:gap(alternative)});
  return alternative??home;
}

export function forestGround(game){
  const home=huntingGround(game,m=>m.kind==='moss'||m.kind==='briar');
  if(!home?.waiting || game.auto.state!=='off' || game.player.level<6)return home;
  const other=home.habitatId==='forest-hare'?'forest-briar':
    home.habitatId==='forest-briar'?'forest-hare':null;
  if(!other)return home;
  let alternative;
  for(const m of game.monsters){
    if(m.habitat?.habitatId===home.habitatId && (m.returning || !(m.respawn>5)))return home;
    if(m.habitat?.habitatId!==other)continue;
    if(m.level>game.player.level+2)return home;
    if(m.health>0 && !m.returning)alternative=m.habitat;
  }
  return alternative??home;
}
