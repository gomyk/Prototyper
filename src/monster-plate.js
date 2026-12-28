const iron={rim:'#92847a',base:'#251f26',ink:'#f5efe6',health:'#c6bbad',glint:'#f2e7d7'};
const brass={rim:'#f0c780',base:'#30202a',ink:'#fff7db',health:'#b54b40',glint:'#ff9974'};
const elite={rim:'#ff9870',base:'#431d27',ink:'#ffebc6',health:'#c63c39',glint:'#ffb65d'};

export function plateStyle(selected,boss){
  return boss?elite:selected?brass:iron;
}

// The caller translates the text centre to a physical pixel before drawing.
export function monsterTitle(ctx,text,style){
  const half=Math.ceil(ctx.measureText(text).width/2)+8;
  const bevel=(x,y,fill)=>{
    ctx.fillStyle=fill;
    ctx.beginPath();
    ctx.moveTo(-x+4,-y);
    ctx.lineTo(x-4,-y);
    ctx.lineTo(x,-y+4);
    ctx.lineTo(x,y-4);
    ctx.lineTo(x-4,y);
    ctx.lineTo(-x+4,y);
    ctx.lineTo(-x,y-4);
    ctx.lineTo(-x,-y+4);
    ctx.closePath();
    ctx.fill();
  };
  bevel(half,9,style.rim);
  bevel(half-1,8,style.base);
  if(style!==iron){
    ctx.fillStyle=style.rim;
    for(const side of [-1,1]){
      const x=side*(half-4);
      if(style===elite){
        ctx.beginPath();
        ctx.moveTo(x,-4);ctx.lineTo(x+2.5,0);
        ctx.lineTo(x,4);ctx.lineTo(x-2.5,0);
        ctx.fill();
      }else ctx.fillRect(x-1,-2,2,4);
    }
  }
  ctx.textBaseline='middle';
  ctx.textAlign='center';
  ctx.fillStyle=style.ink;
  ctx.fillText(text,0,0);
}

export function healthPixels(scale,life){
  const width=Math.max(1,Math.round(40*scale));
  const fill=life<=0?0:Math.max(1,Math.round(width*Math.min(life,1)));
  return {width,fill};
}

// Snap dimensions as well as position. Rounding both ends independently
// used to add or remove a whole row while a wolf ran across the screen.
export function monsterHealth(ctx,x,y,life,style){
  const t=ctx.getTransform();
  const {width,fill}=healthPixels(t.a,life);
  const height=Math.max(2,Math.round(3*t.d));
  const edge=Math.max(1,Math.round(t.d));
  ctx.save();
  ctx.setTransform(1,0,0,1,Math.round(t.a*x+t.e-width/2),Math.round(t.d*y+t.f));
  if(style!==iron){
    ctx.fillStyle=style.rim;
    ctx.fillRect(-2*edge,-2*edge,width+4*edge,height+4*edge);
  }
  ctx.fillStyle='#211821';
  ctx.fillRect(-edge,-edge,width+2*edge,height+2*edge);
  ctx.fillStyle=style.health;
  ctx.fillRect(0,0,fill,height);
  ctx.fillStyle=style.glint;
  ctx.fillRect(0,0,fill,edge);
  ctx.restore();
}
