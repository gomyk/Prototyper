export const HUNT_GOAL = 16;
export const HUNT_REWARD = { coins: 12, xp: 20 };
export const QUEST_XP = { well: 12, training: 10 };
export const ENEMY_XP = { wolf: 5, boar: 6, elite: 52, echo: 9, moss: 16, briar: 18, forestboss: 105 };
export const BAG_CAPACITY = 18;
export const STACK_LIMIT = 99;
export const LOOT_RANGE = 43;
export const TRAINING_RANGE = 126;
export const LOOT_LIFETIME = 62;

export const BASIC_SKILLS = {
  knight: { name: '방패 베기', effect: 'slash', sound: 'hit' },
  beast: { name: '발톱 휘두르기', effect: 'slash', sound: 'claw' },
  priest: { name: '성광탄', effect: 'projectile', sound: 'spell' },
  herbalist: { name: '가시 투척', effect: 'projectile', sound: 'thorn' },
  rogue: { name: '단검 베기', effect: 'slash', sound: 'dagger' },
  hunter: { name: '활 사격', effect: 'projectile', sound: 'bow' },
};

export const SKILL_REACH = { knight: 132, beast: 108, priest: 0, herbalist: 0, rogue: 72, hunter: 222 };

export const FIRST_SKILL_SOUND = {
  knight: 'skill-guard', beast: 'skill-roar', priest: 'skill-grace',
  herbalist: 'skill-salve', rogue: 'skill-ambush', hunter: 'skill-snare',
};

export const MONSTER_RULES = {
  wolf: { levels: [1, 3], notice: 65, leash: 390, respawn: 35, wander: 38, roamSpeed: 42.64, pause: 1.6 },
  boar: { levels: [1, 3], notice: 56, leash: 370, respawn: 42, wander: 29, roamSpeed: 31.49, pause: 2.1 },
  elite: { levels: [3, 3], notice: 92, leash: 405, respawn: 75, wander: 17, roamSpeed: 30.24, pause: 2.6 },
  echo: { levels: [4, 4], notice: 62, leash: 385, respawn: 40, wander: 24, roamSpeed: 44, pause: 1.7 },
  moss: { levels: [5, 10], notice: 64, leash: 335, respawn: 41, wander: 29, roamSpeed: 45, pause: 1.4 },
  briar: { levels: [5, 10], notice: 66, leash: 350, respawn: 48, wander: 23, roamSpeed: 39, pause: 1.8 },
  forestboss: { levels: [10, 10], notice: 87, leash: 355, respawn: 105, wander: 14, roamSpeed: 30, pause: 2.3 },
};

export const REVIVAL = {
  fallDuration: 0.32, fallImpact: 0.18,
  normal: { arrival: 0.62, duration: 1.68, darkStart: 0.14, darkDuration: 0.34, revealAt: 0.69, revealDuration: 0.46 },
  reduced: { arrival: 0.20, duration: 0.57, darkStart: 0, darkDuration: 0.13, revealAt: 0.24, revealDuration: 0.20 },
};

export const DODGE = { cooldown: 3.5, duration: 0.21, speed: 410 };

// Common creatures grow with their rolled level. Named story encounters keep
// the authored base values and their own level spans.
export function creatureHealth(kind,level,base,lowest) {
  const ordinary={wolf:64,boar:69,moss:65,briar:72}[kind];
  return ordinary ? ordinary+(level-1)*18 : base+(level-lowest)*2;
}
