import { WORLD, STARTER_MAP } from './world.js';
import { WIDE } from './lands.js';

function smooth(value) {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}

export function overviewBounds(player, open, local) {
  if(!local) {
    const y=open?WORLD.top:-190;
    return {x:WORLD.x,y,width:WORLD.width,height:WORLD.bottom-y};
  }
  // A fixed scale prevents the player from becoming a dot on a giant map.
  const width = 1180 - 300*smooth((220-player.y)/510);
  return { x:player.x-width*.5, y:player.y-width*.295, width, height:width*.59 };
}

export function travelFocus(width,height){
  if(width<height)return {x:width*.39,y:height*.49};
  const clearance=24*smooth((460-height)/140);
  return {x:width*.49,y:height*.54-clearance};
}

// Use a separate translation for the hero so terrain snapping never
// rounds the foot position a second time. Retain deliberate impact shake.
export function heroOffset(player,t,focus,shift,rx,ry){
  return {
    x:(Math.round((focus.x+shift.x)*rx)-t.e)/t.a-player.x,
    y:(Math.round((focus.y+shift.y)*ry)-t.f)/t.d-player.y,
  };
}

export function travelCamera(player, width, height, open, ratioX = 1, ratioY = ratioX) {
  const north = open ? smooth((210 - player.y) / 440) * smooth((910 - player.x) / 320) *
    (1-smooth((-player.y-490)/530)) : 0;
  const zoom = Math.max(0.60, width / (1100 - 320 * north), height / STARTER_MAP.height);
  const focus=travelFocus(width,height);
  const x=player.x-focus.x/zoom;
  const y=player.y-focus.y/zoom;
  // Round the final translation, not the position in world units.
  const sx = zoom * ratioX, sy = zoom * ratioY;
  return { x:Math.round(x*sx)/sx, y:Math.round(y*sy)/sy, zoom };
}

export function detailBounds(player,open,aspect) {
  const width=Math.max(820,520*aspect),height=width/aspect;
  return { x:player.x-width*.5, y:player.y-height*.5, width,height };
}

// Keep the direction of an offscreen waypoint even at the edge of the map.
export function edgeWaypoint(from,to,width,height){
  const dx=to.x-from.x,dy=to.y-from.y;
  const tx=dx>0?(width-14-from.x)/dx:dx<0?(14-from.x)/dx:Infinity;
  const ty=dy>0?(height-14-from.y)/dy:dy<0?(14-from.y)/dy:Infinity;
  const k=Math.max(0,Math.min(1,tx,ty));
  return {x:from.x+dx*k,y:from.y+dy*k};
}
