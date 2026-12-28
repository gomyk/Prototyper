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
  const strength=Math.min(1.12,Math.max(.32,scale*.48));
  for(let y=PAD;y<SIZE-PAD;y++)for(let x=PAD;x<SIZE-PAD;x++) {
    const i=y*SIZE+x,k=i*4;
    const v=luma[i],n=luma[i-SIZE],s=luma[i+SIZE],w=luma[i-1],e=luma[i+1];
    const near=(n+s+w+e)*.25;
    const far=(luma[i-row]+luma[i+row]+luma[i-step]+luma[i+step])*.25;
    const contrast=Math.max(v,n,s,w,e)-Math.min(v,n,s,w,e);
    if(contrast<3)continue;
    const limit=Math.min(21,contrast*.55,Math.max(0,Math.min(v,255-v)*.65));
    const delta=Math.round(Math.min(limit,Math.max(-limit,((v-near)*.93+(v-far)*.66)*strength)));
    pixels[k]+=delta;
    pixels[k+1]+=delta;
    pixels[k+2]+=delta;
  }
}
