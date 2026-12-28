// Preserve depth order, but let the player's face show through nearby antlers.
export function faceOverlap(player,height,boss,bossHeight){
  if(boss.y<=player.y)return null;
  const x=player.x,y=player.y-height*.73;
  if(Math.abs(boss.x-x)>bossHeight*.6+26 || boss.y-y>bossHeight+28)return null;
  return {x,y};
}

// Preserve just the face before drawing the enemy on the original canvas.
// This keeps all sprite sampling outside the mask identical to normal combat.
export function bossLayer(){
  let layer;
  return (ctx,face,draw)=>{
    const {a,d,e,f}=ctx.getTransform();
    const {x,y}=face;
    const left=Math.floor(a*(x-25)+e),top=Math.floor(d*(y-25)+f);
    const w=Math.ceil(a*50)+2,h=Math.ceil(d*50)+2;
    if(!layer)layer=document.createElement('canvas');
    if(layer.width<w)layer.width=Math.ceil(w/64)*64;
    if(layer.height<h)layer.height=Math.ceil(h/64)*64;
    const g=layer.getContext('2d');
    g.save();
    g.clearRect(0,0,w,h);
    g.drawImage(ctx.canvas,left,top,w,h,0,0,w,h);
    g.setTransform(a,0,0,d,e-left,f-top);
    const cut=g.createRadialGradient(x,y,7,x,y,25);
    cut.addColorStop(0,'rgba(0,0,0,.91)');
    cut.addColorStop(.42,'rgba(0,0,0,.72)');
    cut.addColorStop(1,'rgba(0,0,0,0)');
    g.globalCompositeOperation='destination-in';
    g.fillStyle=cut;
    g.fillRect(x-28,y-28,56,56);
    g.restore();
    draw(ctx);
    ctx.save();
    ctx.resetTransform();
    ctx.drawImage(layer,0,0,w,h,left,top,w,h);
    ctx.restore();
  };
}
