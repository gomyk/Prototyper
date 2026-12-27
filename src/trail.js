import { BLOCKERS, PLAYER_RADIUS, blocks, distance } from './world.js';

// Crossings are hand-placed in the actual clear lanes. Routing only steers
// the marker. It never moves the player or advances quest state.
const nodes = [
  [292,-90],[292,-240],[300,-415],[111,-439],[422,-422],[401,-583],
  [292,78],[292,393],[406,404],[401,567],[401,658],[278,577],[201,430],[181,565],
  [620,467],[807,467],[838,394],[842,294],[949,390],[950,289],
  [1210,275],[1430,271],[1584,271],[1650,438],[1850,277],[1935,550],
  [1425,620],[1585,635],[1200,653],[936,690],
].map(([x,y]) => ({x,y}));

// Intersect the segment with the walker's clearance around every wall.
// At rounded corners fall back to the same circular collision used by move().
export function walkableSegment(from, to) {
  const dx = to.x - from.x, dy = to.y - from.y;
  const steps = Math.ceil(Math.hypot(dx,dy) / 3);
  for (const b of BLOCKERS) {
    const x1 = b.x - PLAYER_RADIUS, x2 = b.x + b.width + PLAYER_RADIUS;
    const y1 = b.y - PLAYER_RADIUS, y2 = b.y + b.height + PLAYER_RADIUS;
    if (Math.min(from.x,to.x) >= x2 || Math.max(from.x,to.x) <= x1 ||
        Math.min(from.y,to.y) >= y2 || Math.max(from.y,to.y) <= y1) continue;
    const left = dx ? (x1-from.x)/dx : -Infinity, right = dx ? (x2-from.x)/dx : Infinity;
    const top = dy ? (y1-from.y)/dy : -Infinity, bottom = dy ? (y2-from.y)/dy : Infinity;
    const start = Math.max(0, Math.min(left,right), Math.min(top,bottom));
    const end = Math.min(1, Math.max(left,right), Math.max(top,bottom));
    if (start > end) continue;
    if (end - start > 0.03 || !steps) return false;
    for (let i = Math.floor(start*steps); i <= Math.ceil(end*steps); i++) {
      if (blocks({ x: from.x + dx*i/steps, y: from.y + dy*i/steps })) return false;
    }
  }
  return true;
}

// A joystick can follow the direct segment. Keyboard walking starts on
// the nearest cardinal or diagonal until the angle crosses 22.5 degrees.
// Check that bend as well so a hint does not flicker at a stone corner.
export function clearTurn(from,to) {
  if (!walkableSegment(from,to)) return false;
  const dx=to.x-from.x, dy=to.y-from.y;
  const ax=Math.abs(dx),ay=Math.abs(dy);
  const long=Math.max(ax,ay),short=Math.min(ax,ay);
  if(short<1 || long<8)return true;
  const slope=.42;
  const diagonal=short>long*slope;
  const step=diagonal?(short-long*slope)/(1-slope):long-short/slope;
  if (step<1 || long-step<1) return true;
  const bend={
    x:from.x+(ax>=ay||diagonal ? Math.sign(dx)*step:0),
    y:from.y+(ay>=ax||diagonal ? Math.sign(dy)*step:0),
  };
  return walkableSegment(from,bend) && walkableSegment(bend,to);
}

const links = nodes.map(node => nodes.map(other =>
  node !== other && clearTurn(node, other) ? distance(node, other) : Infinity));

export function detour(from, goal) {
  if (blocks(goal) || clearTurn(from, goal)) return null;
  const costs = nodes.map(node => clearTurn(node,goal) ? distance(node,goal) : Infinity);
  const seen = new Set();
  let best, total = Infinity;
  while (seen.size < nodes.length) {
    let i = -1;
    for (let j=0; j<nodes.length; j++) {
      if (!seen.has(j) && (i<0 || costs[j]<costs[i])) i=j;
    }
    if (costs[i] >= total) break;
    seen.add(i);
    const gap = distance(from,nodes[i]);
    if (gap > 5 && costs[i]+gap < total && clearTurn(from,nodes[i])) {
      total = costs[i]+gap;
      best = nodes[i];
    }
    for (let j=0; j<nodes.length; j++) costs[j]=Math.min(costs[j],costs[i]+links[j][i]);
  }
  return best;
}
