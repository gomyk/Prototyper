import {SET_ITEMS} from './sets.js';
export function drawSetItem(ctx,atlas,key,x,y,size){
  const item=SET_ITEMS[key];
  if(!item?.gearSlot)return false;
  ctx.save();
  ctx.imageSmoothingEnabled=true;
  ctx.imageSmoothingQuality='high';
  const row=atlas.height===240?[0,1,30].indexOf(item.setRow):item.setRow;
  if(row<0){ctx.restore();return false;}
  ctx.drawImage(atlas,item.setColumn*80,row*80,80,80,x,y,size,size);
  ctx.restore();
  return true;
}
// Frames are shared by the field, equipment panels, bag and forge.
export const TRAIL_ITEMS = [
  'spring-bracers','horn-clasp','well-mantle',
  'moss-grips','grove-boots','keeper-shell',
  'moss-fiber','briar-scale','dusk-shard',
];

export function drawTrailItem(ctx, atlas, key, x, y, size) {
  const i = TRAIL_ITEMS.indexOf(key);
  if (i < 0) return false;
  const cell = atlas.width / 3;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(atlas, i%3*cell, Math.floor(i/3)*cell, cell, cell, x, y, size, size);
  ctx.restore();
  return true;
}

export function paintExpansionItem(canvas, key, atlas) {
  if (!TRAIL_ITEMS.includes(key)) return false;
  canvas.width = canvas.height = 96;
  canvas.dataset.trailItem = key;
  return drawTrailItem(canvas.getContext('2d'), atlas, key, 0, 0, 96);
}
