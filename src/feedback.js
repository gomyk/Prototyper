import {maxHealth,recoveryRates} from './state.js';

export function lowHealth(player) {
  return player.health > 0 && player.health <= maxHealth(player) / 4;
}

export function cooldownText(seconds) {
  return seconds > 0 ? (Math.ceil(seconds * 10) / 10).toFixed(1) : '';
}

export function skillHint(remaining, mana, cost, resource = '마나') {
  return cooldownText(remaining) || (mana < cost ? resource + ' 부족' : '');
}

export function guardText({guarding, time}) {
  if (!guarding || guarding.until <= time) return '';
  return '방어 ' + Math.round(guarding.reduction * 100) + '% · ' + cooldownText(guarding.until - time) + '초';
}

export function healingText({healing}) {
  const count = healing.reduce((sum, effect) => sum + (effect.target === 'player' ? effect.ticks : 0), 0);
  return count > 0 ? '회복 ' + count + '회' : '';
}

export function ailments({bleeding}, target) {
  const ticks = bleeding.reduce((sum, effect) => sum + (effect.target === target ? effect.ticks : 0), 0);
  return [target.slow > 0 && '둔화 ' + cooldownText(target.slow) + '초',
    ticks > 0 && '출혈 ' + ticks + '회'].filter(Boolean).join(' · ');
}

// Estimate natural recovery only. A fresh hit or healing spell changes the
// estimate on the next HUD update. The critical warning owns the same space.
export function recoverySeconds(player,fighting){
  if(fighting || player.health<=0 || lowHealth(player))return 0;
  const missing=maxHealth(player)-player.health;
  return missing>0 ? Math.ceil(missing/recoveryRates(player).health) : 0;
}

export function pursuerCount(monsters){
  let count=0;
  for(const m of monsters){
    if(m.target==='player' && m.health>0 && m.moving && !m.returning && m.kind!=='training')count++;
  }
  return count;
}
