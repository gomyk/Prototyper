// The last part of the flight is reserved for contact with the target.
export const contactPhase=.86;
const handHeight={hunter:35,herbalist:40,priest:49};

export function boltPath(e,progress){
  const t=Math.min(1,progress/contactPhase);
  const dx=e.tx-e.x,dy=e.ty-e.y;
  const length=Math.hypot(dx,dy);
  const start=Math.min(21,length*.27);
  const offset=start*Math.sign(dx)*Math.min(1,Math.abs(dx)/35);
  const height=handHeight[e.role]??24;
  const vx=dx-offset,vy=dy+height-26;
  return {x:e.x+offset+vx*t,y:e.y-height+vy*t,angle:Math.atan2(vy,vx),
    scale:Math.min(1,Math.max(.5,length/60))};
}

export function drawBolt(ctx,e,progress,reduced){
  if(progress>=contactPhase)return;
  const {x,y,angle,scale}=boltPath(e,progress);
  ctx.translate(x,y);
  ctx.rotate(angle);
  ctx.scale(scale,scale);
  ctx.globalAlpha=1;
  const ink='#302933';
  if(e.role==='hunter'){
    ctx.fillStyle=ink;
    ctx.fillRect(-21,-1.5,21,3);
    for(let i=0;i<3;i++){
      const side=4-i;
      ctx.fillRect(-7+2*i,-side,3,side*2);
      ctx.fillRect(-22+2*i,-side,4,side*2);
    }
    ctx.fillStyle='#fff1c4';
    ctx.fillRect(-21,-.5,21,1);
    for(let i=0;i<3;i++){
      const side=3-i;
      ctx.fillRect(-6+2*i,-side,2,side*2);
      ctx.fillRect(-21+2*i,-side,2,side*2);
    }
  }else if(e.role==='herbalist'){
    ctx.fillStyle=ink;
    ctx.fillRect(-12,-2,11,4);
    ctx.fillRect(-14,-5,5,4);
    ctx.fillRect(-10,1,5,4);
    ctx.fillStyle='#b9dc91';
    ctx.fillRect(-13,-4,3,3);
    ctx.fillRect(-9,1,3,3);
    ctx.fillStyle='#f3ffce';
    ctx.fillRect(-10,-1,10,2);
  }else{
    ctx.fillStyle=ink;
    ctx.fillRect(-7,-6,4,12);
    ctx.fillRect(-10,-2,10,4);
    ctx.fillStyle='#fff8df';
    ctx.fillRect(-6,-5,2,10);
    ctx.fillRect(-10,-1,10,2);
    ctx.fillStyle='#ffe184';
    ctx.fillRect(-7,-2,4,4);
    if(!reduced){
      ctx.fillRect(-14,-2,2,2);
      ctx.fillRect(-17,1,2,2);
    }
  }
}

// Only landed ranged basics share a live endpoint. Freeze it at first contact.
export function trackFlight(spark){
  const {target,bolt}=spark.flight;
  if(target.health>0){
    spark.tx=bolt.tx=target.x;
    spark.ty=bolt.ty=target.y;
  }
  if(spark.life<=spark.duration || target.health<=0)spark.flight=null;
}
