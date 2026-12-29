// The same position is used for drawing and hit testing. Leave the right
// edge free for the equipment badge when both rewards share a body.
export function dropMarker(drop, player, hasGear) {
  const side = hasGear || drop.x <= player.x ? -1 : 1;
  let x = drop.x+side*18;
  const y = drop.y-14;
  if (y > player.y-84 && y < player.y-20 && Math.abs(x-player.x)<31) {
    x = player.x+side*31;
  }
  return {x,y};
}

export function markerHit(point, marker) {
  return Math.abs(point.x-marker.x)<=12 && Math.abs(point.y-marker.y)<=12;
}
