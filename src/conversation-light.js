import {arrivalLines} from './arrival.js';

// Coordinates match the temporary close-up blocking in drawWorld.
export function speakingFace(game,place,offset,actorHeight){
  const {player,arrival,talkChild,talkSpeaker}=game;
  const intro=arrival!==undefined;
  const amount=intro?game.arrivalZoom:game.talkZoom;
  if(!amount || !place || place.kind!=='person')return null;
  const who=intro?arrivalLines[arrival]?.[0]:talkSpeaker;
  if(!who)return null;
  let {x,y}=place;
  let actor=game.talkPlace;
  if(who==='child'){
    if(!intro && !talkChild)return null;
    actor='child';
    x=intro?427:(place.x+player.x)/2;
    y=intro?565:(place.y+player.y)/2+9;
  }else if(who==='player'){
    actor=player.classId;
    x=player.x+offset;
    y=player.y;
  }else{
    if(intro)actor='caretaker';
    x-=offset;
  }
  return {x,y:y-actorHeight(actor)*.74,amount};
}

export function shadeConversation(ctx,face){
  if(!face)return;
  const {x,y,amount}=face;
  ctx.save();
  const {a,d,e,f}=ctx.getTransform();
  const shade=ctx.createRadialGradient(x,y,7,x,y,110);
  shade.addColorStop(0,'rgba(255,255,255,.045)');
  shade.addColorStop(.18,'rgba(25,25,25,0)');
  shade.addColorStop(.55,'rgba(18,18,18,.18)');
  shade.addColorStop(1,'rgba(12,12,12,.33)');
  ctx.globalAlpha=amount;
  ctx.fillStyle=shade;
  ctx.fillRect(-e/a,-f/d,ctx.canvas.width/a,ctx.canvas.height/d);
  ctx.restore();
}

// The opening suspends simulation. Keep the existing canvas until framing changes.
export function openingFrame(game,rect,surface,reduced){
  if(game.arrival===undefined || game.arrivalZoom!==1)return null;
  return [game.arrival,rect.left,rect.top,rect.width,rect.height,
    surface.width,surface.height,reduced].join('/');
}
