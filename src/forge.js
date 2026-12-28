import {resourceLabel} from './resource.js';
import { voices } from './chronicle.js';
import { INTERACTION_RANGE, PLACES, distance } from './world.js';
import { ITEMS, MAX_DURABILITY, WEAPONS, WEAPON_UPGRADE_POWER, durability, equipmentSlots, isEquipped, itemAt, upgradeLevel } from './items.js';
import { gainXp, maxHealth, notify } from './state.js';

const UPGRADE_COSTS = [10, 18, 28];
const UPGRADE_GAIN = { weapon: '기본 공격력 +' + WEAPON_UPGRADE_POWER, hands: '공격 속도 +4%p', body: '최대 체력 +4 · 피해 감소 +1%p', accessory: '기본 공격력 +1', feet: '최대 체력 +2', waist: '최대 체력 +2',
  head: '최대 마나 +2', shoulders: '피해 감소 +1%p', wrists: '기본 공격력 +1', legs: '최대 체력 +2' };

export function forgeRows(player) {
  return equipmentSlots(player).map(slot => {
    const level = upgradeLevel(player, slot);
    const condition = durability(player, slot);
    const key = itemAt(player, slot);
    const item = slot === 'weapon' ? WEAPONS[key] : ITEMS[key];
    return {
      slot, level, condition, item, key, gain: resourceLabel(UPGRADE_GAIN[slot]??'',player),
      worn: isEquipped(player, slot),
      upgradePrice: UPGRADE_COSTS[level] ?? null,
    };
  });
}

export function repairQuote(player, slot = null) {
  const damaged = forgeRows(player).filter(row => row.condition < MAX_DURABILITY && (slot === null || row.slot === slot));
  const missing = damaged.reduce((total, row) => total + MAX_DURABILITY - row.condition, 0);
  const voucher = damaged.length > 0 && player.repairVoucher;
  return { damaged, price: voucher ? 0 : Math.ceil(missing / 10), voucher };
}

function atForge(game) {
  return !game.fallen && distance(game.player, PLACES.smith) <= INTERACTION_RANGE;
}

export function repairAll(game, slot = null) {
  if (!atForge(game)) return false;
  const player = game.player;
  const { damaged, price, voucher } = repairQuote(player, slot);
  if (!damaged.length || player.coins < price) return false;
  player.coins -= price;
  if (voucher) player.repairVoucher = false;
  for (const row of damaged) delete player.durability[row.slot];
  notify(game, '수리 완료 · 장비 ' + damaged.length + '개 · ' + (voucher ? '수리권 사용' : '동전 −' + price));
  game.soundEvents.push('loot');
  game.revision++;
  return true;
}

const LESSON_XP = 8;
const practiceDamage = 10;
const sharpenedDamage = practiceDamage + WEAPON_UPGRADE_POWER;

const LESSONS = {
  available: { next: 'repair', title: '대장간 실습 받기', text: voices.forge },
  repair: { next: 'upgrade', title: '연습용 장비 수리', text: '한　검등을 손톱으로 가볍게 두드려 봐. 어떤 소리가 나지?\n나　끝에 가면 툭 하고 끊겨요.\n한　거기가 갈라진 데야. 공구대에서 연습용 칼을 수리해 봐.',
    result: '수리 미리보기 · 내구도 55/100 → ' + MAX_DURABILITY + '/' + MAX_DURABILITY },
  upgrade: { next: 'report', title: '연습용 장비 +1 강화', text: '나　이젠 끝까지 같은 소리가 나요.\n한　그게 수리야. 자, 이번엔 날을 한 겹 더 대 보자.\n나　같은 칼로 더 깊이 벨 수 있겠네요.',
    result: '강화 미리보기 · 기본 공격력 ' + practiceDamage + ' → ' + sharpenedDamage },
  report: { next: 'done', title: '정비 실습 마치기', text: '한　이제 날을 세웠으니 빵이라도 썰어 볼까?\n나　설마 그걸로요? 부스러기는 제가 치워야 하잖아요.\n한　농담이다. 자, 수리권은 넣어 둬. 다음엔 네 장비를 보자고.',
    result: '강화 완료 · 기본 공격력 ' + practiceDamage + ' → ' + sharpenedDamage + '\n실습 보상 · 수리권 1장 · 경험치 +' + LESSON_XP },
};

export function forgeLesson(game) {
  return LESSONS[game.quests.forge] ?? null;
}

export function practiceForge(game, expected) {
  const lesson = forgeLesson(game);
  if (!atForge(game) || !lesson || game.quests.forge !== expected) return false;
  game.quests.forge = lesson.next;
  if (lesson.next === 'done') {
    game.player.repairVoucher = true;
    gainXp(game, LESSON_XP);
    notify(game, '정비 실습 완료 · 수리권 1장 · 경험치 +' + LESSON_XP);
  }
  game.revision++;
  return true;
}

export function enhanceGear(game, slot, expectedRank) {
  if (!atForge(game)) return false;
  const player = game.player;
  const row = forgeRows(player).find(item => item.slot === slot);
  if (!row || row.level !== expectedRank || row.upgradePrice === null ||
      row.condition === 0 || player.coins < row.upgradePrice) return false;
  player.coins -= row.upgradePrice;
  player.upgrades[slot] = row.level + 1;
  player.health = Math.min(player.health, maxHealth(player));
  notify(game, row.item.name + ' +' + (row.level + 1) + ' 강화 · 동전 −' + row.upgradePrice);
  game.soundEvents.push('loot');
  game.revision++;
  return true;
}
