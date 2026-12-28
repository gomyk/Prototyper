// Local x faces the target. Both ends taper so a short cut still reads at 1×.
function blade(ctx,x,y,tilt,length,bend,width,rim) {
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(tilt);
  ctx.beginPath();
  ctx.moveTo(0,-length);
  ctx.quadraticCurveTo(bend,0,0,length);
  ctx.quadraticCurveTo(bend-width*2,0,0,-length);
  ctx.strokeStyle='#382c31';
  ctx.lineWidth=1.4;
  ctx.stroke();
  ctx.fillStyle=rim;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0,-length);
  ctx.quadraticCurveTo(bend,0,0,length);
  ctx.strokeStyle='#fffaf0';
  ctx.lineWidth=1;
  ctx.stroke();
  ctx.restore();
}

export function drawSlash(ctx,effect,progress,reduced) {
  const dx=effect.tx-effect.x,dy=effect.ty-effect.y;
  const p=reduced ? .35 : progress;
  ctx.translate(effect.tx,effect.ty-25);
  ctx.rotate(Math.atan2(dy,dx));
  ctx.translate(-Math.min(Math.hypot(dx,dy)*.24,10),0);
  ctx.globalAlpha*=Math.min(1,(1-progress)*1.7);
  if(effect.missed){
    ctx.globalAlpha*=.48;
    blade(ctx,-5,-14+p*6,.7,10,6,1.2,'#aca59b');
    return;
  }
  if(reduced)ctx.scale(.8,.8);
  const sweep=(p-.3)*16;
  if(effect.role==='beast'){
    for(let i=-1;i<=1;i++)blade(ctx,i*5,sweep+i*2,-.64,17-Math.abs(i)*3,9,2.4,'#e6ad65');
  }else if(effect.role==='rogue'){
    blade(ctx,0,sweep,-.84,20,8,2.7,'#a5c9d9');
    if(p>.15)blade(ctx,2,3-sweep,.92,17,6,2.1,'#c7e1ea');
  }else{
    blade(ctx,-5,sweep,-.3+p*.45,23,23,6,'#efcf8e');
    blade(ctx,4,sweep-2,-.3+p*.45,16,13,1.5,'#f5dfb3');
  }
}
