import {arrivalLines} from './arrival.js';

// A quick return to Moa can overlap the two camera transitions.
export function childPose(game,place){
  const opening=game.arrival!==undefined?1:game.arrivalZoom||0;
  const talk=game.talkChild && game.talkPlace==='caretaker' ? game.talkZoom||0 : 0;
  if(!opening && !talk)return null;
  const alpha=Math.min(1,opening+talk);
  const t=talk/alpha;
  const {player}=game;
  return {
    x:427+((place.x+player.x)/2-427)*t,
    y:565+((place.y+player.y)/2+9-565)*t,
    facing:{x:t>.5 && player.x<place.x?-1:1,y:0},
    alpha
  };
}

// Coordinates match the temporary close-up blocking in drawWorld.
export function speakingFace(game,place,offset,actorHeight,vertical=0){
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
    const child=childPose(game,place);
    if(!child)return null;
    ({x,y}=child);
  }else if(who==='player'){
    actor=player.classId;
    x=player.x+offset;
    y=player.y+vertical;
  }else{
    if(intro)actor='caretaker';
    x-=offset;
    y-=vertical;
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

// The route sample hangs from the lower corner of Naru's folded drawing.
export function threadCue(game){
  if(game.arrival!==undefined){
    if(game.arrival<5)return null;
    return game.arrival===5?'loose':'knots';
  }
  return game.tailThread && game.talkChild && game.talkPlace==='caretaker'?'tail':null;
}

export function drawThread(ctx,child,cue){
  if(!cue)return;
  ctx.save();
  ctx.translate(child.x,child.y);
  if(child.facing.x<0)ctx.scale(-1,1);
  ctx.lineCap='round';
  ctx.beginPath();
  ctx.moveTo(8,-19);
  if(cue==='tail'){
    ctx.bezierCurveTo(7,-10,16,-10,14,-16);
    ctx.quadraticCurveTo(12,-18,11,-15);
  }else{
    ctx.bezierCurveTo(12,-17,8,-13,11,-10);
    ctx.lineTo(12,-7);
  }
  ctx.lineWidth=2.2;
  ctx.strokeStyle='#211f22';
  ctx.stroke();
  ctx.lineWidth=1;
  ctx.strokeStyle='#f6f4ee';
  ctx.stroke();
  if(cue==='knots'){
    for(const [x,y] of [[10,-14],[11,-10]]){
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(-.52);
      ctx.fillStyle='#232125';
      ctx.fillRect(-1.8,-1.4,3.6,2.8);
      ctx.fillStyle='#e4e1de';
      ctx.fillRect(-1.1,-.6,2.2,1.2);
      ctx.restore();
    }
  }
  ctx.restore();
}

// Keep the foreground of Naru's close-ups clear of unrelated villagers.
export function villagerOpacity(game,id){
  if(id==='caretaker')return 1;
  const report=game.talkChild && game.talkPlace==='caretaker' ? game.talkZoom : 0;
  const zoom=Math.max(game.arrivalZoom||0,report||0);
  return 1-zoom*zoom*(3-2*zoom);
}
