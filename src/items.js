import { resourceLabel } from './resource.js';
import { ARMOR_SETS, SET_ITEMS, statSummary } from './sets.js';
import { BAG_CAPACITY, STACK_LIMIT } from './rules.js';

export const WEAPON_UPGRADE_POWER = 2;

export const RARITIES = {
  common: { label: '일반', color: '#c7c8ce' },
  rare: { label: '희귀', color: '#8cdb88' },
  legacy: { label: '전승', color: '#89bbff' },
  unique: { label: '유일', color: '#f4dd67' },
  legendary: { label: '전설', color: '#ffa45c' },
};

export function itemRarity(item) {
  return RARITIES[item?.rarity ?? 'common'];
}

export const WEAPONS = {
  'watch-sword': { name: '수습 기사의 검', type: '한손검', interval: 1.72, icon: 'item-sword' },
  'claw-wraps': { name: '가죽 발톱장갑', type: '발톱', interval: 1.56, icon: 'item-claws' },
  'acolyte-staff': { name: '견습 사제의 지팡이', type: '지팡이', interval: 1.88, icon: 'item-staff' },
  'thorn-sling': { name: '가시 투석구', type: '투석구', interval: 1.80, icon: 'item-sling' },
  'trail-daggers': { name: '길잡이 쌍단검', type: '단검', interval: 1.26, icon: 'item-daggers' },
  'ash-bow': { name: '물푸레나무 활', type: '활', interval: 1.76, icon: 'item-bow' },
};

export const ITEMS = {
  ...SET_ITEMS,
  scrap: { name: '들판 전리품', text: '사냥터에서 거둔 재료입니다.', icon: 'loot-scrap', sell: 1 },
  wolf: { name: '잿빛 털가죽', text: '잿빛 들짐승을 조사해 얻은 재료입니다.', icon: 'loot-wolf', sell: 2 },
  boar: { name: '멧돼지 송곳니', text: '검은 멧돼지의 시체에서 얻은 단단한 송곳니입니다.', icon: 'loot-boar', sell: 3 },
  elite: { name: '우두머리의 뿔 조각', text: '회색뿔 우두머리에게서 얻은 크고 묵직한 재료입니다.', icon: 'loot-elite', sell: 8 },
  tonic: { name: '회복 물약', text: '마시면 체력을 최대 28 회복합니다.', icon: 'loot-tonic', resource: 'health', amount: 28, buy: 8, sell: 3 },
  ether: { name: '마나 물약', text: '마시면 마나를 최대 24 회복합니다.', icon: 'loot-ether', resource: 'mana', amount: 24, buy: 8, sell: 3 },
  charm: { name: '낡은 부적', text: '장신구 · 장착하면 기본 공격력 +3', icon: 'loot-charm', gearSlot: 'accessory', stats: { power: 3 }, buy: 26, sell: 9 },
  gloves: { name: '길잡이 장갑', text: '손 · 장착하면 공격 속도 +18%', icon: 'stock-gloves', gearSlot: 'hands', stats: { haste: 0.18 }, buy: 14, sell: 5 },
  vest: { name: '순찰 조끼', text: '몸 · 장착하면 최대 체력 +14, 피해 감소 +6%p', icon: 'stock-vest', gearSlot: 'body', stats: { health: 14, mitigation: 0.06 }, buy: 18, sell: 6 },
  'guard-gloves': { name: '천 덧댄 순찰 장갑', text: '수레 장부와 고삐를 다루기 좋은 장갑입니다.', icon: 'kit-gloves', gearSlot: 'hands', stats: { haste: 0.04 }, sell: 2 },
  'guard-boots': { name: '포석길 순찰 장화', text: '창 덕분에 돌길의 충격이 덜합니다.', icon: 'kit-boots', gearSlot: 'feet', stats: { health: 3 }, sell: 2 },
  'guard-belt': { name: '짐수레 가죽 허리띠', text: '오래된 수레 끈에 작은 쇠 버클을 달았습니다.', icon: 'kit-belt', gearSlot: 'waist', stats: { health: 3 }, sell: 2 },
  'guard-cap': { name: '우물가 천모자', text: '볕을 가리는 얇고 가벼운 두건입니다.', icon: 'kit-cap', gearSlot: 'head', stats: { mana: 3 }, sell: 2 },
  'guard-pauldrons': { name: '누빈 어깨보호구', text: '옅은 실로 꿰맨 부드러운 어깨받이입니다.', icon: 'kit-shoulders', gearSlot: 'shoulders', stats: { mitigation: 0.01 }, sell: 2 },
  'guard-bracers': { name: '작업장 손목보호구', text: '작업받침용 가죽을 잘라 두른 손목보호구입니다.', icon: 'kit-bracers', gearSlot: 'wrists', stats: { power: 1 }, sell: 2 },
  'guard-trousers': { name: '들판 순찰 바지', text: '무릎을 덧대 달리거나 몸을 낮추기 좋습니다.', icon: 'kit-legs', gearSlot: 'legs', stats: { health: 4 }, sell: 2 },
  'guard-tunic': { name: '우물가 순찰 상의', text: '이웃들이 천 조각을 한 장씩 보태 지은 순찰복입니다.', icon: 'kit-tunic', gearSlot: 'body', stats: { health: 6, mitigation: 0.02 }, sell: 3 },
  'spring-bracers': { name: '샘터 가죽 손목띠', text: '샘터 들짐승이 단단한 가죽을 남깁니다.', icon: 'spring-bracers', gearSlot: 'wrists', level: 2, source: '동쪽 샘터 일반 적 · 18%', stats: { power: 3, health: 4 }, sell: 7 },
  'horn-clasp': { name: '회색뿔 고리', text: '작게 다듬은 회색뿔에 구리 고리를 끼웠습니다.', icon: 'horn-clasp', gearSlot: 'accessory', level: 3, source: '회색뿔 우두머리 · 35%', stats: { power: 4, mana: 6, mitigation: 0.02 }, sell: 12 },
  'well-mantle': { name: '우물빛 어깨덮개', text: '우물가 이웃들이 물길을 되살린 사람을 위해 마련했습니다.', icon: 'well-mantle', gearSlot: 'shoulders', level: 4, source: '빛실 씨앗 의뢰 보상', stats: { health: 8, mitigation: 0.03 }, sell: 10 },
  'moss-grips': { name: '이끼실 장갑', text: '이끼실이 손목을 받쳐 기술을 쓸 때 힘을 고르게 전합니다.', icon: 'moss-grips', gearSlot: 'hands', rarity: 'rare', level: 5, source: '겹빛 숲 일반 적 · 18%', stats: { power: 5, haste: 0.10, skill: 3 }, sell: 16 },
  'grove-boots': { name: '겹빛 길잡이 장화', text: '회색 지면을 밟을 때도 발밑의 초록빛이 사라지지 않습니다.', icon: 'grove-boots', gearSlot: 'feet', rarity: 'rare', level: 6, source: '회색 나무 조사 의뢰 보상', stats: { health: 15, mana: 8, skill: 2 }, sell: 18 },
  'keeper-shell': { name: '그늘뿔 수호갑', text: '숲의 그늘과 원래 색을 층층이 품은 수호수의 껍질입니다.', icon: 'keeper-shell', gearSlot: 'body', rarity: 'legacy', level: 8, source: '그늘뿔 수호수 · 32%', stats: { health: 24, mana: 12, mitigation: 0.07, skill: 5 }, sell: 30 },
  'moss-fiber': { name: '살아 있는 이끼실', text: '잎 사이에 빛이 남은 숲의 재료입니다.', icon: 'moss-fiber', sell: 5 },
  'briar-scale': { name: '가시등 비늘', text: '색이 번지는 이음새가 드러난 단단한 비늘입니다.', icon: 'briar-scale', sell: 6 },
  'dusk-shard': { name: '그늘뿔 파편', text: '빛과 그늘이 섞이지 않고 나뉘는 숲의 파편입니다.', icon: 'dusk-shard', sell: 12 },
};

export const SHOP_STOCK = ['tonic', 'ether', 'gloves', 'vest', 'charm'];

export const GEAR_SLOTS = {
  hands: { name: '손', item: 'gloves' },
  feet: { name: '발', item: 'guard-boots' },
  waist: { name: '허리', item: 'guard-belt' },
  head: { name: '머리', item: 'guard-cap' },
  shoulders: { name: '어깨', item: 'guard-pauldrons' },
  wrists: { name: '손목', item: 'guard-bracers' },
  legs: { name: '다리', item: 'guard-trousers' },
  body: { name: '상의', item: 'vest' },
  accessory: { name: '장신구', item: 'charm' },
};

export function bagItem(key) {
  return Object.hasOwn(ITEMS, key) && !ITEMS[key].gearSlot ? key : 'scrap';
}

export const reserveSlot = key => 'reserve:' + key;

export function reservedItem(player, slot) {
  if (typeof slot !== 'string' || !slot.startsWith('reserve:')) return undefined;
  const key = slot.slice(8);
  return Object.hasOwn(player.reserveGear ?? {}, key) ? key : undefined;
}

export function itemAt(player, slot) {
  if (slot === 'weapon') return player.weapon;
  if (Object.hasOwn(GEAR_SLOTS, slot)) return player.gear[slot] ? player.gearItems?.[slot] ?? GEAR_SLOTS[slot].item : undefined;
  return reservedItem(player, slot) ?? (Number.isInteger(slot) && slot >= 0 ? player.materials[slot] : undefined);
}

export function materialStacks(player) {
  const groups = new Map();
  player.materials.forEach((kind, index) => {
    let stacks = groups.get(kind);
    if (!stacks) groups.set(kind, stacks = []);
    let stack = stacks.at(-1);
    if (!stack || stack.count === STACK_LIMIT) {
      stack = { kind, part: stacks.length, index, count: 0 };
      stacks.push(stack);
    }
    stack.count++;
  });
  return [...groups.values()].flat();
}

export function bagSlotsUsed(player) {
  return materialStacks(player).length + ownedEquipmentSlots(player).length;
}

export function canAddMaterial(player, kind, extraSlots = 0) {
  const stacks = materialStacks(player);
  const fitsStack = stacks.some(stack => stack.kind === kind && stack.count < STACK_LIMIT);
  const slotsNeeded = Number(!fitsStack) + extraSlots;
  return slotsNeeded === 0 || stacks.length + ownedEquipmentSlots(player).length + slotsNeeded <= bagCapacity(player);
}

export function bagCapacity(player){return player.satchel ? BAG_CAPACITY*2 : BAG_CAPACITY;}

export function canAddGear(player, kind) {
  return ownsGear(player, kind) || bagSlotsUsed(player) < bagCapacity(player);
}

export function ownsGear(player, key) {
  return itemAt(player, ITEMS[key].gearSlot) === key || Boolean(reservedItem(player, reserveSlot(key)));
}

export function grantGear(player, key) {
  if (ownsGear(player, key) || !canAddGear(player, key)) return false;
  const slot = ITEMS[key].gearSlot;
  if (itemAt(player, slot)) {
    (player.reserveGear ??= {})[key] = { condition: MAX_DURABILITY, rank: 0 };
  } else {
    player.gear[slot] = 'stored';
    (player.gearItems ??= {})[slot] = key;
  }
  return true;
}

export function equipReservedGear(player, gearSlot) {
  const key = reservedItem(player, gearSlot);
  if (!key) return false;
  const slot = ITEMS[key].gearSlot;
  const outgoing = itemAt(player, slot);
  const incoming = player.reserveGear[key];
  if (outgoing) player.reserveGear[outgoing] = { condition: durability(player, slot), rank: upgradeLevel(player, slot) };
  delete player.reserveGear[key];
  player.gear[slot] = 'equipped';
  (player.gearItems ??= {})[slot] = key;
  player.durability[slot] = incoming.condition;
  player.upgrades[slot] = incoming.rank;
  return true;
}

export const MAX_DURABILITY = 100;
export const DEATH_WEAR = 15;

export function isEquipped(player, slot) {
  return slot === 'weapon' ? player.weaponEquipped !== false : player.gear[slot] === 'equipped';
}

export function equipmentSlots(player, wornOnly = false) {
  const slots = ['weapon', ...Object.keys(GEAR_SLOTS)];
  return slots.filter(slot => wornOnly ? isEquipped(player, slot) : Boolean(itemAt(player, slot)));
}

export function ownedEquipmentSlots(player) {
  return [...equipmentSlots(player), ...Object.keys(player.reserveGear ?? {}).map(reserveSlot)];
}

export function durability(player, slot) {
  const spare = reservedItem(player, slot);
  return spare ? player.reserveGear[spare].condition : player.durability?.[slot] ?? MAX_DURABILITY;
}

export function mostDamagedWornSlot(player) {
  let damaged;
  let lowest = MAX_DURABILITY;
  for (const slot of equipmentSlots(player, true)) {
    const condition = durability(player, slot);
    if (condition < lowest) {
      damaged = slot;
      lowest = condition;
    }
  }
  return damaged;
}

export function equipmentLabel(slot) {
  return slot === 'weapon' ? '무기' : GEAR_SLOTS[slot]?.name;
}

export function wearEquippedGear(player) {
  const loss = {};
  for (const slot of equipmentSlots(player, true)) {
    const before = durability(player, slot);
    const amount = Math.min(before, DEATH_WEAR);
    if (amount === 0) continue;
    player.durability[slot] = before - amount;
    loss[slot] = amount;
  }
  return loss;
}

export function upgradeLevel(player, slot) {
  const spare = reservedItem(player, slot);
  return spare ? player.reserveGear[spare].rank : player.upgrades?.[slot] ?? 0;
}

export const GEAR_UPGRADE = { hands: { haste: 0.04 }, feet: { health: 2 }, waist: { health: 2 }, head: { mana: 2 },
  shoulders: { mitigation: 0.01 }, wrists: { power: 1 }, legs: { health: 2 }, body: { health: 4, mitigation: 0.01 }, accessory: { power: 1 } };

export function itemStat(player, slot, stat) {
  const item = ITEMS[itemAt(player, slot) ?? GEAR_SLOTS[slot].item];
  return (item.stats[stat] ?? 0) + (GEAR_UPGRADE[item.gearSlot][stat] ?? 0) * upgradeLevel(player, slot);
}

export function setCounts(player) {
  const counts=new Map();
  for(const slot of Object.keys(GEAR_SLOTS)){
    if(!isEquipped(player,slot)||durability(player,slot)<=0)continue;
    const row=ITEMS[itemAt(player,slot)]?.setRow;
    if(row!==undefined)counts.set(row,(counts.get(row)||0)+1);
  }
  return counts;
}
export function setDescription(player,item){
  const set=ARMOR_SETS[item?.setRow];
  if(!set)return '';
  const count=setCounts(player).get(set.row)??0;
  return [set.name+' '+count+'/8',...set.bonuses.map(b=>
    (count>=b.required?'활성 ':'')+b.required+'부위 '+resourceLabel(statSummary(b.stats),player))].join(' · ');
}
export function gearBonus(player, stat) {
  let counts;
  let bonus = 0;
  for (const slot of Object.keys(GEAR_SLOTS)) {
    if (player.gear[slot] === 'equipped' && durability(player, slot) > 0) {
      bonus += itemStat(player, slot, stat);
      const row=ITEMS[itemAt(player,slot)]?.setRow;
      if(row!==undefined){
        counts??={};
        counts[row]=(counts[row]??0)+1;
      }
    }
  }
  if(counts)for(const [row,count] of Object.entries(counts)){
    for(const b of ARMOR_SETS[row].bonuses)if(count>=b.required)bonus+=b.stats[stat]??0;
  }
  return bonus;
}
