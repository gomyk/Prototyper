import {SIZE,resolveTerrain} from './terrain-detail.js';

const output=new OffscreenCanvas(SIZE,SIZE);
const ctx=output.getContext('2d',{willReadFrequently:true});
self.onmessage=({data:{key,bitmap,scale}})=>{
  ctx.drawImage(bitmap,0,0);
  bitmap.close();
  const frame=ctx.getImageData(0,0,SIZE,SIZE);
  resolveTerrain(frame.data,scale);
  ctx.putImageData(frame,0,0);
  const result=output.transferToImageBitmap();
  self.postMessage({key,bitmap:result},[result]);
};
