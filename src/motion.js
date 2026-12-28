export function direction(origin, target) {
  const dx = (target?.x ?? origin.x) - origin.x;
  const dy = (target?.y ?? origin.y) - origin.y;
  const length = Math.hypot(dx, dy);
  return length > 0.5 ? { x: dx / length, y: dy / length } : origin.facing;
}

export function pose(entity, type, target, time, duration = 0.36) {
  const facing = direction(entity, target);
  entity.facing = facing;
  entity.pose = { type, facing, time, duration };
}

export function impact(entity, source, time, duration = 0.22) {
  entity.impact = { facing: direction(source, entity), time, duration };
}

// A ranged hit is already resolved while the visible bolt is still in flight.
export function impactProgress(impact,time){
  if(!impact || time<impact.time)return 1;
  return Math.min(1,(time-impact.time)/impact.duration);
}

// Only the visual pose waits for the arrow. Drops stay immediately lootable.
export function awaitingContact(effects,drop){
  return effects.some(e=>e.life>e.duration && e.fallingId===drop.id && e.fallingId);
}

// Preserve the projected axes and snap only the final screen-space foot point.
export function anchorActor(ctx,x,y){
  const {a,b,c,d,e,f}=ctx.getTransform();
  ctx.setTransform(a,b,c,d,Math.round(a*x+c*y+e),Math.round(b*x+d*y+f));
}
