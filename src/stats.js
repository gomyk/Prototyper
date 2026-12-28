import { CLASSES } from './world.js';
import { gearBonus } from './items.js';

// Order: strength, agility, stamina, intellect, spirit. The starting kit
// already includes level-one attributes, so only growth adds HP, MP and power.
export const STAT_NAMES = {
  strength:'힘', agility:'민첩', stamina:'체력', intellect:'지능', spirit:'정신',
};
const profiles = {
  knight:    [[14, 7,15, 6, 8], [3,1,4,1,1], 'strength'],
  beast:     [[16, 9,13, 5, 7], [4,2,3,1,1], 'strength'],
  priest:    [[ 5, 7, 8,14,16], [1,1,2,4,3], 'intellect'],
  herbalist: [[ 6, 8, 9,13,14], [1,1,3,3,3], 'intellect'],
  rogue:     [[10,16, 9, 6, 9], [2,4,2,1,1], 'agility'],
  hunter:    [[ 9,14, 9, 7,11], [2,3,2,2,2], 'agility'],
};
const keys=Object.keys(STAT_NAMES);
export function attributes(player) {
  const [base,growth]=profiles[player.classId];
  const level=player.level-1;
  return Object.fromEntries(keys.map((k,i)=>[k,base[i]+growth[i]*level]));
}
export function growthOf(player) {
  const [,growth,primary]=profiles[player.classId];
  return {
    health: 2 + 2*growth[2],
    mana: 1 + 2*growth[3],
    power: growth[keys.indexOf(primary)]/2 + .5,
    haste: .015 + growth[1]*.005,
    recovery: growth[2]*.25,
    spirit: growth[4]*.6,
    primary,
  };
}

export function combatStats(player) {
  const {strength, agility, intellect, spirit}=attributes(player);
  const level=player.level;
  const kit=CLASSES[player.classId];
  const armor=Math.round(500*(1-kit.armor)) + strength + 2*agility + 12*(level-1);
  const resistance=spirit + Math.floor(intellect/2);
  const armorReduction=Math.min(.75,armor/(armor+400+85*level));
  const mitigation=gearBonus(player,'mitigation');
  const precision=profiles[player.classId][2]==='intellect' ? intellect : agility;
  return {
    armor, resistance, armorReduction, mitigation,
    reduction:Math.min(.80,armorReduction+mitigation),
    critChance:Math.min(.35,.03+precision*.003),
    crushChance:Math.min(.20,.015+strength*.002),
    resistChance:Math.min(.35,resistance/(resistance+125+10*level)),
  };
}

export function rollStrike(damage, stats, roll = Math.random()) {
  const outcome = roll < stats.critChance ? 'crit' :
    roll < stats.critChance + stats.crushChance ? 'crush' : null;
  const multiplier = outcome === 'crit' ? 2 : outcome === 'crush' ? 1.5 : 1;
  return { damage: outcome ? Math.round(damage * multiplier) : damage, outcome };
}

export const enemyStrike = (damage, boss, roll) => rollStrike(damage, boss
  ? {critChance:.06, crushChance:.04}
  : {critChance:.04, crushChance:.02}, roll);

export function incomingSpell(base, stats, guard = 0, roll = Math.random()) {
  if (roll < stats.resistChance) return 0;
  return Math.round(base * (1 - Math.min(.8, stats.mitigation)) * (1 - guard));
}

export function ratingChange(before, after, percentage = false) {
  const diff = Number(((after - before) * (percentage ? 100 : 1)).toFixed(2));
  const sign = diff > 0 ? '+' : diff < 0 ? '−' : '±';
  return sign + Math.abs(diff) + (percentage ? '%p' : '');
}

// A hit is rolled before critical and crushing outcomes. Increasing the level
// gap also reduces successful damage so lucky crits cannot bypass five levels.
const matchup=[
  {chance:1,scale:1},{chance:.94,scale:1},{chance:.85,scale:.95},
  {chance:.66,scale:.8},{chance:.38,scale:.6},{chance:.08,scale:.25}
];
export function attackMatchup(player,monster) {
  return matchup[Math.max(0,Math.min(5,(monster.level??1)-(player.level??1)))];
}
