// Radius and inner radius are used for hit detection only.
export const INCANTATIONS = {
  frost: {name:'서리 낙인', cast:1.85, recovery:7, reach:210, radius:54, inner:0, power:1.6,
    color:'#8ccfff',hint:'시전이 시작된 자리에서 이동하기',sound:'enemy-frost'},
  crack: {name:'뿌리 지진', cast:2.25, recovery:8, reach:135, radius:148, inner:48, power:1.45,
    color:'#ff9a54',hint:'시전자에게 붙거나 멀리 물러나기',sound:'enemy-crack'},
  bloom: {name:'생명의 꽃가루', cast:2, recovery:10, reach:202, radius:148, inner:0,
    color:'#99f293',hint:'회복하기 전에 시전 끊기',sound:'enemy-bloom'},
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

// Ignore floating-point residue at tenths, never announce zero before impact.
export function castTime(remaining){
  const ticks=remaining>0?Math.max(1,Math.ceil(remaining*10-1e-9)):0;
  return (ticks/10).toFixed(1)+'초';
}

export function drawIncantation(ctx,c,x,y,zoom=1){
  ctx.save();
  const t=ctx.getTransform();
  const scale=Math.max(1,1/zoom);
  const sx=t.a*scale,sy=t.d*scale;
  const cx=Math.round(t.a*x+t.e),cy=Math.round(t.d*y+t.f);
  ctx.setTransform(sx,0,0,sy,cx,cy);
  ctx.font='bold 13px "Malgun Gothic", sans-serif';
  ctx.textAlign='center';ctx.textBaseline='middle';
  const name=c.name+' '+castTime(c.remaining);
  const w=Math.max(104,Math.ceil(ctx.measureText(name).width+14));
  const half=Math.round(w*sx/2),inner=half-Math.round(2*sx);
  ctx.resetTransform();
  ctx.fillStyle='#16171eee';
  ctx.fillRect(cx-half,cy-Math.round(11*sy),2*half,Math.round(23*sy));
  ctx.fillStyle=c.color;
  ctx.fillRect(cx-inner,cy+Math.round(7*sy),Math.round(2*inner*(1-c.remaining/c.cast)),Math.round(3*sy));
  ctx.setTransform(sx,0,0,sy,cx,cy-Math.round(sy));
  ctx.fillText(name,0,0);
  ctx.restore();
}
