// Icons own their position. Try adjacent label boxes and omit a secondary
// name if all candidates cover an icon or spill off the edge.
export function mapLabels(width,height,names,icons) {
  const placed=[];
  for(const entry of names) {
    const {x,y,width:w,side=0}=entry;
    if(x<0||y<0||x>width||y>height)continue;
    const dx=w/2+15;
    const offsets=side?[[0,side*18],[0,-side*18]]:[[0,0]];
    offsets.push([dx,0],[-dx,0],[-dx,18],[dx,18],[-dx,-18],[dx,-18]);
    for (const [ox,oy] of offsets) {
      const cx=x+ox;
      const cy=Math.max(11,Math.min(height-11,y+oy));
      if(cx<w/2+2||cx>width-w/2-2)continue;
      const overlaps=icons.some(icon=>Math.abs(icon.x-cx)<w/2+icon.radius+1 &&
        Math.abs(icon.y-cy)<10+icon.radius);
      if(overlaps||placed.some(box=>Math.abs(box.x-cx)<(w+box.width)/2+3 && Math.abs(box.y-cy)<21))continue;
      placed.push({...entry,x:cx,y:cy});
      break;
    }
  }
  return placed;
}
