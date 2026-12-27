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
