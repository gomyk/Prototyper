import { resourceSubject, resourceName, resourceLabel } from './resource.js';
import { PLACES, INTERACTION_RANGE, distance } from './world.js';
import { GEAR_SLOTS, ITEMS, SHOP_STOCK, WEAPONS, canAddGear, canAddMaterial, equipReservedGear, grantGear, isEquipped, itemAt, ownsGear, reservedItem } from './items.js';
import { maxHealth, maxMana, notify } from './state.js';
import { showCombatText } from './combat-text.js';

function syncEquipment(game) {
  game.player.health = Math.min(game.player.health, maxHealth(game.player));
  game.player.mana = Math.min(game.player.mana, maxMana(game.player));
}

function removeInventoryItem(game, slot) {
  const player = game.player;
  const reserve = reservedItem(player, slot);
  if (reserve) delete player.reserveGear[reserve];
  else if (Object.hasOwn(GEAR_SLOTS, slot)) {
    delete player.gear[slot];
    delete player.gearItems?.[slot];
    delete player.durability[slot];
    delete player.upgrades[slot];
    syncEquipment(game);
  } else {
    player.materials.splice(slot, 1);
    player.scraps = player.materials.length;
  }
}

function commit(game, message, sound = false) {
  if (sound) game.soundEvents.push('loot');
  notify(game, resourceLabel(message,game.player));
  game.revision++;
  return true;
}

function reject(game, message) {
  notify(game, resourceLabel(message,game.player));
  return false;
}

function inShopRange(game) {
  return distance(game.player, PLACES.merchant) <= INTERACTION_RANGE;
}

export function purchaseBlocker(player, key) {
  const item = ITEMS[key];
  if (item.gearSlot && ownsGear(player, key)) return '이미 보유 중';
  if (item.gearSlot ? !canAddGear(player, key) : !canAddMaterial(player, key)) return '가방에 빈 칸 필요';
  if (player.coins < item.buy) return '동전 ' + (item.buy - player.coins) + '개 부족';
  return '';
}

export function buyItem(game, key) {
  if (!SHOP_STOCK.includes(key)) return false;
  const { player } = game;
  const item = ITEMS[key];
  if (!inShopRange(game)) return reject(game, '상인에게 가까이 가세요.');
  const blocker = purchaseBlocker(player, key);
  if (blocker) return reject(game, blocker);
  if (item.gearSlot && !grantGear(player, key)) return reject(game, '가방에 빈 칸이 필요합니다.');
  player.coins -= item.buy;
  if (!item.gearSlot) {
    player.materials.push(key);
    player.scraps = player.materials.length;
  }
  return commit(game, item.name + ' 구매 · 동전 −' + item.buy, true);
}

export function sellItem(game, slot, expected) {
  const key = itemAt(game.player, slot);
  if (key !== expected || !Object.hasOwn(ITEMS, key)) return false;
  const item = ITEMS[key];
  if (!inShopRange(game)) return reject(game, '상인에게 가까이 가세요.');
  removeInventoryItem(game, slot);
  game.player.coins += item.sell;
  return commit(game, item.name + ' 판매 · 동전 +' + item.sell, true);
}

export function destroyItem(game, slot, expected) {
  const key = itemAt(game.player, slot);
  if (key !== expected || !Object.hasOwn(ITEMS, key)) return false;
  removeInventoryItem(game, slot);
  return commit(game, ITEMS[key].name + ' 파괴');
}

export function toggleEquipment(game, slot, expected) {
  const key = itemAt(game.player, slot);
  if (key !== expected || !key) return false;
  if (!isEquipped(game.player, slot) && (ITEMS[key]?.level ?? 1) > game.player.level) {
    return reject(game, '레벨 ' + ITEMS[key].level + '부터 장착할 수 있습니다.');
  }
  if (reservedItem(game.player, slot)) {
    equipReservedGear(game.player, slot);
    syncEquipment(game);
    return commit(game, ITEMS[key].name + ' 장착', true);
  }
  if (slot !== 'weapon' && !Object.hasOwn(GEAR_SLOTS, slot)) return false;
  const equipping = !isEquipped(game.player, slot);
  if (slot === 'weapon') {
    game.player.weaponEquipped = equipping;
    game.attackIntent = null;
  } else game.player.gear[slot] = equipping ? 'equipped' : 'stored';
  syncEquipment(game);
  return commit(game, (ITEMS[key] ?? WEAPONS[key]).name + (equipping ? ' 장착' : ' 해제'), true);
}

export function consumableRestore(player, item) {
  const limit = item.resource === 'health' ? maxHealth(player) : maxMana(player);
  return Math.max(0, Math.min(item.amount, limit - player[item.resource]));
}

export function useItem(game, slot, expected) {
  const player = game.player;
  const key = itemAt(player, slot);
  if (key !== expected || !Object.hasOwn(ITEMS, key) || !ITEMS[key].resource) return false;
  const item = ITEMS[key];
  const amount = consumableRestore(player, item);
  if (amount <= 0) return reject(game, item.resource === 'health' ? '체력이 가득 차 있습니다.' : resourceSubject(game.player) + ' 가득 차 있습니다.');
  player[item.resource] += amount;
  removeInventoryItem(game, slot);
  if (item.resource === 'health') showCombatText(game, player, amount, 'heal');
  game.soundEvents.push('spell');
  return commit(game, item.name + ' 사용 · ' + (item.resource === 'health' ? '체력 ' : resourceName(game.player) + ' ') + Math.ceil(amount) + ' 회복');
}
