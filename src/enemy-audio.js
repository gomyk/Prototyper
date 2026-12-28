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

export const enemyLabels = {
  'enemy-wolf':'잿빛 들짐승', 'enemy-boar':'검은 멧돼지', 'enemy-elite':'회색뿔 정예',
  'enemy-echo':'빛실 담비 잔상', 'enemy-moss':'이끼뿔 토끼', 'enemy-briar':'가시등',
  'enemy-forestboss':'그늘뿔 수호수', 'enemy-frost':'서리 낙인',
  'enemy-crack':'뿌리 지진', 'enemy-bloom':'생명의 꽃가루',
};
