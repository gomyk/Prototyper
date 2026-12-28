export function cooldownText(seconds) {
  return seconds > 0 ? (Math.ceil(seconds * 10) / 10).toFixed(1) : '';
}
