import {meadowArt} from './meadow-art.js';
import { terrainCache } from './terrain-cache.js';
import { PANORAMA } from './crossings.js';
import { LANDS,WIDE } from './lands.js';

const make=(w,h)=>{
  const c=document.createElement('canvas');
  c.width=w;c.height=h;return c;
};
function edge(c,margin) {
  const g=c.getContext('2d');
  g.save();
  g.globalCompositeOperation='destination-in';
  for(const vertical of [false,true]){
    const f=g.createLinearGradient(0,0,vertical?0:c.width,vertical?c.height:0);
    const d=margin/(vertical?c.height:c.width);
    f.addColorStop(0,'#0000');f.addColorStop(d,'#000');
    f.addColorStop(1-d,'#000');f.addColorStop(1,'#0000');
    g.fillStyle=f;g.fillRect(0,0,c.width,c.height);
  }
  g.restore();return c;
}
function tinted(src,filter){
  const c=make(src.width,src.height),g=c.getContext('2d');
  g.filter=filter;g.drawImage(src,0,0);return c;
}
export function terrainView(ctx){
  const t=ctx.getTransform();
  return {left:-t.e/t.a,top:-t.f/t.d,right:(ctx.canvas.width-t.e)/t.a,bottom:(ctx.canvas.height-t.f)/t.d};
}
export const visible=(b,v)=>b.x<v.right&&b.y<v.bottom&&b.x+b.w>v.left&&b.y+b.h>v.top;

export const valleyImages = Object.fromEntries(
  [...Object.keys(LANDS), 'gates'].map(key => [key, './art/land-' + key + '.png'])
);

export function buildValleys(images, color, gray) {
  const meadow=meadowArt(images);
  const woods=make(640,600);
  woods.getContext('2d').drawImage(color,1600,0,640,600,0,0,640,600);
  const backdrop=[tinted(woods,'grayscale(1)'),woods];
  const core={x:PANORAMA.x,y:PANORAMA.y,w:color.width,h:color.height,art:[edge(gray,60),edge(tinted(color,'none'),60)]};
  const lands=Object.entries(LANDS).map(([key,land])=>{
    const src=images[key];
    const colored=edge(tinted(src,'saturate(.82) brightness(.97)'),24);
    return {...land,art:[tinted(colored,'grayscale(1)'),colored]};
  });
  // A continuous footpath covers each seam. Keep buildings and springs
  // outside the transition patch in their original world positions.
  const atlas=images.gates;
  const joins=[[-400,196],[510,540],[1840,100],[-108,-1000]].map(([x,y],i)=>{
    const c=make(800,600),ctx=c.getContext('2d');
    const w=atlas.width/2,h=atlas.height/2;
    ctx.drawImage(atlas,i%2*w,Math.floor(i/2)*h,w,h,0,0,800,600);
    ctx.globalCompositeOperation='destination-in';
    const focus=[[360,300,318,320],[430,317,328,327],[433,325,430,300],[408,348,340,368]][i];
    ctx.translate(focus[0],focus[1]);
    ctx.scale(focus[2],focus[3]);
    const fade=ctx.createRadialGradient(0,0,.54,0,0,1);
    fade.addColorStop(0,'#fff');fade.addColorStop(1,'#fff0');
    ctx.fillStyle=fade;ctx.fillRect(-2,-2,4,4);
    ctx.resetTransform();
    const art=edge(c,44);
    return {x,y,w:800,h:600,art:[tinted(art,'grayscale(1)'),art]};
  });
  // Align the dirt fork with the stone road and feather the edges in the
  // same world coordinates for the HUD map and the actual field.
  const road=images.cartTurn;
  const turn=edge(makeTurn(road),34);
  function makeTurn(image){
    const patch=make(274,266);
    patch.getContext('2d').drawImage(image,-260,-235,800,600);
    return patch;
  }
  const layers=[core,...lands,...joins,{x:790,y:407,w:274,h:266,art:[tinted(turn,'grayscale(1)'),turn]}];
  const fill=(ctx,lit,isMap=false)=>{
    const v=terrainView(ctx),i=Number(lit);
    if(isMap){
      ctx.fillStyle=lit?'#172c22':'#262527';
      ctx.fillRect(WIDE.x-1000,WIDE.y-1000,WIDE.width+2000,WIDE.height+2000);
    }else{
      const wood=backdrop[i];
      for(let x=Math.floor(v.left/640)*640;x<v.right;x+=640)
        for(let y=Math.floor(v.top/600)*600;y<v.bottom;y+=600)
          ctx.drawImage(wood,x,y);
    }
    for(const layer of layers) {
      if(!visible(layer,v))continue;
      ctx.drawImage(layer.art[i],layer.x,layer.y,layer.w,layer.h);
    }
    meadow.floor(ctx,v,lit,isMap);
  };
  const cache=[];
  function mini(lit) {
    const i=Number(lit);
    if(!cache[i]){
      const c=make(Math.ceil(WIDE.width*.32),Math.ceil(WIDE.height*.32));
      const ctx=c.getContext('2d');
      ctx.scale(.32,.32);ctx.translate(-WIDE.x,-WIDE.y);
      ctx.imageSmoothingQuality='high';
      fill(ctx,lit,true);
      cache[i]=c;
    }
    return cache[i];
  }
  // Composite paths and the panorama once before applying actor occlusion.
  // A one-pixel gutter keeps bilinear sampling intact on the mask boundary.
  function patch([x,y,w,h],lit){
    const c=make(w+2,h+2);
    const g=c.getContext('2d');
    g.translate(1-x,1-y);
    fill(g,lit);
    return c;
  }
  // With opaque masks, sample each layer at display scale just as fill does.
  function cover(ctx,bounds,lit){
    const [x,y,w,h]=bounds;
    const box={left:x,right:x+w,top:y,bottom:y+h};
    for(const layer of layers){
      if(visible(layer,box))ctx.drawImage(layer.art[Number(lit)],layer.x,layer.y,layer.w,layer.h);
    }
  }
  return {meadow,fill:terrainCache(fill),original:fill,mini,patch,cover};
}
