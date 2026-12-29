// Prop anchors are relative to the clear spot in front of the hive.
// Keep the bottle and saucer inside the same interaction radius as the hive.
const dish={x:-53,y:-9};
const bottle={x:-24,y:-14};
export function hitsDish(point,site){
  const dx=point.x-site.x,dy=point.y-site.y;
  return dx>=dish.x-24 && dx<=bottle.x+16 && dy>=bottle.y-36 && dy<=dish.y+8;
}

export function waterState(game,still){
  const filled=['report','done'].includes(game.quests.apiary);
  const age=game.time-(game.wateredAt??-Infinity);
  const landing=filled && !still ? Math.min(1,Math.max(0,age/1.35)):1;
  return {filled,landing};
}

let sheet;
export function hiveScene(ctx,view,site,actors,game,lit,still){
  const {x,y}=site;
  if(view.right<x-180||view.left>x+90||view.bottom<y-165||view.top>y+50)return;
  if(!sheet){
    sheet=new Image();
    sheet.src='/src/art/hive-dish.webp';
  }
  if(!sheet.complete||!sheet.naturalWidth)return;
  const {filled,landing}=waterState(game,still);
  const t=still?0:game.time;
  const draw=(anchor,paint)=>actors.push({y:y+anchor.y,draw(){
    ctx.save();
    ctx.translate(x+anchor.x,y+anchor.y);
    ctx.imageSmoothingEnabled=true;
    ctx.imageSmoothingQuality='high';
    if(!lit)ctx.filter='grayscale(1)';
    paint();
    ctx.restore();
  }});
  function shade(w){
    ctx.beginPath();
    ctx.ellipse(1,-2,w,4,0,0,Math.PI*2);
    ctx.fillStyle='#251d13a8';
    ctx.fill();
  }
  function bee(dx,dy,flip){
    ctx.save();
    ctx.translate(dx,dy);
    if(flip)ctx.scale(-1,1);
    ctx.drawImage(sheet,1375,242,384,361,-6,-6,12,11);
    ctx.restore();
  }
  draw(bottle,()=>{
    shade(10);
    ctx.drawImage(sheet,978,178,344,510,-10,-29,20,30);
  });
  draw(dish,()=>{
    shade(20);
    ctx.drawImage(sheet,filled?463:12,288,filled?482:446,380,-20,-29,40,31);
    if(!filled)return;
    if(landing<1){
      ctx.beginPath();
      ctx.ellipse(-2,-14,3+9*landing,2+4*landing,0,0,Math.PI*2);
      ctx.strokeStyle='rgba(255,255,255,'+(1-landing)+')';
      ctx.stroke();
    }
    const away=(1-landing)**2;
    bee(7-23*away,-17-49*away+Math.sin(12*t)*away,true);
    bee(-18+11*Math.sin(t*1.7),-36+5*Math.cos(t*2.8),Math.cos(t*1.7)>0);
  });
}
