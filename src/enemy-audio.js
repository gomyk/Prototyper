// Individual gains are applied before the master volume.
export const ENEMY_MIX = {
  'enemy-wolf': 0.54,
};
export const enemySound = kind => Object.hasOwn(ENEMY_MIX,'enemy-'+kind) ? 'enemy-'+kind : null;
