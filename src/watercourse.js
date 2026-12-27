// Draw only at terrain landmarks. Time comes from the simulation, never
// from a second animation loop or a wall clock that runs while hidden.
const lamps=[[250,-49,11],[328,-49,11],[237,10,9],[247,45,10],[360,24,11],
  [339,104,10],[264,158,11],[317,211,9],[347,233,14]];
const streams=[[149,-40,52],[174,-44,51],[337,-41,42],[379,-37,60],[447,-33,42]];
const cycle=value=>value-Math.floor(value);

function stream(ctx,t,colored){
  ctx.fillStyle=colored?'#c9faf9':'#f3f3f3';
  streams.forEach(([x,y,w],i)=>{
    for(let k=0;k<3;k++){
      const f=cycle(t*(.26+i*.023)+i*.23+k/3);
      const px=Math.round(x+w*f);
      const py=Math.round(y+Math.sin(6*f+i)*2+k*1.5);
      ctx.globalAlpha=.52*Math.sin(f*Math.PI);
      ctx.fillRect(px,py,3+(i+k)%5,1);
      if(k===1)ctx.fillRect(px-3,py+1,2,1);
    }
  });
  for(let i=0;i<9;i++){
    const phase=cycle(t*1.45+i*.381);
    const y=Math.round(phase*23);
    const x=487+(i*7)%18-Math.round(phase*6);
    ctx.globalAlpha=.24+.23*Math.sin(Math.PI*phase);
    ctx.fillRect(x,-66+y,1+i%2,3+i%4);
    const arc=cycle(phase+.25);
    ctx.globalAlpha=.75*(1-arc);
    ctx.fillRect(Math.round(490+(i-5)*arc*3),-39-Math.round(15*arc*(1-arc)),2,2);
  }
}

function light(ctx,t){
  lamps.forEach(([x,y,r],i)=>{
    const pulse=Math.sin(2*t+i)+.4*Math.sin(4*t+2*i);
    ctx.globalAlpha=.43+pulse*.09;
    const glow=ctx.createRadialGradient(x,y,1,x,y,r+pulse);
    glow.addColorStop(0,'#ffdd80');
    glow.addColorStop(.55,'#ffac374f');
    glow.addColorStop(1,'#ff8d2200');
    ctx.fillStyle=glow;
    ctx.fillRect(x-r-2,y-r-2,r*2+4,r*2+4);
  });
}

function blossoms(ctx,t,colored){
  for(let i=0;i<12;i++){
    const f=cycle(t*.16+i*.37);
    const x=1328+(i*97)%316+Math.round(39*f+Math.sin(f*8+i)*9);
    const y=330+(i*73)%90+Math.round(f*133);
    ctx.globalAlpha=.88*Math.sin(f*Math.PI);
    ctx.fillStyle=colored?'#fff9d8':'#ededed';
    ctx.fillRect(x,y,2+Number(Math.cos(f*13+i)>0),2);
    ctx.fillRect(x+2,y-1,1,1);
  }
  for(let i=0;i<2;i++){
    const f=cycle(t*.5+i/2);
    ctx.globalAlpha=.62*(1-f);
    ctx.strokeStyle=colored?'#e7ffff':'#fff';
    ctx.lineWidth=1;
    ctx.beginPath();
    ctx.ellipse(2108,606,2+22*f,1+6*f,0,0,Math.PI*2);
    ctx.stroke();
  }
}

export function watercourse(ctx,game,phase,reduced,wave){
  if(reduced)return;
  const {x,y}=game.player;
  if(y>725 || (x<950 && y < -570))return;
  const t=Math.floor(game.time*12)/12;
  const lit=(px,py)=>phase==='color' && (!wave ||
    Math.hypot(px-wave.x,(py-wave.y)/.76)<wave.radius);
  ctx.save();
  if(x<1050 && y<520){
    stream(ctx,t,lit(482,-40));
    if(lit(292,-54))light(ctx,t);
  }
  if(x>750 && y>0)blossoms(ctx,t,lit(1500,420));
  ctx.restore();
}
