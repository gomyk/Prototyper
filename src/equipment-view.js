import { itemHeading } from './item-heading.js';
import { resourceName, resourceLabel } from './resource.js';
import {STAT_NAMES, attributes, growthOf, combatStats, ratingChange} from './stats.js';
import { CLASSES } from './world.js';
import { setDescription, GEAR_SLOTS, ITEMS, MAX_DURABILITY, WEAPONS, durability, equipReservedGear, gearBonus, isEquipped, itemAt, itemRarity, itemStat, ownedEquipmentSlots, reservedItem, upgradeLevel } from './items.js';
import { destroyItem, toggleEquipment } from './inventory.js';
import { attackInterval, attackPower, basicRange, damageTakenScale, maxHealth, maxMana, recoveryRates, xpToLevel } from './state.js';

const statRows = [
  ['기본 공격력', player => String(attackPower(player)), 'power'],
  ['공격 간격', player => attackInterval(player).toFixed(2) + '초', 'haste'],
  ['최대 체력', player => String(maxHealth(player)), 'health'],
  ['최대 마나', player => String(maxMana(player)), 'mana'],
  ['기술 위력 보너스', player => String(gearBonus(player, 'skill')), 'skill'], 
  ['물리 피해 감소', player => Math.round((1 - damageTakenScale(player)) * 1000) / 10 + '%', 'mitigation'],
  ['비전투 체력 회복', player => recoveryRates(player).health.toFixed(1) + ' / 초'],
  ['비전투 마나 회복', player => recoveryRates(player).mana.toFixed(1) + ' / 초'],
];

export function gearComparison(player, slot) {
  const equipped = isEquipped(player, slot);
  const spare = reservedItem(player, slot);
  const alternate = { ...player, gear: { ...player.gear }, gearItems: { ...player.gearItems }, reserveGear: { ...player.reserveGear },
    durability: { ...player.durability }, upgrades: { ...player.upgrades } };
  if (spare) equipReservedGear(alternate, slot);
  else if (slot === 'weapon') alternate.weaponEquipped = !equipped;
  else alternate.gear[slot] = equipped ? 'stored' : 'equipped';
  const definition = ITEMS[itemAt(player, slot) ?? GEAR_SLOTS[slot]?.item];
  const actualSlot = spare ? definition.gearSlot : slot;
  const equippedItem = ITEMS[itemAt(player, actualSlot)];
  const stats = slot === 'weapon' ? [...statRows.slice(0, 2), ['기본 사거리', basicRange]] :
    statRows.filter(([, read, key]) => key && (read(player)!==read(alternate)||Object.hasOwn(definition.stats, key) || (spare && Object.hasOwn(equippedItem?.stats ?? {}, key))));
  return (equipped ? '해제 시 ' : '장착 시 ') +
    stats.map(([label, read]) => resourceLabel(label, player) + ' ' + read(player) + ' → ' + read(alternate)).join(' · ');
}

function paintGrowth(ui, player){
  const now=attributes(player), next={...player,level:player.level+1};
  const after=attributes(next), stats=combatStats(player), growth=growthOf(player);
  const percent=v=>Number((100*v).toFixed(1))+'%';
  const row=(name,value)=>{
    const cell=document.createElement('div');
    const dt=document.createElement('dt'), dd=document.createElement('dd');
    dt.textContent=name;
    dd.textContent=value;
    cell.append(dt,dd);
    return cell;
  };
  ui.attributes.replaceChildren(...Object.entries(STAT_NAMES).map(([key,name])=>{
    const cell=row(name,now[key]);
    const delta=document.createElement('small');
    delta.textContent='+'+(after[key]-now[key]);
    cell.lastChild.append(delta);
    if(key===growth.primary)cell.className='primary';
    return cell;
  }));
  ui['sheet-level-gain'].textContent='다음 레벨 · 공격력 +'+(attackPower(next)-attackPower(player))+
    ' · 생명력\u00a0+'+growth.health+' · '+resourceName(player)+'\u00a0+'+growth.mana;
  ui['primary-effect'].textContent='주 능력치는 '+STAT_NAMES[growth.primary]+'입니다. '+
    (growth.primary==='intellect'?'지능':'민첩')+'이 치명타 확률을 높입니다.';
  ui['growth-detail'].textContent = '레벨마다 ' + STAT_NAMES[growth.primary] + ' +' +
    (after[growth.primary] - now[growth.primary]) + ' · 공격력 +' + growth.power +
    ' (누적 후 소수점 버림). 생명력은 2 + 체력 증가량의 두 배, ' + (resourceName(player) === '기력' ? '기력은' : '마나는') + ' 1 + 지능 증가량의 두 배만큼 늘어납니다.';
  const projected = combatStats(next);
  const rating = (name, key, percentage = false) => {
    const cell = row(name, percentage ? percent(stats[key]) : stats[key]);
    const delta = document.createElement('small');
    delta.textContent = ratingChange(stats[key], projected[key], percentage);
    delta.classList.toggle('decrease', projected[key] < stats[key]);
    cell.lastChild.append(delta);
    return cell;
  };
  ui['combat-ratings'].replaceChildren(
    rating('방어력','armor'), rating('저항 수치','resistance'),
    rating('물리 감소율','armorReduction',true), rating('저항 확률','resistChance',true),
    rating('치명타 확률','critChance',true), rating('강타 확률','crushChance',true));
}

function statList(container, player) {
  container.replaceChildren(...statRows.map(([label, getValue, key]) => {
    const row = document.createElement('div');
    const term = document.createElement('dt');
    const value = document.createElement('dd');
    term.textContent = resourceLabel(label,player);
    value.textContent = getValue(player);
    if (key && gearBonus(player, key)) value.className = 'has-gear-bonus';
    row.append(term, value);
    return row;
  }));
}

export function createEquipmentView(ui, renderer, applyAction) {
  let currentGame;
  let selected = null;
  let pending = false;
  let feedback = '';
  let previous = '';
  let previousStats = '';
  let previousClass = '';
  let previousSlots = '';

  function slotButtons(player, slots) {
    ui['equipment-slots'].replaceChildren(...slots.map(slot => {
      const kind = itemAt(player, slot);
      const item = ITEMS[kind];
      const name = GEAR_SLOTS[item.gearSlot].name;
      const equipped = isEquipped(player, slot);
      const condition = durability(player, slot);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'equipment-slot';
      button.dataset.gearSlot = slot;
      button.setAttribute('aria-pressed', String(selected === slot));
      const icon = document.createElement('canvas');
      icon.setAttribute('aria-hidden', 'true');
      renderer.paintIcon(icon, ITEMS[kind].icon, kind);
      const detail = document.createElement('span');
      const title = document.createElement('strong');
      const rank = upgradeLevel(player, slot);
      title.textContent = item.name + (rank ? ' +' + rank : '');
      title.style.setProperty('--rarity', itemRarity(item).color);
      const label = document.createElement('small');
      label.textContent = itemRarity(item).label + ' · ' + name + (equipped ? ' · 장착 중' : ' · 보관 중') + ' · 내구 ' + condition + '/' + MAX_DURABILITY;
      label.classList.toggle('worn', condition <= 25);
      detail.append(title, label);
      button.append(icon, detail);
      button.addEventListener('click', () => {
        selected = slot;
        pending = false;
        feedback = '';
        paint(currentGame);
        ui['owned-gear-detail'].scrollTop = 0;
      });
      return button;
    }));
  }

  function paint(game) {
    currentGame = game;
    const player = game.player;
    const health = '체력 ' + Math.ceil(player.health) + ' / ' + maxHealth(player);
    ui['sheet-mana'].classList.toggle('energy', resourceName(player) === '기력');
    const mana = resourceName(player) + ' ' + Math.floor(player.mana) + ' / ' + maxMana(player);
    if (ui['sheet-health'].textContent !== health) ui['sheet-health'].textContent = health;
    if (ui['sheet-mana'].textContent !== mana) ui['sheet-mana'].textContent = mana;
    const ownedSlots = ownedEquipmentSlots(player).filter(slot => slot !== 'weapon');
    if (!ownedSlots.includes(selected)) {
      selected = ownedSlots[0] ?? null;
      pending = false;
    }
    const slots = JSON.stringify([player.gear, player.gearItems, player.reserveGear, player.durability, player.upgrades, renderer.itemColors()]);
    const stats = JSON.stringify([player.classId, player.weapon, player.weaponEquipped, player.level, slots]);
    const signature = JSON.stringify([stats, player.xp, selected, pending, feedback]);
    if (signature === previous) return;
    previous = signature;
    if (player.classId !== previousClass) {
      renderer.paintPortrait(ui['sheet-portrait'], player.classId);
      previousClass = player.classId;
    }
    if (stats !== previousStats) {
      paintGrowth(ui,player);
      statList(ui['sheet-stats'], player);
      const weapon = WEAPONS[player.weapon];
      const worn = isEquipped(player, 'weapon');
      const interval = attackInterval(player);
      renderer.paintIcon(ui['weapon-icon'], weapon.icon, player.weapon);
      const rank = upgradeLevel(player, 'weapon');
      ui['weapon-name'].textContent = weapon.name + (rank ? ' +' + rank : '');
      ui['weapon-base'].textContent = (worn ? '착용 중 · ' : '보관 중 · ') + weapon.type + ' · 기본 ' + weapon.interval.toFixed(2) + '초 / 회';
      ui['weapon-rate'].textContent = (worn ? '적용 ' : '맨손 ') + interval.toFixed(2) + '초 / 회 · ' + (1 / interval).toFixed(2) + '회 / 초';
      const condition = durability(player, 'weapon');
      ui['weapon-condition'].textContent = '내구도 ' + condition + '/' + MAX_DURABILITY + (condition ? '' : ' · 기본 피해 절반');
      ui['weapon-condition'].classList.toggle('worn', condition <= 25);
      previousStats = stats;
    }
    if (slots !== previousSlots) {
      const active = document.activeElement?.dataset.gearSlot;
      slotButtons(player, ownedSlots);
      if (active) ui['equipment-slots'].querySelector('[data-gear-slot="' + active + '"]')?.focus({ preventScroll: true });
      previousSlots = slots;
    }
    for (const button of ui['equipment-slots'].children) {
      button.setAttribute('aria-pressed', String(button.dataset.gearSlot === selected));
    }

    const kit = CLASSES[player.classId];
    ui['sheet-name'].textContent = 'Lv. ' + player.level + ' ' + kit.name + ' · ' + kit.role;
    const required = xpToLevel(player.level);
    ui['sheet-xp'].textContent = '경험치 ' + player.xp + ' / ' + required + ' · ' + (required - player.xp) + ' 남음';
    ui['sheet-progress'].max = required;
    ui['sheet-progress'].value = player.xp;
    ui['equipment-feedback'].textContent = feedback;
    ui['equipment-feedback'].hidden = !feedback;
    ui['empty-gear'].hidden = selected !== null;
    ui['owned-gear-detail'].hidden = selected === null;
    if (selected === null) return;
    const item = ITEMS[itemAt(player, selected)];
    const equipped = isEquipped(player, selected);
    const rank = upgradeLevel(player, selected);
    itemHeading(ui['equipment-name'], renderer, item.name + (rank ? ' +' + rank : ''), item, itemAt(player, selected));
    ui['equipment-name'].style.setProperty('--rarity', itemRarity(item).color);
    const statText = { power: '기본 공격력 +', haste: '공격 속도 +', health: '최대 체력 +', mana: '최대 ' + resourceName(player) + ' +', mitigation: '피해 감소 +', skill: '기술 위력 +' };
    const benefits = Object.keys(item.stats).map(key => {
      const bonus = itemStat(player, selected, key);
      const percentage = key === 'haste' || key === 'mitigation';
      return statText[key] + (percentage ? Number((bonus * 100).toFixed(1)) + (key === 'mitigation' ? '%p' : '%') : bonus);
    });
    ui['equipment-effect'].textContent = GEAR_SLOTS[item.gearSlot].name + ' · ' + benefits.join(' · ');
    ui['equipment-grade'].textContent = [itemRarity(item).label, item.level ? '필요 레벨 ' + item.level : '', item.source,setDescription(player,item)].filter(Boolean).join(' · ');
    const comparison = gearComparison(player, selected);
    ui['equipment-compare'].textContent = durability(player, selected) === 0
      ? '내구도 0 · 대장간에서 수리하면 장비 효과가 돌아옵니다.'
      : comparison;
    ui['equipment-state'].hidden = pending;
    ui['equipment-state'].textContent = equipped ? '장착 해제' : '장착';
    ui['equipment-state'].disabled = !equipped && (item.level ?? 1) > player.level;
    ui['equipment-destroy'].hidden = pending;
    ui['equipment-confirm'].hidden = !pending;
    ui['equipment-confirm-note'].textContent = pending ? item.name + (rank ? ' +' + rank : '') + ' · 파괴를 확정할까요?' +
      (equipped ? '\n' + comparison : '') : '';
  }

  ui['equipment-state'].addEventListener('click', () => applyAction(() => {
    const kind = itemAt(currentGame.player, selected);
    const spare = reservedItem(currentGame.player, selected);
    if (toggleEquipment(currentGame, selected, kind)) {
      if (spare) selected = ITEMS[kind].gearSlot;
      feedback = currentGame.message.text;
    }
  }));
  ui['equipment-destroy'].addEventListener('click', () => {
    pending = true;
    paint(currentGame);
    ui['equipment-cancel'].focus();
  });
  ui['equipment-cancel'].addEventListener('click', () => {
    pending = false;
    paint(currentGame);
    ui['equipment-destroy'].focus();
  });
  ui['equipment-confirm-action'].addEventListener('click', () => applyAction(() => {
    pending = false;
    if (destroyItem(currentGame, selected, itemAt(currentGame.player, selected))) feedback = currentGame.message.text;
    ui['close-equipment'].focus();
  }));

  function reset() {
    pending = false;
    feedback = '';
    previous = '';
  }

  function setPane(pane) {
    ui['equipment-pages'].dataset.pane = pane;
    ui['stats-pane'].scrollTop = 0;
    ui['gear-pane-tab'].setAttribute('aria-pressed', String(pane === 'gear'));
    ui['stats-pane-tab'].setAttribute('aria-pressed', String(pane === 'stats'));
  }

  ui['gear-pane-tab'].addEventListener('click', () => setPane('gear'));
  ui['stats-pane-tab'].addEventListener('click', () => setPane('stats'));

  function select(slot) {
    selected = slot;
    setPane('gear');
    reset();
  }

  return { paint, reset, select, setPane };
}
