export function registerImpact(game, kind) {
  const strength = kind === 'crit' || kind === 'spell' ? 3 : 2;
  if (game.hitShake && game.time - game.hitShake.start < .08 && game.hitShake.strength >= strength) return;
  game.hitShake = {start:game.time, strength};
}

export function shakeOffset(shake, now, reducedMotion, scale = 1) {
  const t = shake ? (now - shake.start) / .16 : 1;
  if (reducedMotion || t < 0 || t >= 1) return {x:0, y:0};
  const amplitude = shake.strength * scale * (1 - t);
  return {
    x: Math.round(amplitude * Math.cos(t * Math.PI * 5)) || 0,
    y: Math.round(amplitude * .6 * Math.sin(t * Math.PI * 4)) || 0,
  };
}
