// Skip static map frames, independently of world animation. Navigation
// returns a new path array when a route is recomputed, never mutating it.
export function mapFrame(canvas,local) {
  let previous;
  const reset=()=>{previous=undefined;};
  canvas.addEventListener('contextrestored',reset);
  return function changed(backdrop,player,markers,ratio,damaged) {
    const width=canvas.clientWidth,height=canvas.clientHeight;
    if(!width||!height){ reset(); return false; }
    const next=[backdrop,width,height,ratio,damaged,player.x,player.y];
    if(local) next.push(player.facing.x,player.facing.y);
    else next.push(canvas.dataset.detail);
    for(const m of markers)next.push(m.id,m.action,m.point.x,m.point.y,m.active,m.tracked,m.path);
    if(previous && previous.length===next.length && next.every((value,i)=>value===previous[i]))return false;
    previous=next;
    return true;
  };
}
