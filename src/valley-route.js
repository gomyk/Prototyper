import {blocks,distance,PLACES,PLAYER_RADIUS} from './world.js';
import {clearTurn} from './trail.js';
import {district,LINKS} from './lands.js';
import {roadDistance} from './habitats.js';

// Search from the destination, lazily. Walking along the line reuses the
// previous distances. Store no references to a game, actors or save data.
const stride=24, cells=new Map(),fields=new Map();
function cell(x,y){
  const key=x+y*1024;
  if(!cells.has(key)){
    const p={x,y};
    if(blocks(p,PLAYER_RADIUS+2))cells.set(key,null);
    else{
      const road=roadDistance(p,76);
      cells.set(key,{x,y,cost:road<=33?1:road<76?1.32:1.86});
    }
  }
  return cells.get(key);
}
function clear(a,b,r=PLAYER_RADIUS){
  const steps=Math.ceil(distance(a,b)/6);
  for(let i=1;i<=steps;i++)
    if(blocks({x:a.x+(b.x-a.x)*i/steps,y:a.y+(b.y-a.y)*i/steps},r))return false;
  return true;
}
function snap(p){
  const x=Math.round(p.x/stride)*stride,y=Math.round(p.y/stride)*stride;
  let best,dist=Infinity;
  for(let ring=0;ring<=3;ring++){
    for(let a=-ring;a<=ring;a++)for(let b=-ring;b<=ring;b++){
      if(Math.max(Math.abs(a),Math.abs(b))!==ring)continue;
      const c=cell(x+a*stride,y+b*stride);
      if(c && distance(p,c)<dist && clear(p,c)){
        best=c;dist=distance(p,c);
      }
    }
    if(best)return best;
  }
}
function adjacent(p){
  if(p.links)return p.links;
  p.links=[];
  for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++){
    if(!x&&!y)continue;
    const q=cell(p.x+x*stride,p.y+y*stride);
    if(!q || blocks({x:(p.x+q.x)/2,y:(p.y+q.y)/2},14))continue;
    p.links.push([q,(p.cost+q.cost)*(x&&y?Math.SQRT2:1)]);
  }
  return p.links;
}
function push(heap,item){
  let i=heap.length;
  while(i>0){
    const parent=(i-1)>>1;
    if(heap[parent].priority<=item.priority)break;
    heap[i]=heap[parent];i=parent;
  }
  heap[i]=item;
}
function pop(heap){
  const first=heap[0],last=heap.pop();
  if(heap.length){
    let i=0;
    while(i*2+1<heap.length){
      let j=i*2+1;
      if(j+1<heap.length&&heap[j+1].priority<heap[j].priority)j++;
      if(heap[j].priority>=last.priority)break;
      heap[i]=heap[j];i=j;
    }
    heap[i]=last;
  }
  return first;
}
// A fixed octile lower bound biases a reverse search toward the first
// request. Keep that anchor for the lifetime of the heap. Every move costs
// at least its grid length, so settled distances remain exact on later walks.
function estimate(a,b){
  const dx=Math.abs(a.x-b.x),dy=Math.abs(a.y-b.y);
  return (Math.max(dx,dy)+(Math.SQRT2-1)*Math.min(dx,dy))/stride;
}
function field(goal,start){
  if(!fields.has(goal)){
    if(fields.size>=3)fields.delete(fields.keys().next().value);
    const end={p:goal,d:0,priority:estimate(goal,start)};
    fields.set(goal,{anchor:start,heap:[end],visited:new Map([[goal,end]])});
  }
  const {anchor,heap,visited}=fields.get(goal);
  while(heap.length&&!visited.get(start)?.done){
    const here=pop(heap);
    if(visited.get(here.p)!==here)continue;
    here.done=true;
    for(const [p,weight] of adjacent(here.p)){
      const d=here.d+weight;
      if(d>=(visited.get(p)?.d??Infinity))continue;
      const next={p,d,priority:d+estimate(p,anchor),next:here};
      visited.set(p,next);push(heap,next);
    }
  }
  return visited.get(start);
}
export const WORKSHOP_STEP={x:PLACES.workshop.x,y:387};
const cache=new WeakMap();
export function valleyRoute(game,destination){
  const from=game.player;
  // On the way back the map boundary precedes the narrowest part of
  // the gap. Keep the player in the passage until clear of the west wall.
  if(destination===PLACES.graytree && from.y>=LINKS.north.y && from.y< -504 &&
      from.x>=255 && from.x<=344){
    const point={x:LINKS.north.x,y:Math.abs(from.x-LINKS.north.x)>8?from.y:-500};
    if(clear(from,point))return {point,destination,path:point.y===from.y?[point,{x:point.x,y:-500},destination]:[point,destination],
      hint:point.y===from.y?'가운데 숲길로 이동':'숲길을 따라 내려간 뒤 서쪽 나무로 이동'};
  }
  // The marsh exit bends south of the cliff before the old meadow starts.
  if(!district(from)&&!district(destination)&&from.x<1580&&destination.x<1580)return null;
  const goal=destination===PLACES.well?{x:292,y:566}:destination===PLACES.workshop?WORKSHOP_STEP:destination;
  const previous=cache.get(game);
  if(previous && distance(previous.from,from)<0.5 && distance(previous.goal,goal)<12)return previous.route;
  if(distance(from,goal)<150 && clear(from,goal) && clearTurn(from,goal))return {point:destination};
  const first=snap(from),end=snap(goal);
  if(!first||!end)return {point:destination};
  let node=field(end,first);
  if(!node)return {point:destination};
  const path=[];
  for(;node;node=node.next)path.push(node.p);
  let index=Math.min(path.length-1,8);
  while(index>0 && (!clear(from,path[index],13)||!clearTurn(from,path[index])))index--;
  if(index===0 && path.length>1 && (distance(from,path[0])<7 || clear(from,path[1])))index=1;
  const line=path.slice(index);
  // A shallow diagonal through the west passage becomes a horizontal
  // keystroke. Line up inside the lane before crossing either lip.
  const next=line[0];
  const townLip=19+PLAYER_RADIUS,marketLip=-170-PLAYER_RADIUS;
  const leaving=from.x>=townLip && from.x<=80 && next.x<townLip;
  const entering=from.x<=marketLip && from.x>=-220 && next.x>marketLip;
  if((leaving || entering) && Math.abs(from.y-LINKS.west.y)>14){
    const bend={x:from.x,y:LINKS.west.y};
    if(clear(from,bend))line.unshift(bend);
  }
  // A long diagonal cuts through the high-level ridge on the way to
  // the tower. Join the central road before passing the two ridge hares.
  const ridge=destination===PLACES.tower && from.y>=-640 && from.y<=-145 &&
    Math.abs(from.x-LINKS.north.x)>(from.y< -370?8:22) && Math.abs(from.x-LINKS.north.x)<250;
  if(ridge){
    const bend={x:LINKS.north.x,y:Math.min(from.y,-345)};
    if(next.y<=bend.y && clear(from,bend) && clear(bend,next))line.unshift(bend);
  }
  // Keep the approach perpendicular to the southern lip of the court.
  // Otherwise eight-way movement rounds away the last horizontal step.
  const southLip=-815-PLAYER_RADIUS;
  if(from.y>=southLip-100 && from.y<=southLip && next.y>southLip &&
    (from.x<255+PLAYER_RADIUS || from.x>351-PLAYER_RADIUS)){
    const bend={x:LINKS.north.x,y:from.y};
    if(clear(from,bend) && clear(bend,next))line.unshift(bend);
  }
  const point=line[0];
  let length=distance(from,line[0]);
  for(let i=1;i<line.length;i++)length+=distance(line[i-1],line[i]);
  length+=distance(line.at(-1),goal);
  const meters=Math.ceil(length/10);
  const route={point,destination,path:line,meters,
    hint:ridge && point!==next ? '가운데 숲길에 합류해 북쪽 시계탑으로 이동' :
      point!==next && point.x!==from.x ? (point.x<from.x?'서쪽':'동쪽')+'으로 이동해 숲길 입구에 맞추기' :
      point!==next ? (point.y<from.y?'북쪽':'남쪽')+'으로 조금 이동해 통로에 맞추기' :
      '길을 따라 '+(destination.name??'표시된 지점')+'까지 · 약 '+meters+'m'};
  // The small tracker already names the destination. Keep turns on both maps.
  if (point === next && destination.name) route.distanceHint='남은 거리 약 '+meters+'m';
  cache.set(game,{from:{x:from.x,y:from.y},goal:{x:goal.x,y:goal.y},route});
  return route;
}
