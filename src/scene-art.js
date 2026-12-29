import {paintKnot} from './stitches.js';
import { dialoguePortrait } from './dialogue-portraits.js';
import {meadowImages} from './meadow-art.js';
import {impactProgress,anchorActor} from './motion.js';
import {coverTerrain} from './terrain-cache.js';
import {walkFrame,bootCuts,bootMotion} from './walk-cycle.js';
import { buildValleys, valleyImages, terrainView, visible } from './landscape.js';
import { PANORAMA } from './crossings.js';
import { OCCLUDERS, MOSS, SPRITES, waveTint, portraitCrop, landmarkCrop } from './scene-art-layout.js';
import { drawSetItem, paintExpansionItem, drawTrailItem } from './equipment-icons.js';
import { ICON_BOUNDS, ICON_HUES, KNIGHT_MOTION, ROLE_MOTION, WOLF_MOTION } from './presentation-atlases.js';

async function loadImage(path) {
  const image = new Image();
  image.src = new URL(path, import.meta.url);
  await image.decode();
  return image;
}

function makeSurface(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function grayscale(source, width, height) {
  const canvas = makeSurface(width, height);
  const paint = canvas.getContext('2d');
  paint.filter = 'grayscale(1)';
  paint.drawImage(source, 0, 0, width, height);
  return canvas;
}

function outline(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
}

function bounds(points) {
  const xs = points.map(point => point[0]);
  const ys = points.map(point => point[1]);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return [x, y, Math.max(...xs) - x, Math.max(...ys) - y];
}

function restoreMoss(ground) {
  const canvas = makeSurface(210,185);
  const ctx = canvas.getContext('2d');
  ctx.translate(-175,-395);
  ctx.drawImage(ground,PANORAMA.x,PANORAMA.y);
  outline(ctx, MOSS);
  ctx.clip();
  ctx.globalCompositeOperation = 'color';
  ctx.fillStyle = '#829755';
  ctx.fillRect(...bounds(MOSS));
  return canvas;
}

function paintPotion(canvas, variant) {
  canvas.width = 48;
  canvas.height = 48;
  const ctx = canvas.getContext('2d');
  const magic = variant === 'ether';
  const blocks = [
    [16, 10, 16, 10, '#221d2a'], [12, 18, 24, 4, '#221d2a'],
    [8, 22, 32, 17, '#221d2a'], [12, 39, 24, 4, '#221d2a'],
    [18, 8, 12, 6, '#c89556'], [20, 14, 8, 7, '#e9ceb7'],
    [15, 22, 18, 4, '#dfa8ae'], [12, 26, 24, 12, magic ? '#5b8dc3' : '#a94459'],
    [16, 38, 16, 2, magic ? '#39588a' : '#713346'],
    [15, 27, 4, 7, magic ? '#c7e6f1' : '#ffbfab'],
    [27, 34, 5, 3, magic ? '#9cd6ea' : '#ed838d'],
  ];
  for (const [x, y, width, height, color] of blocks) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  }
}

function paintGearIcon(canvas, key) {
  canvas.width = 48;
  canvas.height = 48;
  const ctx = canvas.getContext('2d');
  const bow = [
    [33, 6, 4, 8, '#2b2029'], [28, 12, 7, 6, '#d3a46b'], [21, 16, 9, 6, '#a47552'],
    [16, 21, 6, 9, '#bc8a58'], [13, 28, 6, 9, '#d3a46b'], [10, 35, 6, 7, '#302432'],
    [32, 12, 2, 6, '#dfd2b4'], [29, 18, 2, 5, '#dfd2b4'], [26, 23, 2, 5, '#dfd2b4'],
    [23, 28, 2, 5, '#dfd2b4'], [20, 33, 2, 4, '#dfd2b4'], [16, 37, 5, 2, '#dfd2b4'],
  ];
  const blocks = key === 'bow' ? bow : key === 'gloves' ? [
    [9, 16, 16, 24, '#211927'], [23, 8, 15, 27, '#211927'], [12, 19, 10, 18, '#b98860'],
    [25, 12, 10, 18, '#c89c6b'], [12, 32, 10, 4, '#6d4850'], [25, 25, 10, 5, '#6d4850'],
    [10, 24, 4, 5, '#dbb382'], [32, 17, 6, 5, '#dbb382'],
  ] : [
    [9, 9, 30, 33, '#211927'], [7, 14, 34, 12, '#211927'], [11, 12, 26, 27, '#987853'],
    [14, 13, 6, 24, '#6b7682'], [28, 13, 6, 24, '#6b7682'], [20, 11, 8, 10, '#3d3544'],
    [16, 22, 16, 7, '#aa9477'], [19, 33, 10, 4, '#e3c384'],
  ];
  for (const [x, y, width, height, color] of blocks) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  }
}

const itemFrames = ['kit-gloves', 'kit-boots', 'kit-belt', 'kit-cap', 'kit-shoulders', 'kit-bracers', 'kit-legs', 'kit-tunic',
  'loot-scrap', 'loot-wolf', 'loot-boar', 'loot-elite', 'loot-tonic', 'loot-ether', 'loot-charm', 'kit-scroll',
  'item-sword', 'item-claws', 'item-staff', 'item-sling', 'item-daggers', 'item-bow', 'stock-gloves', 'stock-vest'];

const lootCells = new Map(['firewood','loot-wolf','loot-boar','coin'].map((key,i)=>[key,i]));

const sceneImages = {
  fieldLoot: './art/field-loot.webp',
  people: './art/village-people.png',
  creatures: './art/meadow-creatures.png',
  knight: './art/knight-motion.png',
  wolf: './art/wolf-motion.png',
  roles: './art/role-motions.png',
  icons: './art/hud-icons.png',
  cast: './art/story-cast.png',
  paper: './art/naru-paper.webp',
  landmarks: './art/places.webp',
  flasks: './art/flasks.webp',
  itemGray: './art/items-gray.png',
  itemRestored: './art/items-restored.png',
  expansion: './art/forest-creatures.png',
  colorPeople: './art/people-restored.png',
  colorMobs: './art/creatures-restored.png',
  colorKnight: './art/knight-restored.png',
  colorWolf: './art/wolf-restored.png',
  colorRoles: './art/role-restored.png',
  terrainColor: './art/panorama.png',
  bridgeGap: './art/bridge-gap.png',
  trailGray: './art/trail-gray.png',
  trailColor: './art/trail-restored.png',
  setsGray: './art/sets-live-gray.png',
  setsColor: './art/sets-live-color.png',
  cartTurn: './art/cart-turn.png',
  ...valleyImages,
  ...meadowImages,
};

export async function loadSceneArt(onProgress) {
  const entries = Object.entries(sceneImages);
  let ready = 0;
  const images = {};
  await Promise.all(entries.map(async ([key, path]) => {
    // Keep the original sprites if the optional artwork fails.
    if(key==='fieldLoot'||key==='paper'||key==='flasks'||key==='landmarks')images[key]=await loadImage(path).catch(()=>null);
    else images[key] = await loadImage(path);
    onProgress?.(++ready, entries.length);
  }));
  const { people, creatures, knight, wolf, roles, icons, cast, itemGray, itemRestored, expansion, colorPeople, colorMobs, colorKnight, colorWolf, colorRoles, terrainColor, bridgeGap, trailGray, trailColor, setsGray, setsColor } = images;
  const paper=images.paper && grayscale(images.paper,887,444);
  const terrainGray=grayscale(terrainColor,PANORAMA.width,PANORAMA.height);
  terrainGray.getContext('2d').drawImage(bridgeGap,172-PANORAMA.x,-160-PANORAMA.y);
  const mossGround = restoreMoss(terrainGray);
  const terrain=buildValleys(images,terrainColor,terrainGray);
  let worldColored = false;
  const atlases = {
    people: grayscale(people, people.naturalWidth, people.naturalHeight),
    creatures: grayscale(creatures, creatures.naturalWidth, creatures.naturalHeight),
    knight: grayscale(knight, knight.naturalWidth, knight.naturalHeight),
    wolf: grayscale(wolf, wolf.naturalWidth, wolf.naturalHeight),
    roles: grayscale(roles, roles.naturalWidth, roles.naturalHeight),
    cast: grayscale(cast, cast.width, cast.height),
    expansion,
  };
  const coloredAtlases = { people: colorPeople, creatures: colorMobs, roles: colorRoles, knight: colorKnight, wolf: colorWolf, cast };
  const layers = OCCLUDERS.map(detail => {
    const source=bounds(detail.points);
    const [x,y,w,h]=source;
    return {...detail,source,x,y,w,h,patches:[]};
  });

  function wavePath(ctx,wave) {
    ctx.beginPath();
    ctx.ellipse(wave.x,wave.y,wave.radius,wave.radius*.76,0,0,Math.PI*2);
  }

  let ring,frameTiles,coverWave,waveBuffer;
  function landscape(ctx, phase, wave, opening=false) {
    ring = wave;
    frameTiles=null;
    worldColored = phase === 'color';
    coverWave = !opening && worldColored && wave && wave.radius<1400 ? wave : null;
    // A held opening must not acquire one more sharpened tile per line.
    if(opening)terrain.original(ctx,worldColored);
    else if (coverWave) {
      terrain.fill(ctx,false);
      ctx.save();
      wavePath(ctx,wave);
      ctx.clip();
      terrain.fill(ctx,true);
      ctx.restore();
    } else frameTiles=terrain.fill(ctx,worldColored);
    if (phase === 'moss') ctx.drawImage(mossGround,175,395);
  }

  function minimapView(phase) {
    return terrain.mini(phase==='color');
  }

  function foreground(ctx, phase, player) {
    const view=terrainView(ctx);
    const actors=layers.filter(layer=>visible(layer,view)).map(layer => ({
      y: layer.depth,
      draw() {
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        outline(ctx, layer.points);
        ctx.clip();
        const [x, y, width, height] = layer.source;
        const gap = Math.max(x - player.x, player.x - x - width, y - player.y, player.y - y - height - 45);
        ctx.globalAlpha = Math.min(1, .17 + Math.max(0, gap) / 32);
        const patch=lit=>layer.patches[Number(lit)]??=terrain.patch(layer.source,lit);
        const paint=lit=>coverTerrain(ctx,frameTiles,layer.source,()=>{
          if(ctx.globalAlpha===1)return terrain.cover(ctx,layer.source,lit);
          ctx.drawImage(patch(lit),x-1,y-1);
        });
        const tint=coverWave ? waveTint(layer.source,coverWave) : phase==='color';
        if(tint!==null)paint(tint);
        else if(ctx.globalAlpha===1){
          // Paint an opaque base first so subpixel edges never expose actors.
          // Keep gray paint off the antialiased outline inside the lit area.
          ctx.save();
          wavePath(ctx,{...coverWave,radius:Math.max(0,coverWave.radius-3)});
          ctx.rect(x-1,y-1,width+2,height+2);
          ctx.clip('evenodd');
          paint(false);
          ctx.restore();
          wavePath(ctx,coverWave);
          ctx.clip();
          paint(true);
        }else{
          // Blend the two patches before applying the roof's opacity once.
          waveBuffer??=makeSurface(Math.max(...layers.map(l=>l.w))+2,Math.max(...layers.map(l=>l.h))+2);
          const g=waveBuffer.getContext('2d');
          g.save();
          g.translate(1-x,1-y);
          g.drawImage(patch(false),x-1,y-1);
          wavePath(g,coverWave);
          g.clip();
          g.drawImage(patch(true),x-1,y-1);
          g.restore();
          ctx.drawImage(waveBuffer,0,0,width+2,height+2,x-1,y-1,width+2,height+2);
        }
        if(phase==='moss' && layer.depth===542) ctx.drawImage(mossGround,175,395);
        ctx.restore();
      },
    }));
    terrain.meadow.depth(ctx,view,phase==='color',player,actors);
    return actors;
  }

  const shadowMap=makeSurface(128,128);
  const shade=shadowMap.getContext('2d');
  const shadow=shade.createRadialGradient(64,64,2,64,64,64);
  shadow.addColorStop(0,'#101010b5');
  shadow.addColorStop(.45,'#10101073');
  shadow.addColorStop(1,'#10101000');
  shade.fillStyle=shadow;
  shade.fillRect(0,0,128,128);

  function actor(ctx, key, entity, walking, time, walkPhase, reducedMotion) {
    const base = SPRITES[key];
    const p = entity.pose;
    const elapsed = p ? (time - p.time) / p.duration : 1;
    const type = elapsed < 1 ? p.type : '';
    const poseIndex = elapsed < 0.14 ? 0 : elapsed < 0.30 ? 1 : elapsed < 0.68 ? 2 : 3;
    const gait = walkPhase!==undefined ? walkFrame(walkPhase) : Math.floor((time + (entity.home?.x ?? 0) * 0.015) * (key === 'wolf' ? 11 : 9)) % 4;
    let frame = base.source;
    let heightRef = frame[3];
    let atlas = base.atlas;
    const role = ROLE_MOTION[key];
    const action = elapsed < 1 ? Math.sin(Math.PI * elapsed) : 0;
    if (key === 'knight') {
      const index = type === 'slash' ? 4 + poseIndex : type === 'shield' ? 8 + poseIndex :
        type === 'evade' ? 2 : walking ? gait : 11;
      frame = KNIGHT_MOTION[index];
      atlas = 'knight';
      heightRef = 285;
    } else if (key === 'wolf') {
      const index = type === 'brace' ? 4 : type === 'lunge' ? (elapsed < 0.36 ? 5 : elapsed < 0.68 ? 6 : 7) :
        walking ? gait : 7;
      frame = WOLF_MOTION[index];
      atlas = 'wolf';
      heightRef = 266;
    } else if (role?.types.includes(type) && elapsed < 0.84) {
      frame = role.frames[elapsed < 0.20 ? 0 : 1];
      atlas = 'roles';
      heightRef = role.frames[0][3];
    }
    const [sx, sy, sw, sh, anchor = sw / 2] = frame;
    const scale = base.height / heightRef;
    const width = sw * scale;
    const height = sh * scale;
    const poseDirection = type ? p.facing : entity.facing;
    const push = type === 'lunge' || type === 'slash' || type === 'shield' ? action * (type === 'lunge' ? 9 : 4) : 0;
    const impact = entity.impact;
    const impactAge = impactProgress(impact,time);
    const recoil = impactAge < 1 ? (1 - impactAge) * 6 : 0;
    const spriteFacing = atlas === base.atlas ? (base.direction ?? 1) : 1;
    const dx = push * poseDirection.x + recoil * (impact?.facing.x ?? 0);
    const dy = push * poseDirection.y + recoil * (impact?.facing.y ?? 0);

    ctx.save();
    if(entity.classId)ctx.translate(entity.x+dx,entity.y+dy);
    else anchorActor(ctx,entity.x+dx,entity.y+dy);
    const rx=Math.min(35,width*.52),ry=Math.min(12,width*.22);
    ctx.drawImage(shadowMap,-rx,-ry,rx*2,ry*2);
    if (poseDirection.x * spriteFacing < 0) ctx.scale(-1, 1);
    if (impactAge < 0.34) ctx.filter = 'brightness(1.58)';

    const left = Math.round(-anchor * scale);
    const top = Math.round(-height);
    const inside = !ring || Math.hypot(entity.x-ring.x,(entity.y-ring.y)/.76)<ring.radius;
    const holdingPaper=key==='child' && entity.paper && paper;
    const sheet = worldColored && inside ? (coloredAtlases[atlas] ?? atlases[atlas]) : atlases[atlas];
    if (bootCuts[key] && walking && !type && walkPhase !== undefined) {
      const [leg,half]=bootCuts[key];
      const {reach,lift,rise}=bootMotion(walkPhase,reducedMotion);
      const seam=-leg*scale-rise;
      for(const side of [-1,1]){
        const start=side<0?0:half, span=side<0?half:sw-half;
        const length=leg*scale+rise-Math.max(0,side*lift);
        ctx.save();
        ctx.translate(left+start*scale,seam);
        ctx.transform(1,0,side*reach/length,1,0,0);
        ctx.drawImage(sheet,sx+start,sy+sh-leg,span,leg,0,0,span*scale,length);
        ctx.restore();
      }
      ctx.drawImage(sheet,sx,sy,sw,sh-leg+2,left,top-rise,width,(sh-leg+2)*scale);
    } else if (atlas === base.atlas && walking && !type) {
      const leg = Math.floor(sh * 0.23);
      const half = Math.floor(sw / 2);
      const stride = [2, 0, -2, 0][gait];
      ctx.drawImage(sheet, sx, sy + sh - leg, half, leg,
        left + stride, -leg * scale + Math.min(0, stride), half * scale, leg * scale);
      ctx.drawImage(sheet, sx + half, sy + sh - leg, sw - half, leg,
        left + half * scale - stride, -leg * scale - Math.max(0, stride), (sw - half) * scale, leg * scale);
      ctx.drawImage(sheet, sx, sy, sw, sh - leg + 2,
        left, top + Math.abs(stride) * 0.5, width, (sh - leg + 2) * scale);
    } else {
      if (atlas === base.atlas && type) {
        ctx.rotate(action * (type === 'cast' ? -0.12 : type === 'brace' ? -0.16 : 0.15));
        if (type === 'brace' || type === 'evade') ctx.scale(1.07, 1 - action * 0.15);
      }
      if(holdingPaper){
        // Hide the pointed corner of the old folded sheet above the knuckles.
        ctx.save();
        ctx.beginPath();
        ctx.rect(left,top,Math.round(width),Math.round(height));
        ctx.rect(3,-29,10,7);
        ctx.clip('evenodd');
      }
      ctx.drawImage(sheet, sx, sy, sw, sh, left, top, Math.round(width), Math.round(height));
      if(holdingPaper)ctx.restore();
    }
    // Use the same snapped origin and facing as Naru's fingers.
    if(holdingPaper){
      ctx.imageSmoothingEnabled=true;
      ctx.imageSmoothingQuality='high';
      ctx.translate(6,-21);
      ctx.rotate(-.13);
      if(entity.paper==='bag')ctx.drawImage(paper,73,83,290,300,-5,-6,13,14);
      else ctx.drawImage(paper,440,91,411,294,-5,-6,17,13);
    }
    ctx.restore();
  }

  function corpse(ctx, drop) {
    const frame = SPRITES[drop.kind ?? 'wolf'];
    const [x, y, width, height] = frame.source;
    const facing = drop.facing < 0 ? -1 : 1;
    const size = frame.height * 0.82;
    const drawnWidth = size * width / height;
    ctx.save();
    ctx.translate(Math.round(drop.x), Math.round(drop.y - 5));
    ctx.scale(1, 0.56);
    ctx.rotate(facing * Math.PI * 0.49);
    ctx.globalAlpha = 0.78;
    const sheet = worldColored ? (coloredAtlases[frame.atlas] ?? atlases[frame.atlas]) : atlases[frame.atlas];
    ctx.drawImage(sheet, x, y, width, height, -drawnWidth / 2, -size / 2, drawnWidth, size);
    ctx.restore();
  }

  // Downsample once. The shop, inventory and action button share the same pixels.
  const bottles = new Map();
  if(images.flasks){
    for(const [key,x,y,side] of [['loot-tonic',153,132,644],['loot-ether',940,78,730]]){
      const color=makeSurface(96,96);
      const brush=color.getContext('2d');
      brush.imageSmoothingQuality='high';
      brush.drawImage(images.flasks,x,y,side,side,0,0,96,96);
      bottles.set(key,{color,gray:grayscale(color,96,96)});
    }
  }
  let restoredItems = false;

  function paintIcon(canvas, key, variant) {
    delete canvas.dataset.lootArt;
    delete canvas.dataset.landmark;
    delete canvas.dataset.portrait;
    delete canvas.dataset.expression;
    delete canvas.dataset.flask;
    if (paintExpansionItem(canvas, key, restoredItems ? trailColor : trailGray)) return;
    delete canvas.dataset.trailItem;
    delete canvas.dataset.setItem;
    if (key === 'landmark') {
      const crop = landmarkCrop(variant);
      if (!images.landmarks || !crop) return paintOriginalIcon(canvas, 'hand');
      canvas.width = canvas.height = 128;
      canvas.dataset.landmark = variant;
      const brush = canvas.getContext('2d');
      if (!worldColored) brush.filter = 'grayscale(1)';
      brush.drawImage(images.landmarks, ...crop, 0, 0, 128, 128);
      return;
    }
    if(key?.startsWith('weave-')){
      canvas.width=canvas.height=80;
      canvas.dataset.setItem=key;
      if(drawSetItem(canvas.getContext('2d'),restoredItems?setsColor:setsGray,key,0,0,80))return;
    }
    const cell = lootCells.get(key);
    if (cell !== undefined && images.fieldLoot) {
      const size = images.fieldLoot.naturalWidth / 2;
      canvas.width = canvas.height = 96;
      canvas.dataset.lootArt = key;
      const brush = canvas.getContext('2d');
      brush.imageSmoothingQuality = 'high';
      if (!restoredItems && key.startsWith('loot-')) brush.filter = 'grayscale(1)';
      brush.drawImage(images.fieldLoot,cell%2*size,Math.floor(cell/2)*size,size,size,0,0,96,96);
      return;
    }
    if (key === 'firewood') return paintKnot(canvas);
    const bottle=bottles.get(key);
    if(bottle){
      canvas.width=canvas.height=96;
      canvas.dataset.flask=key;
      canvas.getContext('2d').drawImage(restoredItems?bottle.color:bottle.gray,0,0);
      return;
    }
    const frame = itemFrames.indexOf(key);
    if (frame !== -1) {
      canvas.width = canvas.height = 48;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(restoredItems ? itemRestored : itemGray, (frame % 4) * 48, Math.floor(frame / 4) * 48, 48, 48, 0, 0, 48, 48);
      return;
    }
    paintOriginalIcon(canvas, key, variant);
    if (!variant || restoredItems) return;
    const ctx = canvas.getContext('2d');
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    for (let index = 0; index < pixels.data.length; index += 4) {
      const gray = Math.round(0.2126 * pixels.data[index] + 0.7152 * pixels.data[index + 1] + 0.0722 * pixels.data[index + 2]);
      pixels.data.fill(gray, index, index + 3);
    }
    ctx.putImageData(pixels, 0, 0);
  }

  function paintOriginalIcon(canvas, key, variant) {
    if (['gloves', 'vest', 'bow'].includes(key)) {
      paintGearIcon(canvas, key);
      return;
    }
    if (key === 'potion') {
      paintPotion(canvas, variant);
      return;
    }
    const frame = ICON_BOUNDS[key];
    if (!frame) return;
    canvas.width = 48;
    canvas.height = 48;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const factor = 42 / Math.max(frame[2], frame[3]);
    const width = Math.round(frame[2] * factor);
    const height = Math.round(frame[3] * factor);
    ctx.drawImage(icons, ...frame, Math.round((48 - width) / 2), Math.round((48 - height) / 2), width, height);
    ctx.globalCompositeOperation = 'source-atop';
    ctx.globalAlpha = 0.29;
    ctx.fillStyle = ICON_HUES[variant] ?? ICON_HUES[key];
    ctx.fillRect(0, 0, 48, 48);
  }

  function paintPortrait(canvas, id, colored = worldColored, relieved) {
    const frame = SPRITES[id];
    const size=canvas.id==='arrival-face'?144:96;
    canvas.width=canvas.height=size;
    delete canvas.dataset.lootArt;
    delete canvas.dataset.landmark;
    canvas.dataset.portrait=id;
    const ctx=canvas.getContext('2d');
    ctx.imageSmoothingEnabled=true;
    ctx.imageSmoothingQuality='high';
    const atlas=(colored && coloredAtlases[frame.atlas]) || atlases[frame.atlas];
    ctx.drawImage(atlas,...portraitCrop(id),0,2,size,size);
    dialoguePortrait(canvas,id,relieved,colored);
  }

  return { landscape, foreground, actor, corpse, minimapView,
    fieldItem: (ctx,key,x,y,size) => drawSetItem(ctx,worldColored?setsColor:setsGray,key,x,y,size)||drawTrailItem(ctx,worldColored ? trailColor : trailGray,key,x,y,size), paintIcon, paintPortrait, actorHeight: kind => SPRITES[kind].height,
    setItemColors: restored => { restoredItems = restored; }, itemColors: () => restoredItems };
}
