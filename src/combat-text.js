import { SPRITES } from './scene-art-layout.js';

const labels = {crit:'치명타', crush:'강타', resist:'저항'};
export function combatLabel({tone, outcome, value}) {
  if (outcome === 'miss') return '빗나감';
  if (outcome === 'resist') return labels.resist;
  const prefix = tone === 'heal' ? '+' : tone === 'hurt' ? '−' : '';
  return (outcome ? labels[outcome] + ' ' : '') + prefix + value;
}

export function showCombatText(game, target, value, tone, outcome = null) {
  if (!(value > 0) && tone !== 'resist' && outcome !== 'miss') return;
  const nearby = game.effects.filter(effect => effect.type === 'damage' &&
    Math.abs(effect.x - target.x) < 26 && Math.abs(effect.y - target.y) < 26);
  if (nearby.length >= 4) {
    const oldest = nearby.find(e => !e.outcome) ?? nearby[0];
    nearby.splice(nearby.indexOf(oldest), 1);
    game.effects.splice(game.effects.indexOf(oldest), 1);
  }
  const lane = [0,1,2,3].find(i => !nearby.some(e => e.lane === i)) ?? 0;
  const duration = tone === 'skill' ? 1.05 : 0.92;
  game.effects.push({
    type: 'damage', id: ++game.effectSerial, tone, outcome, value: Math.ceil(value), x: target.x, y: target.y,
    lane, head: SPRITES[target.kind ?? target.classId]?.height ?? (target.kind === 'training' ? 53 : 62), life: duration, duration,
  });
}

export function textMargin(width, textWidth) {
  return Math.min(width / 2, Math.ceil(textWidth * .685) + 4);
}

// Reserve the peak size so the pop animation cannot cover a neighbouring hit.
// Keep offsets on the label rather than closing the gap when older hits expire.
export function placeCombatLabel(anchor, bounds, occupied, previous) {
  const {width,height}=bounds;
  const {x,y,w,h,side}=anchor;
  const fit=(dx,dy)=>({
    x:Math.round(Math.max(w,Math.min(width-w,x+dx))),
    y:Math.round(Math.max(h,Math.min(height-h,y+dy))), w,h,
  });
  const free=box=>occupied.every(other=>
    Math.abs(box.x-other.x)>=w+other.w-.5 || Math.abs(box.y-other.y)>=h+other.h-.5);
  if (previous) {
    const held=fit(previous.dx,previous.dy);
    if(free(held)) return {...held,dx:previous.dx,dy:previous.dy};
  }
  let candidate=fit(0,0);
  if (!free(candidate)) {
    // A diagonal gap between the HUD and the previous hit can be much
    // closer than any available position along a single axis.
    const xs=[0], ys=[0];
    for(const other of occupied) {
      xs.push(other.x-x+side*(w+other.w),other.x-x-side*(w+other.w));
      ys.push(other.y-y-h-other.h,other.y-y+h+other.h);
    }
    let best=Infinity;
    for(const dy of ys) for(const dx of xs) {
      const box=fit(dx,dy);
      const score=(side<0 ? .5 : 1)*(box.x-x)**2 + (box.y-y)**2 + (dy>0 ? 200 : 0);
      if(score<best && free(box)) {
        best=score;
        candidate=box;
      }
    }
  }
  return {...candidate,dx:candidate.x-x,dy:candidate.y-y};
}

export function screenPlate(rect, camera) {
  const {left,right,top,bottom}=rect;
  const {x,y,zoom}=camera;
  return {
    x:((left+right)/2-x)*zoom, y:((top+bottom)/2-y)*zoom,
    w:(right-left)*zoom/2+1, h:(bottom-top)*zoom/2+1,
  };
}

export function createCombatTextLayer(layer) {
  const nodes = new Map();
  const hud = layer.parentElement?.querySelectorAll(
    '#game-hud .vitals, #target-banner, #zone, #game-hud .hud-east, #quest-tracker, #skill-bar'
  );

  return function paint(effects, camera, reduced = false, obstacles = [], plateStart = 0) {
    const active = new Set();
    const occupied = [];
    if (hud?.length && effects.some(e=>e.type==='damage')) {
      const origin=layer.getBoundingClientRect();
      for (const element of hud) {
        const rect=element.getBoundingClientRect();
        if(!rect.width || !rect.height) continue;
        occupied.push({
          x:(rect.left+rect.right)/2-origin.left,
          y:(rect.top+rect.bottom)/2-origin.top,
          w:rect.width/2, h:rect.height/2,
        });
      }
    }
    const width = layer.clientWidth;
    const height = layer.clientHeight;
    if (effects.some(e=>e.type==='damage')) {
      for (let i=plateStart;i<obstacles.length;i++) {
        const plate=screenPlate(obstacles[i],camera);
        if (plate.x+plate.w>0 && plate.x-plate.w<width && plate.y+plate.h>0 && plate.y-plate.h<height) {
          occupied.push(plate);
        }
      }
    }
    for (const effect of effects) {
      if (effect.type !== 'damage') continue;
      const screenX = (effect.x - camera.x) * camera.zoom;
      const screenY = (effect.y - camera.y) * camera.zoom;
      if (screenX < -12 || screenX > width + 12 || screenY < -12 || screenY > height + 12) continue;
      let node = nodes.get(effect.id);
      if (!node) {
        node = document.createElement('span');
        node.className = 'combat-number';
        node.dataset.tone = effect.tone;
        if (effect.outcome) node.dataset.outcome = effect.outcome;
        node.textContent = combatLabel(effect);
        layer.append(node);
        node.labelWidth = node.offsetWidth;
        node.labelHeight = node.offsetHeight;
        nodes.set(effect.id, node);
      }
      const p = reduced ? 0 : 1 - effect.life / effect.duration;
      const laneShift = [0, 12, -12, 6][effect.lane];
      const margin = textMargin(width, node.labelWidth);
      const targetX = Math.max(margin, Math.min(width - margin, screenX + laneShift + p * laneShift * 0.55));
      const targetY = Math.max(29, screenY - effect.head * camera.zoom - 35 - 25 * p - effect.lane * 34);
      const side = effect.tone === 'hurt' || effect.tone === 'resist' ? -1 : 1;
      const box=placeCombatLabel({
        x:targetX,y:targetY,w:margin,h:Math.ceil(node.labelHeight*.685)+3,side,
      },{width,height},occupied,node.placement);
      node.placement=box;
      occupied.push({...box,side});
      const pop = reduced ? 1 : 1 + 0.37 * Math.max(0, 1 - Math.abs(p - 0.13) * 5);
      node.style.transform = 'translate(' + box.x + 'px,' + box.y + 'px) translate(-50%,-50%) scale(' + pop.toFixed(2) + ')';
      node.style.opacity = String(Math.min(1, effect.life / 0.23));
      active.add(effect.id);
    }
    for (const [id, node] of nodes) {
      if (!active.has(id)) {
        node.remove();
        nodes.delete(id);
      }
    }
  };
}
