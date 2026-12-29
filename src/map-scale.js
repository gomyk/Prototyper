// Route distances use 10 world units per metre. The ruler measures straight lines.
export function mapScale(pixelsPerUnit, width) {
  const max = Math.min(100,width*.22);
  const meters = [500,250,200,100,50,25,20,10,5,2,1].find(m=>m*10*pixelsPerUnit<=max);
  if(!meters || !(pixelsPerUnit>0)) return null;
  return {meters,length:meters*10*pixelsPerUnit};
}

// This layer sits behind the surveyed ground, never over the playable roads.
export function chartPaper(ctx,w,h,bounds,open,detail) {
  ctx.fillStyle=open?'#123033':'#24252a';
  ctx.fillRect(0,0,w,h);
  if (detail) return;
  const scale=w/bounds.width;
  const step=1000*scale;
  if(step<10) return;
  ctx.save();
  ctx.strokeStyle=open?'#b1d6c627':'#c9c7bd23';
  ctx.lineWidth=.65;
  ctx.beginPath();
  for(let x=(-bounds.x*scale)%step;x<w;x+=step){
    ctx.moveTo(x,0);ctx.lineTo(x,h);
  }
  for(let y=(-bounds.y*scale)%step;y<h;y+=step){
    ctx.moveTo(0,y);ctx.lineTo(w,y);
  }
  ctx.stroke();
  if (open) {
    // A fixed north arrow sits in the uncharted northeast of the overview.
    const r=Math.min(34,h*.087,w*.09);
    ctx.translate(w-r-14,r+23);
    ctx.strokeStyle='#e2c391b3';
    ctx.lineWidth=1;
    ctx.beginPath();ctx.arc(0,0,r*.79,0,Math.PI*2);ctx.stroke();
    for(let i=0;i<16;i++) {
      ctx.beginPath();ctx.moveTo(0,-r*.72);ctx.lineTo(0,-r*.86);ctx.stroke();
      if(i%4===0) {
        for(const side of [-1,1]) {
          ctx.fillStyle=i===0?(side<0?'#ffd38a':'#ae7137'):(side<0?'#b4bdab':'#60827b');
          ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(side*r*.18,-r*.18);
          ctx.lineTo(0,-r);ctx.closePath();ctx.fill();
        }
      }
      ctx.rotate(Math.PI/8);
    }
    ctx.textAlign='center';ctx.textBaseline='bottom';
    ctx.font='bold 12px Georgia,serif';ctx.fillStyle='#ffdc9b';ctx.fillText('N',0,-r-1);
  }
  ctx.restore();
}

export function drawRuler(ctx,width,height,scale,obstacles) {
  const bar=mapScale(scale,width);
  if(!bar || height<90)return;
  const w=Math.max(40,bar.length)+12,h=27;
  const corners=[[7,height-h-7],[width-w-7,height-h-7],[7,7]];
  const corner=corners.find(([x,y])=>!obstacles.some(o=>
    Math.abs(o.x-x-w/2)<w/2+(o.radius??o.width/2)+3 &&
    Math.abs(o.y-y-h/2)<h/2+(o.radius??10)+3));
  if(!corner)return;
  ctx.save();
  ctx.translate(...corner);
  ctx.fillStyle='#081a22d9';ctx.beginPath();ctx.roundRect(0,0,w,h,3);ctx.fill();
  ctx.fillStyle='#fff0c6';ctx.font='600 11px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(bar.meters+' m',w/2,9);
  ctx.translate((w-bar.length)/2,20);
  ctx.fillRect(0,0,bar.length,1.5);
  for(const x of [0,bar.length/2,bar.length])ctx.fillRect(x-.65,-4,1.3,5);
  ctx.restore();
}
