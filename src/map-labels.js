// Icons own their position. Try adjacent label boxes and omit a secondary
// name if all candidates cover an icon or spill off the edge.
export function mapLabels(width,height,names,icons) {
  const placed=[];
  for(const entry of names) {
    const {x,y,width:w,side=0}=entry;
    if(x<0||y<0||x>width||y>height)continue;
    const dx=w/2+15;
    const offsets=side?[[0,side*18],[0,-side*18]]:[[0,0]];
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
export function nameplateX(x, y, width, height, obstacles, priority) {
  const half = width / 2;
  const blocked = obstacles.filter(b => y + height/2 > b.top && y - height/2 < b.bottom);
  const candidates = [x];
  for (const b of blocked) candidates.push(b.left - half, b.right + half);
  candidates.sort((a,b) => Math.abs(a-x) - Math.abs(b-x));
  for (const center of candidates) {
    if (Math.abs(center-x) > half) break;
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
