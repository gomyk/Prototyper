import {PAD,SIZE,TILE,visibleTiles,upcomingTiles} from './terrain-detail.js';

export function terrainCache(paint) {
  if(typeof OffscreenCanvas==='undefined'||typeof Worker==='undefined')return paint;
  const ready=new Map(),pending=new Set();
  let worker,stage,previous='',stable=0,disabled=false;
  // At most 40 RGBA tiles (~32 MiB). Avoid allocating a full high-DPI world.
  const limit=40;
  let lastX,lastY;
  function disable() {
    disabled=true;
    worker?.terminate();
    for(const image of ready.values())image.close();
    ready.clear();
    pending.clear();
  }
  function boot() {
    stage=new OffscreenCanvas(SIZE,SIZE);
    worker=new Worker(new URL('./terrain-worker.js',import.meta.url),{type:'module'});
    worker.onerror=disable;
    worker.onmessage=({data:{key,bitmap}})=>{
      pending.delete(key);
      ready.set(key,bitmap);
      if(ready.size>limit) {
        const oldest=ready.keys().next().value;
        ready.get(oldest).close();
        ready.delete(oldest);
      }
    };
  }
  function enqueue(group,key,x,y,a,d,lit) {
    pending.add(key);
    const run=()=>{
      if(disabled || previous!==group) {pending.delete(key);return;}
      try {renderTile(key,x,y,a,d,lit);}
      catch {disable();}
    };
    if(typeof requestIdleCallback==='function')requestIdleCallback(run,{timeout:70});
    else setTimeout(run,0);
  }

  function renderTile(key,x,y,a,d,lit) {
    if(!worker)boot();
    const g=stage.getContext('2d');
    g.setTransform(a,0,0,d,PAD-x,PAD-y);
    g.imageSmoothingEnabled=true;
    g.imageSmoothingQuality='high';
    paint(g,lit);
    const bitmap=stage.transferToImageBitmap();
    worker.postMessage({key,bitmap,scale:a},[bitmap]);
  }
  return (ctx,lit)=>{
    const {a,d,e,f}=ctx.getTransform();
    const {width,height}=ctx.canvas;
    const group=[a,d,lit].join('/');
    if(previous!==group){previous=group;stable=0;lastX=e;lastY=f;}
    const dx=e-lastX,dy=f-lastY;
    lastX=e;
    lastY=f;
    // While the bridge camera zooms or during the colour wave the base
    // pass is already scaled for this frame. No transient tiles are needed.
    if(disabled || ++stable<3 || !Number.isInteger(e)||!Number.isInteger(f))return paint(ctx,lit);
    const tiles=visibleTiles(width,height,e,f);
    if(tiles.length>limit)return paint(ctx,lit);
    let missing=false;
    for(const tile of tiles){
      const {x,y}=tile;
      const key=group+'/'+x+'/'+y;
      const image=ready.get(key);
      if(image){
        tile.image=image;
        ready.delete(key);
        ready.set(key,image);
      }else{
        missing=true;
        if(!pending.size)enqueue(group,key,x,y,a,d,lit);
      }
    }
    if(missing)paint(ctx,lit);
    else if(!pending.size && (dx || dy)){
      for(const {x,y} of upcomingTiles(width,height,e,f,dx,dy,tiles,limit)){
        const key=group+'/'+x+'/'+y;
        if(!ready.has(key)){
          enqueue(group,key,x,y,a,d,lit);
          break;
        }
      }
    }
    ctx.save();
    ctx.resetTransform();
    ctx.imageSmoothingEnabled=false;
    for(const {x,y,image} of tiles)if(image)
      ctx.drawImage(image,PAD,PAD,TILE,TILE,x+e,y+f,TILE,TILE);
    ctx.restore();
    // Borrow these images only until the next terrain pass (LRU eviction).
    return tiles;
  };
}

// Replay the same pixels through the foreground mask. Use disjoint screen
// rectangles so a partially transparent roof never covers its actor twice.
export function coverTerrain(ctx,tiles,bounds,original){
  if(!tiles?.length)return original();
  const {a,d,e,f}=ctx.getTransform();
  const [left,top,w,h]=bounds;
  for(const {x,y,image} of tiles){
    if(x+TILE<=left*a || x>=(left+w)*a || y+TILE<=top*d || y>=(top+h)*d)continue;
    ctx.save();
    ctx.resetTransform();
    if(image){
      ctx.imageSmoothingEnabled=false;
      ctx.drawImage(image,PAD,PAD,TILE,TILE,x+e,y+f,TILE,TILE);
    }else{
      ctx.beginPath();
      ctx.rect(x+e,y+f,TILE,TILE);
      ctx.clip();
      ctx.setTransform(a,0,0,d,e,f);
      original();
    }
    ctx.restore();
  }
}
