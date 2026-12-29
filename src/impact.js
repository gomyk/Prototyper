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

export const contactLead = .035;

// Queue contact against game time, not the press event. A cleave has one beat.
export function queueHitStop(game, outcome, skill, lethal, travel = 0) {
  const duration = outcome === 'crit' ? .076 : lethal ? .068 :
    outcome === 'crush' ? .062 : skill ? .050 : .034;
  const contact = game.time + travel + contactLead;
  const prev = game.hitStop;
  if (prev && prev.at === contact) {
    prev.remaining = Math.max(prev.remaining, duration);
    return;
  }
  game.hitStop = {at:contact, remaining:duration};
}

// Consume only the affected part of a frame. Never postpone movement or dodge.
export function combatFrame(game, dt, input, reduced) {
  const stop = game.hitStop;
  if (!stop) return dt;
  if (reduced || game.fallen || game.revival || game.dodge || input.x || input.y || input.modal) {
    game.hitStop = null;
    return dt;
  }
  const lead = Math.max(0, stop.at - game.time);
  if (lead >= dt) return dt;
  const held = Math.min(stop.remaining, dt - lead);
  stop.remaining -= held;
  if (stop.remaining <= 1e-6) game.hitStop = null;
  return dt - held;
}
