// Individual gains are applied before the master volume.
export const ENEMY_MIX = {
  'enemy-frost': .46, 'enemy-crack': .54, 'enemy-bloom': .38,
  'enemy-forestboss': 0.64,
  'enemy-briar': 0.51,
  'enemy-moss': 0.55,
  'enemy-echo': 0.48,
  'enemy-elite': 0.62,
  'enemy-boar': 0.5,
  'enemy-wolf': 0.54,
};
export const enemySound = kind => Object.hasOwn(ENEMY_MIX,'enemy-'+kind) ? 'enemy-'+kind : null;

export function enemyGain(effect, volume) {
  return Object.hasOwn(ENEMY_MIX, effect) ? volume : 1;
}
