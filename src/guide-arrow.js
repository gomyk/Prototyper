// Keep the original bearing even if a villager stands between hero and goal.
// Try the same ray first, then parallel positions to either side.
const offsets = [[0,0],[23,0],[-12,0],[0,20],[0,-20],[0,36],[0,-36],[-12,36],[-12,-36],[0,58],[0,-58],[40,0]];
export function guideArrow(player, target, blocked) {
  const angle = Math.atan2(target.y-player.y,target.x-player.x);
  const dx = Math.cos(angle), dy = Math.sin(angle);
  const normal = 52 + 17*Math.max(0,-dy);
  let radius = normal;
  // When walking up past a face, keep the arrow above the name instead
  // of swapping sides every time the hero crosses the centre of the NPC.
  if (dy < -.75) {
    const x = player.x + normal*dx;
    const y = player.y - 24 + normal*dy;
    for (const box of blocked) {
      if (box.feet === undefined || y < box.top-12 || y > box.feet+12) continue;
      const margin = Math.max(box.left-x, x-box.right, 0);
      const lift = (y-box.top+13)/-dy;
      if (lift<=80 && margin<42) {
        radius = Math.max(radius, normal+lift*Math.min(1,(42-margin)/30));
      }
    }
  }
  let best, least = Infinity;
  for (const [along,side] of offsets) {
    const x = player.x+(radius+along)*dx-side*dy;
    const y = player.y-24+(radius+along)*dy+side*dx;
    let score = 0;
    for (const box of blocked) {
      const w = Math.min(x+12,box.right)-Math.max(x-12,box.left);
      const h = Math.min(y+12,box.bottom)-Math.max(y-12,box.top);
      if (w>0 && h>0) score += w*h;
    }
    if (!score) return {x,y,angle};
    if (score<least) {
      least = score;
      best = {x,y,angle};
    }
  }
  return best;
}
