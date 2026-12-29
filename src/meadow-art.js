import {meadowObjects,meadowRoads,hornTrail,randomStream,pathDistance} from './meadow.js';

export const meadowImages={
  grass:'./art/field-grass.png', dirt:'./art/field-dirt.png',
  trees:'./art/field-trees.png',props:'./art/field-props.png',
};
const treeIds=['oak','pear','pine','blossom'];
const propIds=['rock','flowers','buttercups','fence','hive','sign','stall','stump','bench'];
const outside=(v,x,y,w,h)=>v.right<x||v.bottom<y||v.left>x+w||v.top>y+h;
const clearView=v=>v.right<1300||v.bottom<1780||v.left>5210||v.top>4586||
  (v.right<2250&&(v.bottom<2950||v.top>3820||(v.top>3360&&v.right<1960)))||
  (v.bottom<2130&&(v.right<3600||v.left>4010));
const canvas=(w,h)=>{
  const c=document.createElement('canvas');c.width=w;c.height=h;return c;
};
const originalRoads=meadowRoads.filter(r=>r!==hornTrail);
const grassSeed=randomStream(219);
const flowers=[];
for(let i=0;i<240;i++){
  const x=Math.round(2440+grassSeed()*2520),y=Math.round(2360+grassSeed()*2020);
  if(pathDistance(x,y,originalRoads)<80)continue;
  const id=i%4?'buttercups':'flowers';
  for(let j=0;j<2+i%5;j++){
    const bloom={id,x:Math.round(x+grassSeed()*92-46),y:Math.round(y+grassSeed()*55-28),size:Math.round(16+grassSeed()*27)};
    if(pathDistance(bloom.x,bloom.y,[hornTrail])>55)flowers.push(bloom);
  }
}
// Feather both axes of a join. Ending a vertical fade at a hard x boundary
// leaves a straight seam through the grass between the two west entrances.
let westMask;
function westShoulders(){
  if(westMask)return westMask;
  westMask=canvas(520,220);
  const g=westMask.getContext('2d');
  const edges=g.createLinearGradient(0,0,0,220);
  for(const [y,a] of [[0,1],[94,0],[120,0],[194,1],[220,0]])
    edges.addColorStop(y/220,'rgba(0,0,0,'+a+')');
  g.fillStyle=edges;
  g.fillRect(0,0,520,220);
  g.globalCompositeOperation='destination-in';
  const end=g.createLinearGradient(414,0,520,0);
  end.addColorStop(0,'#000');end.addColorStop(1,'#0000');
  g.fillStyle=end;
  g.fillRect(0,0,520,220);
  return westMask;
}
// Preserve the old pavement,
// flowers, and the south horn visible through the tips of the overlay.
function approaches(g){
  function fade(x,y,w,h,x1,y1,x2,y2){
    g.save();
    g.beginPath();g.rect(x,y,w,h);g.clip();
    g.globalCompositeOperation='destination-in';
    const a=g.createLinearGradient(x1,y1,x2,y2);
    a.addColorStop(0,'#0000');a.addColorStop(.55,'#0007');a.addColorStop(1,'#000');
    g.fillStyle=a;g.fillRect(x,y,w,h);
    g.restore();
  }
  fade(1280,2780,400,800,1420,0,1610,0);
  g.save();
  g.globalCompositeOperation='destination-out';
  g.drawImage(westShoulders(),1280,2990,1040,440);
  g.restore();
  // Keep the horn and stone wall visible at the mouth of the new trail.
  fade(1920,3430,420,420,2100,0,2230,0);
  fade(3450,1770,700,400,0,1900,0,2030);
}
const edgeSeed=randomStream(782);
for(let i=0;i<125;i++){
  const west=i<90,t=edgeSeed(),side=i%2?1:-1;
  const k=side*(57+edgeSeed()*54);
  const x=west?1550+t*870:3810+k;
  const y=west?3196+k:2010+t*340;
  if(pathDistance(x,y)<54||Math.hypot(x-1700,y-3300)<52)continue;
  flowers.push({id:i%5?'buttercups':'flowers',x:Math.round(x),y:Math.round(y),size:Math.round(20+edgeSeed()*27)});
}
const trailSeed=randomStream(383);
for(let i=0;i<56;i++){
  const x=Math.round(2200+trailSeed()*790);
  const y=Math.round(3630+(i%2?1:-1)*(58+trailSeed()*45));
  if(pathDistance(x,y)>54)flowers.push({id:i%4?'buttercups':'flowers',x,y,size:Math.round(18+trailSeed()*18)});
}
function shadow(g,{x,y,size}){
  g.beginPath();
  g.ellipse(x+size*.08,y-size*.04,size*.42,size*.118,0,0,Math.PI*2);
  g.fillStyle='rgba(32,46,26,.31)';
  g.fill();
  g.beginPath();
  g.ellipse(x,y-size*.03,size*.24,size*.065,0,0,Math.PI*2);
  g.fillStyle='rgba(31,37,23,.37)';
  g.fill();
}
export function meadowOpacity(o,player){
  if(player.y>=o.y)return 1;
  const dx=(player.x-o.x)/(o.size*.5+14);
  const dy=(player.y-o.y+o.size*.5-27)/(o.size*.54+18);
  return Math.min(1,.38+Math.max(0,Math.hypot(dx,dy)-.67)*2.1);
}
function sprite(g,art,{x,y,id,size}){
  const tree=treeIds.indexOf(id),side=tree<0?3:2;
  const src=tree<0?art.props:art.trees;
  const n=tree<0?propIds.indexOf(id):tree;
  const s=src.width/side;
  const bottom=tree<0?(id==='fence'?.83:.93):tree<2?.936:.95;
  g.drawImage(src,n%side*s,Math.floor(n/side)*s,s,s,Math.round(x-size/2),Math.round(y-size*bottom),size,size);
}
const objects=[...meadowObjects].sort((a,b)=>a.y-b.y);
function pattern(g,img,tile){
  const p=g.createPattern(img,'repeat');
  p.setTransform(new DOMMatrix().scale(tile/img.width));
  return p;
}
// The grass and path are sampled at two source pixels per world unit.
// Terrain-cache reuses these world-aligned layers for each screen projection.
export function meadowArt(images){
  const brush=randomStream(311);
  const footpath=new Path2D();
  const gravel=[];
  for(const road of meadowRoads){
    let a=road[0];
    footpath.moveTo(a.x,a.y);
    for(const b of road.slice(1)){
      const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
      for(let i=0;i<d;i+=4){
        const x=a.x+dx*i/d,y=a.y+dy*i/d;
        footpath.lineTo(x,y);
        const side=(brush()<.5?-1:1)*(27+brush()*15);
        gravel.push([x-dy*side/d,y+dx*side/d,1+brush()*4,brush()]);
      }
      a=b;
    }
    footpath.lineTo(a.x,a.y);
  }
  // A rectangular meadow and three tapered approaches. The same curves are
  // used on either side of each tile, including in the full-world atlas.
  const rim=new Path2D();
  rim.roundRect(2310,2220,2800,2300,190);
  rim.roundRect(1410,3110,1120,180,90);
  rim.roundRect(2080,3548,470,184,90);
  rim.roundRect(3705,1915,210,635,100);
  let gray;
  function atlas(lit){
    if(lit)return images;
    if(!gray){
      gray={};
      for(const key of ['trees','props']){
        const src=images[key],c=canvas(src.width,src.height),g=c.getContext('2d');
        g.filter='grayscale(1)';g.drawImage(src,0,0);gray[key]=c;
      }
    }
    return gray;
  }
  const roadSpecks=['#b6945b','#dac288','#999841','#abc04f'];
  function ground(g,v){
    g.save();
    g.imageSmoothingEnabled=true;
    g.fillStyle=pattern(g,images.grass,606);
    for(const [width,opacity] of [[162,.06],[112,.12],[80,.21],[54,.36],[28,.58]]){
      g.globalAlpha=opacity;g.strokeStyle=g.fillStyle;g.lineWidth=width;g.stroke(rim);
    }
    g.globalAlpha=1;g.fill(rim);
    g.save();g.clip(rim);
    g.fillStyle='rgba(47,64,50,.20)';g.fill(rim);
    // A second, rotated grass sample breaks up repeated clusters of flowers.
    g.rotate(.68);
    g.fillStyle=pattern(g,images.grass,829);
    g.globalAlpha=.23;
    g.fillRect(0,-4200,8500,9000);
    g.restore();
    g.lineCap='round';g.lineJoin='round';
    for(const [width,opacity] of [[102,.13],[91,.18],[80,.29],[71,.53],[62,.96]]){
      g.strokeStyle=pattern(g,images.dirt,538);g.lineWidth=width;g.globalAlpha=opacity;g.stroke(footpath);
    }
    g.globalAlpha=.74;
    for(const [x,y,r,color] of gravel){
      if(outside(v,x-r,y-r,r*2,r*2))continue;
      g.fillStyle=roadSpecks[Math.floor(color*4)];
      g.beginPath();g.ellipse(x,y,r,r*.7,0,0,Math.PI*2);g.fill();
    }
    g.globalAlpha=1;
    for(const o of flowers){
      if(outside(v,o.x-24,o.y-48,48,53))continue;
      sprite(g,images,o);
    }
    for(const o of objects)if(!outside(v,o.x-o.size,o.y-o.size,o.size*2,o.size*1.3))shadow(g,o);
    g.restore();
    if(v.left<2340||v.top<2170)approaches(g);
  }
  // Cache only nearby detailed tiles. A two-pixel world gutter prevents
  // bilinear sampling of transparent edges. Miniatures never allocate tiles.
  const tiles=new Map(),size=384,gutter=2;
  // Keep the same sampling rate for the full frame and its worker patches.
  // A wide screen at a distant zoom fits many more tiles than a close-up.
  let samples=2,weight=0;
  function tile(x,y,lit){
    const key=x+':'+y+':'+lit+':'+samples;
    if(tiles.has(key)){
      const hit=tiles.get(key);tiles.delete(key);tiles.set(key,hit);return hit;
    }
    const n=(size+2*gutter)*samples;
    let c=canvas(n,n);
    const g=c.getContext('2d');
    g.scale(samples,samples);g.translate(gutter-x,gutter-y);
    ground(g,{left:x-gutter,top:y-gutter,right:x+size+gutter,bottom:y+size+gutter});
    if(!lit){
      const mono=canvas(n,n),paint=mono.getContext('2d');
      paint.filter='grayscale(1)';paint.drawImage(c,0,0);c=mono;
    }
    tiles.set(key,c);
    weight+=n*n;
    while(weight>10*1024*1024){
      const first=tiles.keys().next().value;
      weight-=tiles.get(first).width**2;
      tiles.delete(first);
    }
    return c;
  }
  function floor(g,v,lit,isMap){
    if(clearView(v))return;
    if(isMap){
      const c=canvas(1280,910),m=c.getContext('2d');
      m.scale(.32,.32);m.translate(-1280,-1770);
      ground(m,v);
      for(const o of objects)sprite(m,images,o);
      g.save();if(!lit)g.filter='grayscale(1)';
      g.drawImage(c,1280,1770,c.width/.32,c.height/.32);
      g.restore();return;
    }
    if(typeof OffscreenCanvas==='undefined'||!(g.canvas instanceof OffscreenCanvas)){
      const zoom=g.getTransform().a;
      const count=(Math.ceil((v.right-v.left)/size)+1)*(Math.ceil((v.bottom-v.top)/size)+1);
      samples=zoom>1.62&&count<=16?2:zoom>1&&count<=30?1.5:1;
    }
    // Round shared edges in world pixels before applying the camera offset.
    // Otherwise the GPU may sample a slightly different texel on every pan.
    const {a,d,e,f}=g.getTransform();
    g.save();g.setTransform(1,0,0,1,e,f);
    for(let y=Math.floor(v.top/size)*size;y<v.bottom;y+=size)
      for(let x=Math.floor(v.left/size)*size;x<v.right;x+=size){
        if(clearView({left:x,top:y,right:x+size,bottom:y+size}))continue;
        const c=tile(x,y,lit);
        const left=Math.round(a*x),top=Math.round(d*y);
        g.drawImage(c,gutter*samples,gutter*samples,size*samples,size*samples,
          left,top,Math.round(a*(x+size))-left,Math.round(d*(y+size))-top);
      }
    g.restore();
  }
  function depth(g,v,lit,player,actors){
    if(clearView(v))return;
    const art=atlas(lit);
    for(const o of objects){
      if(outside(v,o.x-o.size*.51,o.y-o.size,o.size*1.02,o.size*1.12))continue;
      actors.push({y:o.y,draw(){
        g.save();
        g.imageSmoothingEnabled=true;
        g.globalAlpha*=meadowOpacity(o,player);
        sprite(g,art,o);g.restore();
      }});
    }
  }
  return {floor,depth};
}
