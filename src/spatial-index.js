// Static rectangular bounds in world units. Return potential matches only,
// leaving exact distance and collision tests to the caller.
export function indexBounds(items,bounds,margin) {
  const cells=new Map();
  const cell=n=>Math.floor(n/192);
  for(const item of items){
    const {left,top,right,bottom}=bounds(item);
    for(let x=cell(left-margin);x<=cell(right+margin);x++){
      for(let y=cell(top-margin);y<=cell(bottom+margin);y++){
        const key=x+y*1024;
        if(!cells.has(key))cells.set(key,[]);
        cells.get(key).push(item);
      }
    }
  }
  const empty=[];
  return (point,radius)=>radius>margin?items:cells.get(cell(point.x)+cell(point.y)*1024)??empty;
}
