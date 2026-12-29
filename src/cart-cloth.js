// The bakery map stays in the journal after Naru explains the bend.
import {HUNT_GOAL} from './rules.js';

export function clothStage(count,reported){
  const stitches=reported?HUNT_GOAL:Math.max(0,Math.min(HUNT_GOAL,Math.floor(count)));
  const caption=reported?'잠든 개를 빙 돌아가는 길':
    stitches===HUNT_GOAL?'빵집까지 그린 길':
    stitches>=HUNT_GOAL/2?'다리 건너 빵집 가는 길':
    stitches?'동문에서 출발하는 길':'나루의 길 그림';
  return {stitches,caption};
}

export function cartCloth(count,reported=false){
  const {stitches,caption}=clothStage(count,reported);
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.classList.add('naru-cloth');
  svg.setAttribute('role','img');
  svg.setAttribute('aria-label',caption+' · 장작 '+stitches+' / '+HUNT_GOAL);
  svg.setAttribute('viewBox','0 0 320 98');
  const path=(d,stroke,width=2,fill='none',dash='')=>{
    const line=document.createElementNS(svg.namespaceURI,'path');
    line.setAttribute('d',d);
    line.setAttribute('fill',fill);
    line.setAttribute('stroke',stroke);
    line.setAttribute('stroke-width',width);
    if(dash)line.setAttribute('stroke-dasharray',dash);
    svg.append(line);
    return line;
  };
  // Each nested viewport clips one quarter of a single transparent atlas.
  function stamp(name,col,row,x,y,size){
    const tile=document.createElementNS(svg.namespaceURI,'svg');
    tile.dataset.stamp=name;
    tile.setAttribute('viewBox',col+' '+row+' 1 1');
    tile.setAttribute('x',x);
    tile.setAttribute('y',y);
    tile.setAttribute('width',size);
    tile.setAttribute('height',size);
    tile.setAttribute('overflow','hidden');
    const image=document.createElementNS(svg.namespaceURI,'image');
    image.setAttribute('href','/src/art/bakery-road.webp');
    image.setAttribute('width',2);
    image.setAttribute('height',2);
    tile.append(image);
    svg.append(tile);
  }
  const thread='#a33c20';
  stamp('bakery',0,0,6,0,73);
  stamp('bridge',1,0,172,13,66);
  stamp('cart',0,1,244,0,72);
  if(reported) stamp('dog',1,1,90,-1,76);
  const bend=' C161 48 179 79 126 79 S87 43 69 53';
  const road='M290 71 C259 95 252 47 232 46 L181 46'+bend+' Q61 64 47 79';
  const guide=path(road,'#826442',2,'none','1 7');
  guide.setAttribute('opacity','.65');
  if(stitches){
    const seam=path(road,thread,4);
    seam.setAttribute('pathLength',HUNT_GOAL);
    seam.setAttribute('stroke-dasharray','0.67 0.33 '.repeat(stitches)+'0 '+HUNT_GOAL);
    if(stitches===HUNT_GOAL) path('M57 80L43 82L45 69',thread,3.5);
  }
  if(reported){
    const tail=path('M160 47 Q157 63 134 64 Q111 67 105 61','#9a4823',2.4);
    tail.classList.add('thread-tail');
    tail.setAttribute('pathLength','1');
    const turn=path('M181 46'+bend,'#f6b550',4.2);
    turn.classList.add('thread-turn');
    turn.setAttribute('pathLength','1');
    turn.setAttribute('opacity','0');
  }
  return svg;
}
