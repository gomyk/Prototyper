export function registerImpact(game, kind) {
  game.hitShake = {start:game.time, strength:kind === 'crit' || kind === 'spell' ? 3 : 2};
}

export function shakeOffset(shake, now, reducedMotion) {
  const t = shake ? (now - shake.start) / .16 : 1;
  if (reducedMotion || t < 0 || t >= 1) return {x:0, y:0};
  const amplitude = shake.strength * (1 - t);
  return {
    x: Math.round(amplitude * Math.cos(t * Math.PI * 5)) || 0,
    y: Math.round(amplitude * .6 * Math.sin(t * Math.PI * 4)) || 0,
  };
}
