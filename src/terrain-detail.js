// A tile belongs to the world, never to the camera. Pixel-sized steps at the
// current projection avoid any additional interpolation during a pan.
export const TILE = 448;
export const PAD = 5;
export const SIZE = TILE + 2*PAD;

export function visibleTiles(width,height,tx,ty) {
  const tiles=[];
  for(let y=Math.floor(-ty/TILE)*TILE;y<height-ty;y+=TILE){
    for(let x=Math.floor(-tx/TILE)*TILE;x<width-tx;x+=TILE){
      const dx=x+tx+(TILE-width)/2,dy=y+ty+(TILE-height)/2;
      tiles.push({x,y,dist:dx*dx+dy*dy});
    }
  }
  return tiles.sort((a,b)=>a.dist-b.dist);
}

// Sharpen luminance in two bands, keeping the same hue and alpha. Limit
// overshoot on bright outlines and leave flat surfaces and shadows quiet.
export function resolveTerrain(pixels,scale) {
  const luma=new Uint8Array(SIZE*SIZE);
  for(let i=0,k=0;i<luma.length;i++,k+=4)
    luma[i]=(pixels[k]*54+pixels[k+1]*183+pixels[k+2]*19+128)>>8;
  const step=Math.min(PAD,Math.max(2,Math.round(scale*1.7)));
  const row=SIZE*step;
  // On a small projection, alternating texels on stone and leaves can
  // alias. Ease off as soon as there are enough pixels for the detail.
  const small=Math.min(1,Math.max(0,(1.55-scale)/.35));
  const strength=Math.min(1.12,Math.max(.32,scale*.48));
  for(let y=PAD;y<SIZE-PAD;y++)for(let x=PAD;x<SIZE-PAD;x++) {
    const i=y*SIZE+x,k=i*4;
    const v=luma[i],n=luma[i-SIZE],s=luma[i+SIZE],w=luma[i-1],e=luma[i+1];
    const near=(n+s+w+e)*.25;
    const far=(luma[i-row]+luma[i+row]+luma[i-step]+luma[i+step])*.25;
    const contrast=Math.max(v,n,s,w,e)-Math.min(v,n,s,w,e);
    if(contrast<3)continue;
    const limit=Math.min(21,contrast*.55,Math.max(0,Math.min(v,255-v)*.65));
    let boost=((v-near)*.93+(v-far)*.66)*strength;
    if(small>0){
      // Across a real edge the opposite samples differ. On a repeating
      // one-pixel pattern the second neighbours match the centre again.
      // Test axes separately: a ripple in the grass can run right up
      // against a horizontal roof edge without continuing across it.
      const dx=(w+e)*.5-v, dy=(n+s)*.5-v;
      const rx=Math.abs(dx)>3 ? Math.max(0,1-(Math.abs(w-e)+Math.abs(v-(luma[i-2]+luma[i+2])*.5)*1.4)/(Math.abs(dx)*1.6)) : 0;
      const ry=Math.abs(dy)>3 ? Math.max(0,1-(Math.abs(n-s)+Math.abs(v-(luma[i-2*SIZE]+luma[i+2*SIZE])*.5)*1.4)/(Math.abs(dy)*1.6)) : 0;
      const ripple=small*Math.max(rx,ry);
      const correction=Math.max(-5,Math.min(5,(rx>ry?dx:dy)*.2));
      boost=boost*(1-ripple)+correction*ripple;
    }
    const delta=Math.round(Math.min(limit,Math.max(-limit,boost)));
    pixels[k]+=delta;
    pixels[k+1]+=delta;
    pixels[k+2]+=delta;
  }
}

// Return just the strip about to enter view. A camera jump or a stationary
// viewport should never allocate scenery. Keep room for every visible tile.
export function upcomingTiles(width,height,tx,ty,dx,dy,visible,limit){
  const speed=Math.max(Math.abs(dx),Math.abs(dy));
  if(!speed || speed>=160 || visible.length>=limit)return [];
  const left=Math.round(160*dx/speed),top=Math.round(160*dy/speed);
  const ahead=visibleTiles(width,height,tx+left,ty+top).filter(({x,y})=>
    x+tx>=width || y+ty>=height || x+tx+TILE<=0 || y+ty+TILE<=0);
  return ahead.slice(0,limit-visible.length);
}
