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
