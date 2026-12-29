// Icons own their position. Try adjacent label boxes and omit a secondary
// name if all candidates cover an icon or spill off the edge.
export function mapLabels(width,height,names,icons) {
  const placed=[];
  for(const entry of names) {
    const {x,y,width:w,side=0}=entry;
    if(x<0||y<0||x>width||y>height)continue;
    const dx=w/2+15;
    const offsets=side?[[0,side*18],[0,-side*18]]:[[0,0]];
    // A regional title may sit just above or below its centre. A shop
    // name must stay beside its icon, especially near the village gate.
    if (entry.region) offsets.push([0,-24],[0,24],[0,-35],[0,35]);
    offsets.push([dx,0],[-dx,0],[-dx,18],[dx,18],[-dx,-18],[dx,-18]);
    for (const [ox,oy] of offsets) {
      const cx=x+ox;
      const cy=Math.max(11,Math.min(height-11,y+oy));
      if(cx<w/2+2||cx>width-w/2-2)continue;
      const overlaps=icons.some(icon=>Math.abs(icon.x-cx)<w/2+icon.radius+1 &&
        Math.abs(icon.y-cy)<10+icon.radius);
      if(overlaps||placed.some(box=>Math.abs(box.x-cx)<(w+box.width)/2+3 && Math.abs(box.y-cy)<21))continue;
      placed.push({...entry,x:cx,y:cy});
      break;
    }
  }
  return placed;
}

// Keep each name near its own health bar. Try the nearest free horizontal
// gap before letting a secondary name cover an action icon or the HUD.
export function nameplateX(x, y, width, height, obstacles, priority, reach=width/2) {
  const half = width / 2;
  const blocked = obstacles.filter(b => y + height/2 > b.top && y - height/2 < b.bottom);
  const candidates = [x];
  for (const b of blocked) candidates.push(b.left - half, b.right + half);
  candidates.sort((a,b) => Math.abs(a-x) - Math.abs(b-x));
  for (const center of candidates) {
    if (Math.abs(center-x) > reach) break;
    if (blocked.every(b => center+half <= b.left || center-half >= b.right)) return center;
  }
  return priority ? x : null;
}

// Keep cast text and the monster name together. Search the next row away
// from the health bar before giving up space to another priority plate.
export function placeMonsterLabel(x,y,width,scale,obstacles,{below,casting,priority}) {
  const direction=below?1:-1;
  const height=(casting?48:20)*scale;
  const center=y+(casting?14*scale*direction:0);
  for(let row=0;row<=(priority?3:1);row++){
    const cy=center+direction*row*22*scale;
    const cx=nameplateX(x,cy,width,height,obstacles,false);
    if(cx===null)continue;
    const box={left:cx-width/2,right:cx+width/2,top:cy-height/2,bottom:cy+height/2};
    obstacles.push(box);
    return {x:cx,y:cy-(casting?14*scale*direction:0),castY:cy+direction*11*scale};
  }
  return null;
}

// HUD rectangles are CSS pixels. Nameplates follow the shaken world camera.
export function hudBox(rect,camera) {
  if(!rect.width || !rect.height)return null;
  const {x,y,left,top,zoom}=camera;
  return {
    left:x+(rect.left-left-3)/zoom, right:x+(rect.right-left+3)/zoom,
    top:y+(rect.top-top-3)/zoom, bottom:y+(rect.bottom-top+3)/zoom,
  };
}

export function plateBelow(monster,above,hud) {
  return hud.some(box=>above < box.bottom+32 && monster.y>=box.bottom-4 &&
    monster.x+28>box.left && monster.x-45<box.right);
}

export function faceBounds(player,height){
  return {left:player.x-18,right:player.x+18,top:player.y-height-3,bottom:player.y-height*.48};
}

// Prefer the normal side unless the bar or the attached quest icon crosses
// the hero's face. Keep the name and the cast on the same side as the bar.
export function monsterBar(monster,above,hud,face,marked){
  const lower=monster.y+18;
  const left=monster.x-(marked?45:24),right=monster.x+24;
  const hits=(y,box)=>left<box.right && right>box.left &&
    y-(marked?10:4)<box.bottom && y+(marked?14:7)>box.top;
  let below=plateBelow(monster,above,hud);
  if(hits(below?lower:above,face)){
    const other=below?above:lower;
    if(!hits(other,face) && !hud.some(box=>hits(other,box)))below=!below;
  }
  return {below,barY:below?lower:above};
}

// A second attacker can share the first attacker's preferred side. Keep its
// icon, life and name together and put the whole group on a free row.
export function reserveMonsterBar(monster,above,hud,face,marked,bars){
  const preferred=monsterBar(monster,above,hud,face,marked);
  const left=monster.x-(marked?45:24),right=monster.x+24;
  const ascent=marked?10:4,descent=marked?14:7;
  const hits=(y,b)=>left<b.right && right>b.left && y-ascent<b.bottom && y+descent>b.top;
  const reserve=(below,barY)=>{
    bars.push({left,right,top:barY-ascent,bottom:barY+descent});
    return {below,barY};
  };
  if(!hits(preferred.barY,face) && !bars.some(b=>hits(preferred.barY,b)))return reserve(preferred.below,preferred.barY);
  const top=hits(above,face)?face.top-descent-9:above;
  const bottom=monster.y+18;
  const free=y=>!hits(y,face) && !bars.some(b=>hits(y,b)) && !hud.some(b=>hits(y,b));
  for(let i=0;i<3;i++){
    const shift=i*(ascent+descent+2);
    if(free(top-shift))return reserve(false,top-shift);
    if(free(bottom+shift))return reserve(true,bottom+shift);
  }
  return reserve(preferred.below,preferred.barY);
}

// When a HUD panel blocks the casting side, use the nearest free space
// along the opposite edge or either flank. Keep offscreen casters offscreen.
export function fitCast(monster,head,width,spellWidth,scale,obstacles,view){
  const {x,y}=monster;
  if(x<view.left || x>view.right || y<view.top || head>view.bottom)return null;
  const body={left:x-35,right:x+35,top:head,bottom:y+8};
  const avoid=[...obstacles,body];
  const mid=(head+y)/2;
  for(const compact of [false,true]){
    const w=compact?spellWidth:width;
    const h=(compact?26:48)*scale;
    const rows=[body.bottom+h/2,head-h/2,mid];
    for(const b of avoid){
      if(b.right<x-w || b.left>x+w)continue;
      if(Number.isFinite(b.bottom))rows.push(b.bottom+h/2);
      if(Number.isFinite(b.top))rows.push(b.top-h/2);
    }
    rows.sort((a,b)=>Math.abs(a-mid)-Math.abs(b-mid));
    for(const cy of rows){
      if(Math.abs(cy-mid)>130*scale || cy-h/2<view.top || cy+h/2>view.bottom)continue;
      const cx=nameplateX(x,cy,w,h,avoid,false,w/2+45*scale);
      if(cx===null)continue;
      obstacles.push({left:cx-w/2,right:cx+w/2,top:cy-h/2,bottom:cy+h/2});
      const side=cy>mid?1:-1;
      return {x:cx,y:cy-side*14*scale,castY:compact?cy:cy+side*11*scale,compact};
    }
  }
  return null;
}

// A dotted trail already points to its first bend. Keep the only pin if
// there is no final destination on this map (e.g. the forest crossing).
export function routePins(markers,visible=()=>true) {
  return markers.filter(marker => !(marker.path?.length && marker.active && marker.tracked &&
    marker.action === 'travel' && markers.some(other => other !== marker && other.id === marker.id && visible(other.point))));
}
