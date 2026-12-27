// Original panorama extends beyond the playable rectangle so the same
// trees continue under the camera margins, without rotating the forest.
export const GROVE = { x:-400, y:-1000, width:1600, height:1500 };
export const BANK = { x:-300, y:190, width:1430, height:1010 };
export const FORK = { x:980, y:-120, width:1500, height:1240 };
export const PANORAMA = { x:-300, y:-1000, width:2780, height:2120 };

function edgeAlpha(distance, width) {
  const t = Math.max(0, Math.min(1, distance / width));
  return t*t*(3-2*t);
}

function plate(image, rect, shade, alpha) {
  const {width:w,height:h}=rect;
  const canvas=document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  const ctx=canvas.getContext('2d');
  ctx.filter=shade;
  ctx.drawImage(image,0,0,w,h);
  const pixels=ctx.getImageData(0,0,w,h);
  const data=pixels.data;
  for(let y=0;y<h;y++){
    const shift=8*Math.sin(y/23)+3*Math.sin(y/7);
    for(let x=0;x<w;x++){
      data[4*(y*w+x)+3]=Math.round(255*alpha(x+rect.x,y+rect.y,shift));
    }
  }
  ctx.putImageData(pixels,0,0);
  return canvas;
}



function groveMask(x,y,shift){
  const rise=5*Math.sin(x/21)+2*Math.sin(x/5);
  const sill=x<0 ? 415 : x<210 ? 342 : x<402 ? 330 : x<805 ? 375 : 310;
  return edgeAlpha(1180-x+shift,134)*edgeAlpha(sill-y+rise,x<0?105:28);
}

export function buildLandscapes(wood,closed,tree,bank,canopy,stake) {
  const {x,y,width,height}=PANORAMA;
  const color=document.createElement('canvas');
  color.width=width; color.height=height;
  const paint=color.getContext('2d');
  paint.translate(-x,-y);
  // Distant crowns only occupy the northeastern, inaccessible corner.
  paint.filter='brightness(.95) saturate(.8)';
  paint.drawImage(canopy,925,-1000,1555,1200);
  paint.filter='saturate(.88) brightness(.98)';
  paint.drawImage(bank,BANK.x,BANK.y,BANK.width,BANK.height);
  paint.filter='none';
  const fork=plate(tree,FORK,'saturate(.78) brightness(.96)',(x,y,s)=>
    edgeAlpha(x-986-s,y>395&&y<515 ? 51 : 114)*edgeAlpha(y+120,85));
  paint.drawImage(fork,FORK.x,FORK.y);
  paint.drawImage(plate(wood,GROVE,'saturate(.8) brightness(.95)',groveMask),GROVE.x,GROVE.y);
  // Stakes are just beyond the walkable branch, leaving the road and
  // the elite encounter unobstructed. Bake them into both palettes.
  for(const [px,py,h,dir] of [[1295,646,48,1],[1482,656,58,-1]]){
    paint.save();
    paint.translate(px,py);
    paint.scale(dir,1);
    paint.fillStyle='#30241170';
    paint.beginPath();
    paint.ellipse(0,-2,13,3,0,0,Math.PI*2);
    paint.fill();
    paint.imageSmoothingQuality='high';
    const w=Math.round(h*stake.width/stake.height);
    paint.drawImage(stake,-Math.floor(w/2),-h,w,h);
    paint.restore();
  }
  const gray=document.createElement('canvas');
  gray.width=width; gray.height=height;
  const ctx=gray.getContext('2d');
  ctx.filter='grayscale(1)';
  ctx.drawImage(color,0,0);
  ctx.translate(-x,-y);
  const barrier=plate(closed,{x:0,y:-270,width:920,height:690},'brightness(.95)',
    (x,y)=>edgeAlpha(116-Math.abs(x-292),40)*edgeAlpha(89-Math.abs(y+65),34));
  ctx.drawImage(barrier,0,-270);
  return {color,gray};
}
