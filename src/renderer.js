import {dropMarker} from './drop-marker.js';
import {guideArrow} from './guide-arrow.js';
import {mapFrame} from './map-frame.js';
import {chartPaper,drawRuler} from './map-scale.js';
import {hiveScene,hitsDish} from './hive-scene.js';
import {drawSlash} from './melee-art.js';
import {bossLayer,faceOverlap} from './boss-layer.js';
import {terrainView} from './landscape.js';
import {actorVisible, WELL_MASK} from './scene-art-layout.js';
import {awaitingContact} from './motion.js';
import {drawBolt} from './projectile.js';
import {speakingFace,shadeConversation,openingFrame,villagerOpacity,childPose} from './conversation-light.js';
import {monsterTitle,monsterHealth,plateStyle} from './monster-plate.js';
import {arrivalCamera,conversationCamera,trioShift} from './arrival.js';
import {drawStatuses} from './status-art.js';
import { drawIncantation } from './enemy-spells.js';
import { routePins, mapLabels, placeMonsterLabel, hudBox, faceBounds, reserveMonsterBar, fitCast } from './map-labels.js';
import { watercourse } from './watercourse.js';
import { WIDE,HORN_RING,SUN_COURT,REGIONS } from './lands.js';
import { shakeOffset } from './impact.js';
import { detailBounds, edgeWaypoint, overviewBounds, travelCamera, travelFocus, heroOffset } from './travel-camera.js';
import { ELITE_AREA, FOREST_BOSS_AREA, INTERACTION_RANGE, PLACES, distance } from './world.js';
import { isVisibleEnemy } from './combat.js';
import { maxHealth } from './state.js';
import { isProvisionDrop, provisionPlace } from './provisions.js';
import { ITEMS, itemRarity, mostDamagedWornSlot, ownsGear } from './items.js';
import { questPlace, trackedQuest, isPatrolDrop, questCategory, questMapMarkers, questMarkers, questMonsterAction } from './quests.js';
import { drawQuestMapIcon } from './quest-map-icons.js';
import { LOOT_RANGE, REVIVAL } from './rules.js';
import { createCombatTextLayer } from './combat-text.js';
import { drawSkillEffect } from './skill-effects.js';
import { drawRevivalLight } from './revival-fx.js';

import { forestOpen, isBoss } from './expansion.js';

function ellipse(ctx, x, y, rx, ry, style, stroke = false) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (stroke) {
    ctx.strokeStyle = style;
    ctx.stroke();
  } else {
    ctx.fillStyle = style;
    ctx.fill();
  }
}

function line(ctx, x1, y1, x2, y2, color, width) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function diamond(ctx, x, y, size, fill) {
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.lineTo(x + size, y);
  ctx.lineTo(x, y + size);
  ctx.lineTo(x - size, y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#222';
  ctx.stroke();
}

const markerOffsets = [[0, 0], [0, -20], [20, 0], [-20, 0], [0, 20], [16, -16], [-16, -16], [16, 16], [-16, 16],
  [0, -34], [34, 0], [-34, 0], [0, 34], [25, -25], [-25, -25], [25, 25], [-25, 25]];

function mapQuestMarker(ctx, x, y, marker, angle) {
  const type = questCategory(marker.id)?.type;
  const tutorial = type === 'tutorial';
  const color = tutorial ? '#8ee5ff' : '#ffdf55';
  const size = marker.tracked ? 11 : 9;
  ctx.save();
  if (!marker.tracked) ctx.globalAlpha = 0.78;
  if (tutorial) {
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.lineTo(x + size, y + size * 0.73);
    ctx.lineTo(x - size, y + size * 0.73);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#222';
    ctx.stroke();
  } else if (type === 'side') {
    ellipse(ctx,x,y,size,size,'#291b38');
    ellipse(ctx,x,y,size-1.5,size-1.5,'#e0baff');
  } else {
    diamond(ctx, x, y, size, color);
  }
  drawQuestMapIcon(ctx, marker.action, x, y + (tutorial ? 2 : 0), marker.tracked ? 8 : 7, '#20242f', angle);
  ctx.restore();
}

function paintMapQuests(ctx, markers, width, height, mapPoint, playerX, playerY) {
  const occupied = [{ x: playerX, y: playerY, gap: 13 }];
  const placed = [];
  for (const marker of markers) {
    const { x: anchorX, y: anchorY } = mapPoint(marker.point);
    if (anchorX < 0 || anchorY < 0 || anchorX > width || anchorY > height) continue;
    const candidates = markerOffsets.map(([dx, dy]) => ({
      x: Math.max(11, Math.min(width - 11, anchorX + dx)),
      y: Math.max(11, Math.min(height - 11, anchorY + dy)),
    }));
    const gap = candidate => Math.min(...occupied.map(other =>
      Math.hypot(candidate.x - other.x, candidate.y - other.y) - other.gap));
    const { x, y } = candidates.find(candidate => gap(candidate) >= 0) ?? candidates.reduce((best, candidate) =>
      gap(candidate) > gap(best) ? candidate : best);
    occupied.push({ x, y, gap: 19 });
    placed.push({ x, y, anchorX, anchorY, marker });
  }
  for (const { x, y, anchorX, anchorY } of placed) {
    if (Math.hypot(x - anchorX, y - anchorY) > 2) line(ctx, anchorX, anchorY, x, y, '#eee4cf', 1);
  }
  for (const { x, y, anchorX, anchorY, marker } of placed) {
    const angle = marker.action === 'travel' ? Math.atan2(anchorY - playerY, anchorX - playerX) : 0;
    mapQuestMarker(ctx, x, y, marker, angle);
  }
  return placed;
}

function label(ctx, text, x, y, color = '#f4f4f4', background = true, size = 12) {
  ctx.font = '700 ' + size + 'px "Malgun Gothic", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (background) {
    const width = ctx.measureText(text).width + 14;
    ctx.fillStyle = '#202020e9';
    ctx.beginPath();
    ctx.roundRect(x - width / 2, y - 9, width, 18, 4);
    ctx.fill();
  }
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function paintMapOverview(canvas, backdrop, game, markers, ratio, damaged, local = false) {
  const width = Math.round(canvas.clientWidth * ratio);
  const height = Math.round(canvas.clientHeight * ratio);
  if (!width || !height) return;
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(width / canvas.clientWidth, 0, 0, height / canvas.clientHeight, 0, 0);
  const open = forestOpen(game);
  const detail=!local && canvas.dataset.detail==='true';
  const mapBounds=detail ? detailBounds(game.player,open,canvas.clientWidth/canvas.clientHeight)
    : overviewBounds(game.player,open,local);
  if(local){
    const side=mapBounds.width*.79;
    Object.assign(mapBounds,{width:side,height:side,x:game.player.x-side/2,y:game.player.y-side/2});
  }
  if (!local && !detail) {
    const units=Math.max(mapBounds.width/canvas.clientWidth,mapBounds.height/canvas.clientHeight);
    const w=units*canvas.clientWidth,h=units*canvas.clientHeight;
    mapBounds.x-=(w-mapBounds.width)/2;
    mapBounds.y-=(h-mapBounds.height)/2;
    mapBounds.width=w; mapBounds.height=h;
  }
  ctx.imageSmoothingEnabled=true;
  ctx.imageSmoothingQuality=local?'low':'high';
  if(local){
    ctx.fillStyle=open?'#172c22':'#262527';
    ctx.fillRect(0,0,canvas.clientWidth,canvas.clientHeight);
  }else chartPaper(ctx,canvas.clientWidth,canvas.clientHeight,mapBounds,open,detail);
  ctx.drawImage(backdrop, (mapBounds.x-WIDE.x)*.32, (mapBounds.y-WIDE.y)*.32, mapBounds.width*.32, mapBounds.height*.32,
    0, 0, canvas.clientWidth, canvas.clientHeight);
  const scaleX = canvas.clientWidth / mapBounds.width;
  const scaleY = canvas.clientHeight / mapBounds.height;
  const mapPoint = point => ({ x: (point.x - mapBounds.x) * scaleX, y: (point.y - mapBounds.y) * scaleY });
  for (const area of open ? [ELITE_AREA, FOREST_BOSS_AREA,HORN_RING,SUN_COURT] : [ELITE_AREA,HORN_RING]) {
    const at = mapPoint(area);
    const dangerArea = [at.x, at.y, area.width * scaleX, area.height * scaleY];
    ctx.fillStyle = '#983b5180';
    ctx.fillRect(...dangerArea);
    ctx.save();
    ctx.strokeStyle = '#f4a6a4';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 2]);
    ctx.strokeRect(...dangerArea);
    ctx.restore();
  }
  const merchant = PLACES.merchant;
  const { x: shopX, y: shopY } = mapPoint(merchant);
  ctx.fillStyle = '#263139';
  ctx.fillRect(Math.round(shopX) - 4, Math.round(shopY) - 4, 8, 8);
  ctx.fillStyle = '#83d0c3';
  ctx.fillRect(Math.round(shopX) - 2, Math.round(shopY) - 2, 4, 4);
  const smith = PLACES.smith;
  const { x: smithX, y: smithY } = mapPoint(smith);
  ellipse(ctx, smithX, smithY, 3.5, 3.5, '#30252e');
  ellipse(ctx, smithX, smithY, 2.25, 2.25, '#efb280');
  if (damaged) {
    ctx.lineWidth = 2;
    ellipse(ctx, smithX, smithY, 6, 6, '#efb280', true);
  }
  let edgeIcon;
  const { x: playerX, y: playerY } = mapPoint(game.player);
  const waypoint=markers.find(m=>m.tracked && m.active);
  if(waypoint){
    const start={x:playerX,y:playerY};
    const target=mapPoint(waypoint.point);
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const end=edgeWaypoint(start,target,w,h);
    const angle=Math.atan2(target.y-playerY,target.x-playerX);
    const outside=target.x<0||target.y<0||target.x>w||target.y>h;
    if(waypoint.path?.length){
      ctx.save();
      ctx.beginPath();ctx.moveTo(playerX,playerY);
      for(const p of waypoint.path){const {x,y}=mapPoint(p);ctx.lineTo(x,y);}
      ctx.lineJoin='round';ctx.lineCap='round';
      ctx.strokeStyle='#352436b0';ctx.lineWidth=4;ctx.stroke();
      ctx.strokeStyle=local?'#96dbff':'#ffdc80';ctx.lineWidth=2;ctx.setLineDash([4,4]);ctx.stroke();ctx.restore();
    } else if((local || waypoint.action==='travel') && distance(start,end)>(local?5:24)){
      ctx.save();
      ctx.setLineDash([2,4]);
      ctx.lineCap='round';
      line(ctx,playerX,playerY,end.x,end.y,'#382b2a',4);
      line(ctx,playerX,playerY,end.x,end.y,local?'#96dbff':'#fff1c7',1.8);
      ctx.restore();
    }
    if(!local && detail && outside){
      edgeIcon={...end,radius:13};
      mapQuestMarker(ctx,end.x,end.y,{...waypoint,action:'travel'},angle);
    }
  }
  const onMap = point => {
    const {x,y}=mapPoint(point);
    return x>=0 && y>=0 && x<=canvas.clientWidth && y<=canvas.clientHeight;
  };
  const pins=local ? [] : paintMapQuests(ctx, routePins(markers,onMap), canvas.clientWidth, canvas.clientHeight, mapPoint, playerX, playerY);
  if (!local) {
    const icons=[...pins.map(({x,y})=>({x,y,radius:12})),{x:playerX,y:playerY,radius:7},
      {x:shopX,y:shopY,radius:5},{x:smithX,y:smithY,radius:6}];
    if(edgeIcon)icons.push(edgeIcon);
    const names=[];
    const name=(point,text,tint,side=0,region=false)=>{
      ctx.font='700 11px "Malgun Gothic", sans-serif';
      names.push({...mapPoint(point),text,tint,side,region,width:ctx.measureText(text).width+14});
    };
    for(const m of markers) if(m.tracked && [PLACES.well,PLACES.workshop].includes(m.point))
      name(m.point,m.point.name,'#ffdf88',1);
    if(!detail) for(const [key,l] of Object.entries(REGIONS)){
      if(key==='north'&&!open)continue;
      name({x:l.x+l.w*.5,y:l.y+l.h*.5},l.name,'#f5e4bf',0,true);
    }
    if(detail||canvas.clientWidth>470) name({x:292,y:-62},open?'방울다리':'끊어진 다리','#f9e4ac');
    if(detail||canvas.clientWidth>470) name({x:1495,y:504},'흰꽃나무','#f9e4ac');
    if(detail)name(smith,'대장간','#ffd1a5',-1);
    if(detail)name(merchant,'상점','#b9ebdf',1);
    const labels=mapLabels(canvas.clientWidth,canvas.clientHeight,names,icons);
    for (const box of labels) label(ctx,box.text,box.x,box.y,box.tint,true,11);
    const obstacles=[...icons,...labels];
    for(const step of waypoint?.path??[]) {
      if(onMap(step)) obstacles.push({...mapPoint(step),radius:6});
    }
    drawRuler(ctx,canvas.clientWidth,canvas.clientHeight,scaleX,obstacles);
  }
  if(local){
    // The compass points north. The centre arrow follows the last heading.
    const facing=game.player.facing;
    ctx.save();
    ctx.translate(playerX,playerY);
    ctx.rotate(Math.atan2(facing.y,facing.x)+Math.PI/2);
    ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(4,5);ctx.lineTo(0,3);ctx.lineTo(-4,5);ctx.closePath();
    ctx.lineJoin='round';ctx.lineWidth=2;ctx.strokeStyle='#fffae7';ctx.stroke();
    ctx.fillStyle='#292a29';ctx.fill();ctx.restore();
  }else diamond(ctx, playerX, playerY, 4.5, '#fff');
}

function drawQuestMarkers(ctx, game, id, place, nameY) {
  const marks = questMarkers(game, id);
  ctx.save();
  ctx.font = '900 22px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#242424';
  for (const [index, mark] of marks.entries()) {
    const x = place.x + (index - (marks.length - 1) / 2) * 17;
    const y = nameY - 20;
    const glyph = mark === 'offer' ? '!' : '?';
    ctx.fillStyle = mark === 'pending' ? '#bcbcbc' : '#ffdf55';
    ctx.strokeText(glyph, x, y);
    ctx.fillText(glyph, x, y);
  }
  ctx.restore();
}

function dodgeDust(ctx,effect,progress) {
  const trail=effect.trail;
  const alpha=ctx.globalAlpha;
  for(let i=Math.max(0,trail.length-5);i<trail.length;i++){
    const a=trail[i-1] ?? effect,b=trail[i],age=trail.length-1-i;
    const lift=(i%2?3:0)+age*1.6;
    ctx.globalAlpha=alpha*(1-age*.17)*Math.min(1,4*(1-progress));
    const x=Math.round(a.x),y=Math.round(a.y-lift);
    ctx.fillStyle='#574f4a';
    ctx.fillRect(x-2,y-2,5,4);
    ctx.fillStyle='#ece4d7';
    ctx.fillRect(x-2,y-3,4,3);
    ctx.fillRect(x+3,y-5,2,2);
    if(age<2)line(ctx,x,y,b.x,b.y-lift,'#e0d9cb',1.5);
  }
}

export function drawEffects(ctx, effects, reducedMotion=false) {
  for (const effect of effects) {
    if (effect.type === 'damage' || effect.life > effect.duration) continue;
    const progress = 1 - effect.life / effect.duration;
    ctx.save();
    ctx.globalAlpha = Math.min(1, 1.2 - progress);
    if (effect.type.startsWith('skill-')) {
      drawSkillEffect(ctx, effect, progress);
    } else if (effect.type === 'projectile' && effect.role) {
      drawBolt(ctx,effect,progress,reducedMotion);
    } else if (effect.type === 'projectile') {
      const x = effect.x + (effect.tx - effect.x) * progress;
      const y = effect.y + (effect.ty - effect.y) * progress - 24;
      const next = Math.min(1, progress + 0.14);
      line(ctx, x, y, effect.x + (effect.tx - effect.x) * next, effect.y + (effect.ty - effect.y) * next - 24, '#f6f6f6', 2.4);
    } else if (effect.type === 'dodge') {
      if(!reducedMotion)dodgeDust(ctx,effect,progress);
    } else if (effect.type === 'slash') {
      drawSlash(ctx,effect,progress,reducedMotion);
    } else if (effect.type === 'weapon-impact') {
      const angle = Math.atan2(effect.ty - effect.y, effect.tx - effect.x);
      ctx.fillStyle = '#f6dea9';
      for (let index = 0; index < 5; index++) {
        const direction = angle + (index - 2) * 0.49;
        const radius = 4 + (12 + index * 2) * progress;
        const x = Math.round(effect.tx + Math.cos(direction) * radius);
        const y = Math.round(effect.ty - 26 + Math.sin(direction) * radius);
        ctx.fillRect(x, y, progress < 0.32 ? 3 : 2, 2);
      }
    } else if (effect.type === 'impact') {
      const x = effect.tx;
      const y = effect.ty - 25;
      for (let i = 0; i < 5; i++) {
        const angle = 0.4 + i * 1.26;
        const radius = 3 + progress * 23;
        const px = x + Math.cos(angle) * radius;
        const py = y + Math.sin(angle) * radius;
        line(ctx, px, py, px + Math.cos(angle) * 6, py + Math.sin(angle) * 6, '#f1e4d3', 2);
      }
    } else {
      const tone = effect.type === 'restore' ? '#a5b58c' : '#f0f0f0';
      ctx.lineWidth = 2.2;
      ellipse(ctx, effect.tx ?? effect.x, effect.ty ?? effect.y, 7 + 37 * progress, 5 + 20 * progress, tone, true);
    }
    ctx.restore();
  }
}

function placeLabelPoint(art, game, id, nearby) {
  const place = PLACES[id];
  if (place.kind === 'person') return { x: place.x, y: place.y - art.actorHeight(id) - 10 };
  if (id === 'well' && (nearby === id || provisionPlace(game) === id || ['inspect', 'repair'].includes(game.quests.well))) {
    return { x: place.x, y: place.y + 40 };
  }
  if(id==='apiary' && game.quests.apiary!=='done' && distance(game.player,place)<325)
    return {x:place.x,y:place.y-177};
  if(id==='hive' && (nearby===id || game.quests.apiary==='water'))
    return {x:place.x,y:place.y-146};
  if(place.kind==='site' && (nearby===id || provisionPlace(game)===id || questPlace(game,trackedQuest(game))===id))
    return {x:place.x,y:nearby===id?Math.min(place.y-22,game.player.y-art.actorHeight(game.player.classId)-18):place.y-22};
  if (id === 'graytree' && forestOpen(game) && (nearby === id || game.quests.forest === 'inspect')) {
    return { x: place.x, y: place.y + 23 };
  }
  if (id === 'workshop' && (nearby === id || provisionPlace(game) === id || game.quests.well === 'workshop')) {
    return { x: place.x, y: place.y + 25 };
  }
  return null;
}

function worldQuestIcon(ctx, action, x, y, color, angle = 0) {
  ctx.beginPath();
  ctx.roundRect(x - 10, y - 10, 20, 20, 4);
  ctx.fillStyle = '#22202e';
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.stroke();
  drawQuestMapIcon(ctx, action, x, y, 13, color, angle);
}

function worldPlaceQuests(ctx, art, game, id, nearby, markers) {
  const place = PLACES[id];
  const labelPoint = placeLabelPoint(art, game, id, nearby);
  if (!labelPoint) return;
  ctx.font = '700 12px "Malgun Gothic", sans-serif';
  const start = labelPoint.x + ctx.measureText(place.name).width / 2 + 18;
  const goals = markers.filter(marker => marker.point === place);
  const actions = new Map();
  for (const marker of goals) if (!actions.has(marker.action)) actions.set(marker.action, marker);
  [...actions.values()].forEach((marker, index) => {
    const color = questCategory(marker.id)?.type === 'main' ? '#ffdf55' : '#8ee5ff';
    worldQuestIcon(ctx, marker.action, start + index * 24, labelPoint.y, color);
  });
}

function directionArrow(ctx, player, marker, obstacles, art, child, open) {
  const blocked = obstacles.slice();
  for (const id of ['caretaker','trainer','smith','merchant','ranger']) {
    if (id === 'ranger' && !open) continue;
    const {x,y} = PLACES[id];
    if (Math.abs(x-player.x)>170 || Math.abs(y-player.y)>225) continue;
    const top = y-art.actorHeight(id);
    blocked.push({left:x-20,right:x+20,top,bottom:y},
      {left:x-43,right:x+43,top:top-36,bottom:top+1,feet:y});
  }
  if (child) blocked.push({left:child.x-18,right:child.x+18,top:child.y-45,bottom:child.y});
  const {x,y,angle} = guideArrow(player,marker.point,blocked);
  const tint = '#75ceff';
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(10,0);
  ctx.lineTo(-6,-9);
  ctx.lineTo(-2,0);
  ctx.lineTo(-6,9);
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#2b2230';
  ctx.stroke();
  ctx.fillStyle = tint;
  ctx.fill();
  ctx.restore();
}

// Separate overlapping actors in the close-up only. Collision and saved coordinates stay unchanged.
function conversationOffset(player,place,amount){
  const dx=player.x-place.x;
  return (dx<0?-1:1)*Math.max(0,52-Math.abs(dx))*amount/2;
}

function drawWorld(ctx, art, paintBoss, game, nearby, reducedMotion, markers, phase, zoom, obstacles, hud, offset) {
  const activeMarkers = markers.filter(marker => marker.active && marker.action !== 'travel');
  const player = game.player;
  const bloom = phase === 'color' && !reducedMotion && game.effects.find(e=>e.type==='restore' && e.restoresWorld);
  const wave = bloom && { x:bloom.x, y:bloom.y-42, radius: 36 + 1700 * (1-bloom.life/bloom.duration)**1.65 };
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  art.landscape(ctx, phase, wave, game.arrival!==undefined || game.arrivalZoom>0);
  ctx.restore();
  watercourse(ctx,game,phase,reducedMotion,wave);
  if (wave) {
    ctx.save();
    ctx.lineWidth=3;
    ellipse(ctx,wave.x,wave.y,wave.radius,wave.radius*.76,'#fff1b891',true);
    for(let i=0;i<48;i++) {
      const t=i*Math.PI/24;
      const r=wave.radius - 14*(i%5);
      if(r<12) continue;
      ctx.fillStyle=i%3===0?'#fff4b6':'#caeac5';
      ctx.fillRect(Math.round(wave.x+Math.cos(t)*r),Math.round(wave.y+Math.sin(t)*r*.76),3,3);
    }
    ctx.restore();
  }
  if (phase!=='color' && player.y<190 && Math.abs(player.x-292)<75) {
    label(ctx,'방울다리 · 통행 불가',292,-90,'#f6dfad',true,14);
  }
  const bounds=terrainView(ctx);
  const face=faceBounds(player,art.actorHeight(player.classId));
  if(!game.fallen)obstacles.push({...face,bottom:player.y+3});
  const actors = art.foreground(ctx, phase, player);
  hiveScene(ctx,bounds,PLACES.hive,actors,game,phase==='color',reducedMotion);
  const floating = [];
  const plates = [];
  const bars=[];
  for (const drop of game.drops) {
    if(awaitingContact(game.effects,drop)){
      actors.push({y:drop.y,draw(){
        art.actor(ctx,drop.kind,{x:drop.x,y:drop.y,facing:{x:drop.facing,y:0}},false,game.time);
      }});
      continue;
    }
    const patrol = isPatrolDrop(game, drop);
    const supply = isProvisionDrop(game, drop);
    const questCorpse = patrol || supply || drop.echo;
    const gear = ITEMS[drop.gear];
    const newGear = gear && !ownsGear(player, drop.gear);
    const special = newGear && gear.rarity;
    const marker = questCorpse ? '#f8d384' : newGear ? itemRarity(gear).color : '#e8e8e8';
    actors.push({ y: drop.y - 1, draw() {
      ellipse(ctx, drop.x, drop.y + 2, 14, 5, '#242424a8');
      art.corpse(ctx, drop);
      if (special) {
        const tint = itemRarity(gear).color;
        const x = Math.round(drop.x) + 24;
        const y = Math.round(drop.y) - 13;
        ctx.save();
        ctx.fillStyle = '#181623ef';
        ctx.fillRect(x-14,y-14,28,28);
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = tint;
        ctx.strokeRect(x-13,y-13,26,26);
        art.fieldItem(ctx,gear.icon,x-12,y-12,24);
        ctx.restore();
      } else if (!questCorpse) diamond(ctx, drop.x, drop.y - 12, 4, marker);
    } });
    const withinReach = distance(player, drop) <= LOOT_RANGE && game.auto.state === 'off';
    if (questCorpse) {
      const at = dropMarker(drop, player, special);
      // Keep nearby monsters' names clear of the entire loot target.
      obstacles.push({left:at.x-13,right:at.x+13,top:at.y-13,bottom:at.y+13});
      if (withinReach) obstacles.push({left:drop.x-19,right:drop.x+19,top:drop.y-18,bottom:drop.y+4});
      floating.push(() => worldQuestIcon(ctx, 'loot', at.x, at.y, marker));
    } else if (withinReach && newGear) {
      floating.push(() => {
        const text = special ? itemRarity(gear).label + ' · ' + gear.name : itemRarity(gear).label + ' 장비 조사';
        const overlaps = drop.y-38 < face.bottom && drop.y-22 > face.top && Math.abs(drop.x-player.x)<82;
        label(ctx, text, drop.x, overlaps ? drop.y+18 : drop.y-30, marker, true, 10);
      });
    }
  }
  const trio=game.talkChild && game.talkZoom>0 && game.talkPlace==='caretaker';
  const shift=trio?trioShift(player,PLACES.caretaker,game.talkZoom):null;
  const child=childPose(game,PLACES.caretaker);
  if(child){
    actors.push({y:child.y,draw(){
      ctx.save();
      ctx.globalAlpha=child.alpha;
      art.actor(ctx,'child',child,false,game.time);
      ctx.restore();
    }});
  }
  for (const id of ['caretaker', 'trainer', 'merchant', 'smith', ...(forestOpen(game) ? ['ranger'] : [])]) {
    const place = PLACES[id];
    const opacity=villagerOpacity(game,id);
    if(!opacity)continue;
    if(actorVisible(bounds,place))actors.push({ y: place.y, draw() {
      ctx.save();
      const overlap = Math.hypot((place.x-player.x)/36, (place.y-player.y)/51);
      const talk=game.talkZoom && game.talkPlace===id;
      ctx.globalAlpha = opacity*(talk ? 1 : Math.max(.28,Math.min(1,overlap)));
      if(id==='caretaker' && game.arrivalZoom)ctx.translate(-6*game.arrivalZoom,0);
      if(talk)ctx.translate(-(shift?.x??conversationOffset(player,place,game.talkZoom)),-(shift?.y??0));
      const facing=talk ? (player.x<place.x?-1:1) : (id==='trainer'?-1:1);
      art.actor(ctx, id, { ...place, facing: { x:facing, y:0 } }, false, game.time);
      ctx.restore();
    } });
    floating.push(() => {
      const { y } = placeLabelPoint(art, game, id, nearby);
      label(ctx, place.name, place.x, y, nearby === id ? '#fff' : '#ddd');
      if (id === 'merchant') label(ctx, '◈ 상점', place.x, y - 17, '#f2cb81', true, 11);
      else if (id === 'smith' && !questMarkers(game, id).length) label(ctx, '◆ 대장간', place.x, y - 17, '#efb280', true, 11);
      else drawQuestMarkers(ctx, game, id, place, y);
      worldPlaceQuests(ctx, art, game, id, nearby, activeMarkers);
    });
  }
  for (const monster of game.monsters.filter(enemy => enemy.health > 0 && (isVisibleEnemy(game, enemy) ||
    (enemy.returning && (enemy.x >= 0 && enemy.y >= 0 || forestOpen(game)) && enemy.kind !== 'echo')))) {
    if(Math.abs(monster.x-player.x)>930||Math.abs(monster.y-player.y)>740)continue;
    if (monster.returning) {
      floating.push(() => label(ctx, '귀환 중', monster.x, monster.y - art.actorHeight(monster.kind) - 10, '#cbd6db'));
    }
    const selected = monster.id === game.selectedId;
    const inView=actorVisible(bounds,monster);
    if (inView && monster.kind === 'echo') ellipse(ctx, monster.x, monster.y + 1, 21, 8, '#46e6db54');
    if(inView)actors.push({ y: monster.y, draw() {
      const walking = monster.moving && !monster.windup;
      const overlap=isBoss(monster.kind) && !game.fallen && !game.revival &&
        faceOverlap(player,art.actorHeight(player.classId),monster,art.actorHeight(monster.kind));
      if(overlap)paintBoss(ctx,overlap,g=>art.actor(g,monster.kind,monster,walking,game.time));
      else art.actor(ctx, monster.kind, monster, walking, game.time);
      drawStatuses(ctx,game,monster,art.actorHeight(monster.kind),reducedMotion);
    } });
    const objective = activeMarkers.find(marker => marker.point === monster);
    const action = questMonsterAction(game, monster) ?? objective?.action;
    const nearbyObjective = action && (objective || distance(player, monster) <= 245);
    if (!monster.returning && (selected || monster.target || isBoss(monster.kind) || nearbyObjective)) {
      const above = monster.y - art.actorHeight(monster.kind) + 1;
      const {below,barY}=reserveMonsterBar(monster,above,hud,face,action,bars);
      obstacles.push(bars.at(-1));
      const priority = selected || monster.target || isBoss(monster.kind);
      const drawPlate = () => {
        const scale = Math.max(1, 1 / zoom);
        const style=plateStyle(selected,isBoss(monster.kind));
        const life = monster.health / monster.hp;
        const text = 'Lv. ' + monster.level + ' ' + monster.name;
        ctx.save();
        ctx.font = '700 13px "Malgun Gothic", sans-serif';
        const casting=monster.casting;
        const spellWidth=casting?Math.max(108,ctx.measureText(casting.name+' 0.0초').width+18)*scale:0;
        const width=Math.max((ctx.measureText(text).width+18)*scale,spellWidth);
        const anchor=below ? barY+14+10*scale : barY-10-10*scale;
        const point=placeMonsterLabel(monster.x,anchor,width,scale,obstacles,{below,casting,priority}) ??
          (casting && fitCast(monster,above,width,spellWidth,scale,obstacles,bounds));
        if(point) {
          const {x,y,castY}=point;
          if(casting)drawIncantation(ctx,casting,x,castY,zoom);
          const t = ctx.getTransform();
          ctx.setTransform(t.a * scale, 0, 0, t.d * scale,
            Math.round(t.a * x + t.e), Math.round(t.d * y + t.f));
          if(!point.compact)monsterTitle(ctx,text,style);
        }
        ctx.restore();
        monsterHealth(ctx,monster.x,barY,life,style);
        if (action) worldQuestIcon(ctx, action, monster.x - 33, barY + 1.5, '#8ee5ff');
      };
      if (monster.casting || selected) plates.unshift(drawPlate);
      else if (priority) plates.splice(1,0,drawPlate);
      else plates.push(drawPlate);
    }
  }
  floating.push(...plates);
  actors.push({ y: player.y, draw() {
    const elapsed = game.revival?.elapsed;
    const arrived = game.revival && elapsed >= game.revival.arrival;
    const rise = arrived && !game.revival.reducedMotion ? Math.min(1, Math.max(0, (elapsed - game.revival.arrival - 0.12) / 0.46)) : 1;
    const fallen = game.fallen ? (game.fallElapsed ?? REVIVAL.fallDuration) / REVIVAL.fallDuration : 1 - rise;
    if (game.revival) drawRevivalLight(ctx, player, game.revival);
    ctx.save();
    if(offset)ctx.translate(offset.x,offset.y);
    if (fallen > 0 && !reducedMotion) {
      const fall = fallen * (2 - fallen);
      ctx.translate(player.x, player.y);
      ctx.scale(1, 1 - fall * 0.36);
      ctx.rotate(fall * (player.facing.x < 0 ? -1.36 : 1.36));
      ctx.translate(-player.x, -player.y);
    }
    if (game.revival && !game.fallen) ctx.globalAlpha = 0.25 + 0.75 * rise;
    if(game.arrivalZoom)ctx.translate(6*game.arrivalZoom,0);
    const partner=game.talkZoom && PLACES[game.talkPlace];
    if(partner?.kind==='person')ctx.translate(shift?.x??conversationOffset(player,partner,game.talkZoom),shift?.y??0);
    const actor=partner ? {...player,pose:null,facing:{x:player.x<partner.x?1:-1,y:0}} : player;
    art.actor(ctx, player.classId, actor, !partner && !game.revival && !game.fallen && game.walking, game.time, game.walkPhase, reducedMotion);
    drawStatuses(ctx,game,player,art.actorHeight(player.classId),reducedMotion);
    ctx.restore();
  } });
  if (!game.fallen && !game.revival && player.health < maxHealth(player)) {
    const x=player.x+(offset?.x??0);
    const y=player.y+(offset?.y??0)-art.actorHeight(player.classId)-7;
    obstacles.push({left:x-18,right:x+18,top:y-3,bottom:y+6});
    floating.push(() => {
      ctx.fillStyle = '#292929';
      ctx.fillRect(x - 15, y, 30, 3);
      ctx.fillStyle = '#ededed';
      ctx.fillRect(x - 15, y, 30 * player.health / maxHealth(player), 3);
    });
  }

  actors.sort((first, second) => first.y - second.y);
  for (const actor of actors) actor.draw();
  if(game.arrival!==undefined || game.talkZoom>0){
    const intro=game.arrival!==undefined;
    const place=intro?PLACES.caretaker:PLACES[game.talkPlace];
    const openingShift=6*(game.arrivalZoom||0);
    const offset=openingShift+(intro || !place ? 0 : shift?.x??conversationOffset(player,place,game.talkZoom));
    shadeConversation(ctx,speakingFace(game,place,offset,art.actorHeight,shift?.y));
    return;
  }
  const guide = markers.find(marker => marker.active && marker.tracked);
  if (guide && guide.point !== PLACES[nearby] && !game.fallen && !game.revival && !player.lastHit && !game.attackIntent &&
      game.auto.state === 'off' && distance(player, guide.point) > (guide.action === 'travel' || guide.path ? 24 : 110)) {
    directionArrow(ctx,player,guide,obstacles,art,child,forestOpen(game));
  }
  drawEffects(ctx, game.effects, reducedMotion);
  for (const draw of floating) draw();
  for (const id of ['well', 'workshop', 'graytree', ...Object.keys(PLACES).filter(id=>PLACES[id].kind==='site')]) {
    const point = placeLabelPoint(art, game, id, nearby);
    if (point) {
      const supply = provisionPlace(game) === id;
      label(ctx, PLACES[id].name, point.x, point.y, supply ? '#f8d384' : '#f4f4f4');
      worldPlaceQuests(ctx, art, game, id, nearby, activeMarkers);
    }
  }
  for (const { action, point } of activeMarkers) {
    if (action === 'search' && !Object.values(PLACES).includes(point))
      worldQuestIcon(ctx, action, point.x, point.y - 14, '#e7cf90');
  }
}

export function createRenderer(canvas, miniMap, surface, largeMap, art) {
  const ctx = surface.getContext('2d');
  const paintBoss=bossLayer();
  const miniChanged=mapFrame(miniMap,true);
  const overviewChanged=mapFrame(largeMap,false);
  const placeDialog = document.getElementById('place-dialog');
  let talkPanel;
  const panels = document.querySelectorAll(
    '#game-hud .vitals, #target-banner, #zone, #map-toggle, .quick-menu, #quest-tracker, #skill-bar, #interaction-hint, #toast, #loot-log'
  );
  const combatText = createCombatTextLayer(document.getElementById('combat-text'));
  let camera = { x: 0, y: 0, zoom: 1, left: 0, top: 0 };
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let heldFrame=null,heldGame=null;
  surface.addEventListener('contextrestored',()=>{heldFrame=null;});
  function render(game, nearby, shakeStrength = 1) {
    const rect = canvas.getBoundingClientRect();
    const frame=openingFrame(game,rect,surface,prefersReducedMotion.matches);
    if(frame && heldGame===game && heldFrame===frame)return;
    heldGame=frame?game:null;
    heldFrame=frame;
    const ratioX = surface.width / rect.width;
    const ratioY = surface.height / rect.height;
    const base = travelCamera(game.player, rect.width, rect.height, forestOpen(game), ratioX, ratioY);
    const opening = arrivalCamera(base,game.player,rect.width,rect.height,game.arrivalZoom);
    const point=PLACES[game.talkPlace];
    // Keep the last bounds while the dialog fades out. A closed dialog has zero size.
    if (point?.focus && placeDialog?.open) {
      const box=placeDialog.getBoundingClientRect();
      talkPanel={left:box.left-rect.left,top:box.top-rect.top};
    }
    const view = conversationCamera(opening,game.player,point,rect.width,rect.height,game.talkZoom,
      game.talkChild && game.talkPlace==='caretaker',talkPanel);
    const { zoom } = view;
    const shift = shakeOffset(game.hitShake, game.time, prefersReducedMotion.matches, shakeStrength);
    const x = view.x - shift.x / zoom, y = view.y - shift.y / zoom;
    camera = { x, y, zoom, left: rect.left, top: rect.top };
    canvas.dataset.camera = [x, y, zoom].join(',');
    ctx.setTransform(ratioX * zoom, 0, 0, ratioY * zoom, Math.round(-x * ratioX * zoom), Math.round(-y * ratioY * zoom));
    ctx.imageSmoothingEnabled = false;
    const questGoals = questMapMarkers(game);
    const phase = forestOpen(game) ? 'color' : game.quests.well === 'restored' ? 'moss' : 'gray';
    const hud = [];
    for(const panel of panels){
      if (panel.hidden || (panel.id==='loot-log' && !panel.childElementCount)) continue;
      const box=hudBox(panel.getBoundingClientRect(),camera);
      if(box && getComputedStyle(panel).visibility==='visible')hud.push(box);
    }
    const obstacles = [
      {left:-Infinity, right:Infinity, top:-Infinity, bottom:y},
      {left:-Infinity, right:Infinity, top:y+rect.height/zoom, bottom:Infinity},
      {left:-Infinity, right:x, top:-Infinity, bottom:Infinity},
      {left:x+rect.width/zoom, right:Infinity, top:-Infinity, bottom:Infinity},
    ];
    const plateStart = obstacles.length;
    obstacles.push(...hud);
    const offset=view===base ? heroOffset(game.player,ctx.getTransform(),
      travelFocus(rect.width,rect.height),shift,ratioX,ratioY) : null;
    drawWorld(ctx, art, paintBoss, game, nearby, prefersReducedMotion.matches, questGoals, phase, zoom, obstacles, hud, offset);
    const cast=game.monsters.find(m=>m.casting)?.casting?.name??'';
    if(canvas.dataset.enemyCast!==cast)canvas.dataset.enemyCast=cast;
    canvas.dataset.skillEffect = game.effects.findLast(effect => effect.type.startsWith('skill-'))?.type ?? '';
    combatText(game.effects, camera, prefersReducedMotion.matches, obstacles, plateStart);
    const mapRatio = Math.min(2, window.devicePixelRatio || 1);
    const mapArt = art.minimapView(phase);
    // Supersample the small moving map even on 1x screens. Keep the large map at native density.
    const damaged=Boolean(mostDamagedWornSlot(game.player));
    if (miniChanged(mapArt,game.player,questGoals,2,damaged))
      paintMapOverview(miniMap,mapArt,game,questGoals,2,damaged,true);
    if (largeMap.closest('dialog').open && overviewChanged(mapArt,game.player,questGoals,mapRatio,damaged))
      paintMapOverview(largeMap,mapArt,game,questGoals,mapRatio,damaged);
  }

  function worldPoint(clientX, clientY) {
    return { x: (clientX - camera.left) / camera.zoom + camera.x, y: (clientY - camera.top) / camera.zoom + camera.y };
  }

  const wellPath = new Path2D();
  for (const [x,y] of WELL_MASK.points) wellPath.lineTo(x,y);
  wellPath.closePath();

  function placeAt(game, point, nearby) {
    const reachable = Object.keys(PLACES).filter(id => distance(game.player, PLACES[id]) <= INTERACTION_RANGE);
    ctx.save();
    ctx.font = '700 12px "Malgun Gothic", sans-serif';
    const named = reachable.find(id => {
      const text = placeLabelPoint(art, game, id, nearby);
      return text && Math.abs(point.y - text.y) <= 12 &&
        Math.abs(point.x - text.x) <= ctx.measureText(PLACES[id].name).width / 2 + 10;
    });
    // Pointer coordinates already include camera zoom and device scaling.
    ctx.resetTransform();
    const wellHit = reachable.includes('well') && ctx.isPointInPath(wellPath, point.x, point.y);
    ctx.restore();
    if (named) return named;
    if (wellHit) return 'well';
    return reachable.find(id => {
      const place = PLACES[id];
      if (id === 'workshop' && Math.abs(point.x-place.x) <= 25 &&
          point.y >= place.y-100 && point.y <= place.y) return true;
      if(id==='hive' && hitsDish(point,place))return true;
      // The navigation point is the clear space in front of the prop.
      if((id==='apiary'||id==='hive') && Math.abs(point.x-place.x)<(id==='apiary'?65:52)
          && point.y<place.y && point.y>place.y-(id==='apiary'?170:140))return true;
      const body = { x: place.x, y: place.y - (place.kind === 'person' ? 26 : 0) };
      return distance(point, body) < 34;
    });
  }

  return { render, worldPoint, placeAt, paintIcon: art.paintIcon, paintPortrait: art.paintPortrait,
    setItemColors: art.setItemColors, itemColors: art.itemColors };
}
