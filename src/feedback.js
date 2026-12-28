export function cooldownText(seconds) {
  return seconds > 0 ? (Math.ceil(seconds * 10) / 10).toFixed(1) : '';
}

export function skillHint(remaining, mana, cost) {
  return cooldownText(remaining) || (mana < cost ? '마나 부족' : '');
}
