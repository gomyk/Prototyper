export function cooldownText(seconds) {
  return seconds > 0 ? (Math.ceil(seconds * 10) / 10).toFixed(1) : '';
}

export function skillHint(remaining, mana, cost) {
  return cooldownText(remaining) || (mana < cost ? '마나 부족' : '');
}

export function guardText({guarding, time}) {
  if (!guarding || guarding.until <= time) return '';
  return '방어 ' + Math.round(guarding.reduction * 100) + '% · ' + cooldownText(guarding.until - time) + '초';
}
