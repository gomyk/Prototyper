// Damage and the telegraph use exactly the same fixed world-space radii.
export const INCANTATIONS = {
  frost: {name:'서리 낙인', cast:1.85, recovery:7, reach:210, radius:54, inner:0, power:1.6,
    color:'#8ccfff',hint:'푸른 원에서 벗어나기',sound:'spell'},
  crack: {name:'뿌리 지진', cast:2.25, recovery:8, reach:135, radius:148, inner:48, power:1.45,
    color:'#ff9a54',hint:'가까이 파고들거나 고리 밖으로',sound:'skill-roar'},
  bloom: {name:'생명의 꽃가루', cast:2, recovery:10, reach:202, radius:148, inner:0,
    color:'#99f293',hint:'회복하기 전에 시전 끊기',sound:'skill-salve'},
};
export function beginSpell(game,m,range){
  const spec=INCANTATIONS[m.spell];
  if(!spec||m.spellWait>0||m.windup>0||m.cooldown>0||range>spec.reach)return false;
  if(m.spell==='bloom'&&!game.monsters.some(o=>o.health>0&&o.pack===m.pack&&o.health<o.hp*.80&&
    Math.hypot(m.x-o.x,m.y-o.y)<=spec.radius))return false;
  const aim=m.spell==='frost'?game.player:m;
  m.casting={...spec,key:m.spell,x:aim.x,y:aim.y,remaining:spec.cast};
  game.soundEvents.push('spell');
  return true;
}
export function inSpell(c,p) {
  const d=Math.hypot(p.x-c.x,p.y-c.y);
  return d<=c.radius && d>=c.inner;
}
export function interruptSpell(m) {
  if(!m?.casting)return false;
  m.spellWait=m.casting.recovery;
  m.casting=null;
  m.pose=null;
  m.cooldown=1.15;
  return true;
}

const TAU=Math.PI*2;
export function drawWarning(ctx,c,reduced=false){
  const t=1-c.remaining/c.cast;
  ctx.save();
  ctx.translate(c.x,c.y);
  ctx.fillStyle=c.color;
  ctx.strokeStyle=c.color;
  ctx.beginPath();ctx.arc(0,0,c.radius,0,TAU);
  if(c.inner){ctx.moveTo(c.inner,0);ctx.arc(0,0,c.inner,0,TAU);}
  ctx.globalAlpha=reduced ? .23 : .14+.16*t;
  ctx.fill('evenodd');
  ctx.globalAlpha=.93;
  ctx.lineWidth=2;
  ctx.setLineDash([6,4]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineWidth=3;
  ctx.beginPath();ctx.arc(0,0,c.radius-3,-TAU/4,-TAU/4+TAU*t);ctx.stroke();
  const n=c.key==='frost'?6:8;
  for(let i=0;i<n;i++){
    ctx.rotate(TAU/n);
    const x=c.inner+(c.radius-c.inner)*(reduced ? .68 : .4+.36*t);
    ctx.beginPath();ctx.moveTo(x-7,-4);ctx.lineTo(x+3,0);ctx.lineTo(x-7,4);
    ctx.lineWidth=1.8;ctx.stroke();
  }
  ctx.restore();
}
export function drawIncantation(ctx,c,x,y){
  ctx.save();
  ctx.font='bold 11px "Malgun Gothic", sans-serif';
  ctx.textAlign='center';ctx.textBaseline='middle';
  const name=c.name+' '+c.remaining.toFixed(1)+'초';
  const w=Math.max(104,Math.ceil(ctx.measureText(name).width+14));
  ctx.fillStyle='#16171eee';ctx.fillRect(x-w/2,y-11,w,23);
  ctx.fillStyle=c.color;ctx.fillRect(x-w/2+2,y+7,(w-4)*(1-c.remaining/c.cast),3);
  ctx.fillText(name,x,y-1);
  ctx.restore();
}
