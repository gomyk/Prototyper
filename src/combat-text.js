import { SPRITES } from './scene-art-layout.js';

const labels = {crit:'치명타', crush:'강타', resist:'저항'};
export function combatLabel({tone, outcome, value}) {
  if (outcome === 'resist') return labels.resist;
  const prefix = tone === 'heal' ? '+' : tone === 'hurt' ? '−' : '';
  return (outcome ? labels[outcome] + ' ' : '') + prefix + value;
}

export function showCombatText(game, target, value, tone, outcome = null) {
  if (!(value > 0) && tone !== 'resist') return;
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

export function createCombatTextLayer(layer) {
  const nodes = new Map();

  return function paint(effects, camera, reduced = false) {
    const active = new Set();
    const width = layer.clientWidth;
    const height = layer.clientHeight;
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
        nodes.set(effect.id, node);
      }
      const p = reduced ? 0 : 1 - effect.life / effect.duration;
      const laneShift = [0, 12, -12, 6][effect.lane];
      const margin = textMargin(width, node.labelWidth);
      const targetX = Math.max(margin, Math.min(width - margin, screenX + laneShift + p * laneShift * 0.55));
      const targetY = Math.max(29, screenY - effect.head * camera.zoom - 35 - 25 * p - effect.lane * 34);
      const pop = reduced ? 1 : 1 + 0.37 * Math.max(0, 1 - Math.abs(p - 0.13) * 5);
      node.style.transform = 'translate(' + Math.round(targetX) + 'px,' + Math.round(targetY) + 'px) translate(-50%,-50%) scale(' + pop.toFixed(2) + ')';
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
