import {recentLootSlot} from './loot-log.js';
import { itemHeading } from './item-heading.js';
import {paintedIcon} from './painted-icons.js';
import {threadNote} from './stitches.js';
import {householdList} from './handwriting.js';
import {rubbing} from './rubbing.js';
import {ledgerPrints} from './ledger.js';
import {signalMark} from './signal-mark.js';
import {cartCloth} from './cart-cloth.js';
import { activeLesson } from './lessons.js';
import { resourceName, resourceSubject, resourceLabel } from './resource.js';
import { villageMemories } from './memories.js';
import { currentProvision, clothNote } from './provisions.js';
import { wellNotes, trailNotes, groveNotes, prologue, scoutNote } from './chronicle.js';
import { HUNT_GOAL, HUNT_REWARD, QUEST_XP } from './rules.js';
import { CLASSES, PLACES } from './world.js';
import { canTrackQuest, objectives, questCategory, questPlace, trackedQuest } from './quests.js';

import { bagCapacity, setDescription, ITEMS, MAX_DURABILITY, SHOP_STOCK, WEAPONS, durability, isEquipped, itemAt, itemRarity, materialStacks, ownedEquipmentSlots, reserveSlot, reservedItem, upgradeLevel } from './items.js';
import { buyItem, consumableRestore, purchaseBlocker, sellItem, destroyItem, toggleEquipment, useItem } from './inventory.js';
import { createEquipmentView, gearComparison } from './equipment-view.js';
import { createForgeView } from './forge-view.js';
import { canPlantEchoSeed, plantEchoSeed } from './expansion.js';

function questNotes(game, entry) {
  if(entry.id==='lesson')return [activeLesson(game).story,'훈련관 단에게 보고 · '+entry.next];
  if(entry.id==='apiary'){
    const notes={
      offer:'꿀을 파는 분이 자리를 비웠다. 단지에 쪽지 한 장이 붙어 있다.',
      water:'“바람만 불면 물그릇이 뒤집혀서요. 옆에 물 한 병 놔뒀어요.”',
      report:'물을 채우자마자 벌 한 마리가 돌 위에 앉았다. 그 돌은 빼지 말라고 적어 둬야지.',
    };
    return [notes[game.quests.apiary],'동전 12개 · 경험치 20'];
  }
  if(entry.id==='horn')return ['나루가 수레에 그린 신호는 짧게 두 번, 길게 한 번이다. 남쪽 뿔 제단을 돌아 동쪽 뿔로 응답하거나 제단 안에서 낮은뿔과 싸울 수 있다.', '선택 보상 · 동전 18개와 경험치 26'];
  if (entry.id === 'restore') return [trailNotes[game.quests.restore], '샘터 조사 · 겹빛 숲길 개방'];
  if (entry.id === 'forest') return [groveNotes[game.quests.forest], '숲 보상 · 직업 기술 · 희귀 장비 · 레벨 5~10'];
  if (entry.id === 'hunt') {
    const note = entry.done
      ? '작업장 앞 상인 류에게 전리품을 팔고 다음 사냥에 쓸 물약을 살 수 있습니다.'
      : game.quests.hunt === 'available' ? '우물지기 모아와 대화해 동쪽 짐수레 길의 사정을 들어보세요.'
      : entry.stage === '보고 가능' ? (game.quests.askedNaru
        ? '밤빵 하나면 둘이 먹겠네. 나루는 밤을 먹고 할머니는 빵을 드시고.'
        : '나루한테 빵집 가는 길을 그려 달랬는데, 다 그렸으려나?')
      : '동문 밖 짐승을 잡고 노란 표식이 뜬 시체를 조사하면 근처에 떨어진 장작도 챙겨요.';
    return [note, '보상 · 동전 ' + HUNT_REWARD.coins + '개와 경험치 ' + HUNT_REWARD.xp];
  }
  if (entry.id === 'training') {
    const kit = CLASSES[game.player.classId];
    return [kit.skillDescription, '익히는 기술 · ' + kit.skill + ' · ' + resourceName(game.player) + ' ' + kit.manaCost + ' · 재사용 ' + kit.cooldown + '초 · 경험치 ' + QUEST_XP.training];
  }
  if (entry.id === 'provision') {
    const supply=currentProvision(game);
    if (!supply) return ['여덟 집이 함께 순찰복을 지었습니다.', '기초 장비 8부위'];
    const reporting=game.quests.provisionStage==='report' || (supply.delivery && game.quests.provisionStage==='active');
    return [reporting ? supply.reportNote : supply.story,entry.next];
  }
  if (entry.id === 'forge') return ['작업장 앞 대장장이 한의 연습용 장비로 수리와 강화를 익히세요.', '보상 · 무료 수리권 1장과 경험치 8'];
  return [wellNotes[game.quests.well],
    '보상 · 경험치 ' + QUEST_XP.well];
}

export function createGameMenus(ui, renderer, resetInput, focusWorld, applyAction) {
  const journal = ui['journal-dialog'];
  const bag = ui['bag-dialog'];
  const shop = ui['shop-dialog'];
  const { paintIcon } = renderer;
  const equipment = createEquipmentView(ui, renderer, applyAction);
  const forge = createForgeView(ui, renderer, applyAction);
  const dialogs = { journal, bag, shop, equipment: ui['equipment-dialog'], forge: ui['forge-dialog'],
    map: ui['map-dialog'], sound: ui['sound-dialog'], skills: ui['skills-dialog'] };
  let questId = null;
  let selectedSlot = null;
  let lootPreview = false;
  let pendingDestroy = null;
  let bagFeedback = '';
  let shopFeedback = '';
  let purchasedSlot = null;
  let pendingSale = null;
  let currentGame;
  let journalSignature = '';
  let bagSignature = '';
  let bagStacks = new Map();
  let shopSignature = '';
  const touchInput = window.matchMedia('(pointer: coarse)');

  const memories = ui['memory-pages'];
  const switchPage = ui['toggle-memory'];
  function filterMemories(){
    const term=ui['memory-search'].value.replace(/\s/g,'');
    let count=0;
    for(const entry of memories.children){
      entry.hidden=!entry.textContent.replace(/\s/g,'').includes(term);
      if(!entry.hidden)count++;
    }
    ui['memory-count'].textContent=count?'기록 '+count+'건':'결과 없음';
    memories.scrollTop=0;
  }
  ui['memory-search'].oninput=filterMemories;
  function showMemories(game, show) {
    ui['memory-tools'].hidden=!show;
    ui['memory-search'].value='';
    memories.hidden = !show;
    switchPage.setAttribute('aria-expanded',String(show));
    switchPage.textContent = show ? '의뢰 보기' : '마을 기록';
    journal.scrollTop = 0;
    ui['journal-pages'].scrollTop=0;
    if (!show) {
      journalSignature = null;
      journalPage(game);
      return;
    }
    ui['journal-pages'].hidden = true;
    ui['journal-empty'].hidden = true;
    memories.replaceChildren(...villageMemories(game).map(entry=>{
      const article = document.createElement('article');
      const art = document.createElement('canvas');
      art.setAttribute('aria-hidden','true');
      renderer.paintPortrait(art,entry.id,game.quests.restore==='restored');
      const title = document.createElement('h3');
      title.textContent = entry.title;
      const detail = document.createElement('p');
      detail.textContent = entry.text;
      article.append(art,title,detail);
      if(entry.cloth)article.append(cartCloth(HUNT_GOAL,true));
      if(entry.ledger)article.append(ledgerPrints(true));
      if(entry.rubbing || entry.tree)article.append(rubbing(3,entry.tree));
      if(entry.signature)article.append(householdList(true));
      if(entry.signal)article.append(signalMark());
      if(entry.letter){
        const quote=document.createElement('blockquote');
        quote.textContent=entry.letter;
        article.append(quote);
      }
      return article;
    }));
    filterMemories();
  }
  switchPage.addEventListener('click',()=>showMemories(currentGame,memories.hidden));

  function journalPage(game) {
    if (!memories.hidden) return;
    const entries = objectives(game).filter(entry => !entry.done);
    const tracked = trackedQuest(game);
    const active = entries.find(entry => entry.id === questId) ?? entries.find(entry => entry.id === tracked) ?? entries[0];
    questId = active?.id ?? null;
    const pinned = Boolean(active && game.pinnedQuest === active.id);
    const automatic = active?.id === tracked && !pinned;
    const signature = JSON.stringify([entries, questId, game.player.classId, game.pinnedQuest, automatic, touchInput.matches]);
    if (signature === journalSignature) return;
    journalSignature = signature;
    ui['journal-pages'].hidden = !active;
    ui['journal-empty'].hidden = Boolean(active);
    if (!active) {
      ui['journal-tabs'].replaceChildren();
      ui['journal-page'].replaceChildren();
      return;
    }
    ui['track-quest'].hidden = false;
    ui['track-quest'].textContent = pinned ? '추적 고정 해제' : automatic ? '현재 목표 고정' : '이 퀘스트 추적';
    ui['track-quest'].setAttribute('aria-pressed', String(pinned));
    // Only the tracked objective has a route on the map. Reading does not change the pin.
    ui['journal-map'].hidden = active.id !== tracked;
    ui['journal-track-state'].hidden = false;
    const currentTitle = entries.find(entry => entry.id === tracked)?.title;
    ui['journal-track-state'].textContent = pinned ? '고정 추적 중' : automatic ? '자동 추적 중'
      : currentTitle ? currentTitle + ' 추적 중' : '추적하면 지도에 길이 표시돼요.';
    const focusedEntry = document.activeElement?.dataset.journalQuest;
    ui['journal-tabs'].replaceChildren(...entries.map(entry => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'journal-entry';
      button.dataset.journalQuest = entry.id;
      if(entry.id===tracked)button.setAttribute('aria-current','true');
      button.setAttribute('aria-pressed', String(entry.id === active.id));
      const title = document.createElement('strong');
      title.textContent = entry.title;
      const state = document.createElement('small');
      state.textContent = entry.stage;
      button.append(title, state);
      button.addEventListener('click', () => {
        questId = entry.id;
        ui['journal-pages'].scrollTop=0;
        journalPage(currentGame);
        ui['journal-tabs'].querySelector('[aria-pressed="true"]').focus();
      });
      return button;
    }));
    const title = document.createElement('h3');
    title.textContent = active.title;
    const note = document.createElement('p');
    const reward = document.createElement('p');
    [note.textContent, reward.textContent] = questNotes(game, active);
    const reporting = active.id === 'hunt' && active.stage === '보고 가능';
    if (active.id==='hunt' && game.quests.hunt==='hunt' && !reporting) note.textContent=prologue+' '+note.textContent;
    reward.className = 'reward';
    const progress = document.createElement('p');
    progress.className = 'current';
    progress.textContent = active.text;
    if(active.id==='hunt' && active.text.includes(' · ')){
      const [kills,loot]=active.text.split(' · ');
      const second=document.createElement('span');
      second.className='quest-count';
      second.textContent=loot;
      progress.replaceChildren(kills+' · ',second);
    }
    const route = document.createElement('p');
    route.className = 'journal-route';
    route.textContent = [!reporting && active.id !== 'provision' && active.id !== 'apiary' && (active.id !== 'horn' || game.quests.horn==='answer') && active.next, (touchInput.matches && active.touchHint) || active.hint].filter(Boolean).join(' · ');
    route.hidden = !route.textContent;
    const category = questCategory(active.id);
    const badge = document.createElement('span');
    badge.className = 'quest-category';
    badge.hidden = !category;
    if (category) {
      badge.dataset.category = category.type;
      badge.textContent = category.label;
    }
    const seal = document.createElement('canvas');
    seal.setAttribute('aria-hidden','true');
    seal.className='journal-seal';
    const destination=questPlace(game,active.id);
    if (PLACES[destination]) {
      if (PLACES[destination].kind==='person') renderer.paintPortrait(seal,destination);
      else renderer.paintIcon(seal,'landmark',destination);
      seal.dataset.painted='true';
    } else paintedIcon(seal,'scroll');
    ui['journal-page'].replaceChildren(badge, seal, title, note, progress, route, reward);
    if (active.id === 'well') {
      const drawing = document.createElement('div');
      drawing.className = 'well-drawing';
      drawing.dataset.step = game.quests.well;
      drawing.setAttribute('role','img');
      drawing.setAttribute('aria-label', ({
        workshop: '손잡이 옆 쇠테에 빈 구멍이 보인다.',
        repair: '작업장 쪽지 위에 놓인 둥근 머리의 고정쇠.',
      })[game.quests.well] ?? '광장 우물 옆에 나란히 놓인 물통 세 개.');
      note.after(drawing);
    }
    if(active.id==='provision' && clothNote(game)){
      const patch=document.createElement('p');
      patch.id='cloth-note';
      patch.textContent=clothNote(game);
      note.after(patch);
    }
    if(active.id==='forest' && ['scout','inspect'].includes(game.quests.forest) && scoutNote(game.quests)){
      const bell=document.createElement('p');
      bell.id='scout-note';
      bell.textContent=scoutNote(game.quests);
      note.after(bell);
    }
    if(active.id==='horn')note.after(signalMark());
    if(active.id==='hunt' && game.quests.hunt==='hunt'){
      const routeNote=document.createElement('p');
      routeNote.id='thread-note';
      routeNote.classList.toggle('packed', reporting);
      routeNote.textContent=threadNote(game.quests.huntLoot,game.quests.askedNaru);
      note.after(cartCloth(game.quests.huntLoot),routeNote);
      const kills=Math.max(0,HUNT_GOAL-game.quests.huntKills);
      const loot=Math.max(0,HUNT_GOAL-game.quests.huntLoot);
      if(kills||loot){
        const left=document.createElement('p');
        left.id='patrol-left';
        const remaining='남은 사냥 '+kills+'회 · 장작 '+loot+'개';
        const clue=active.searchable
          ? '노란 표식이 남은 시체 '+active.searchable+'구를 조사하세요.'
          : loot>kills?'조사할 시체가 사라졌어요. 다른 짐승을 잡고 주변 장작을 챙기세요.':'';
        left.textContent=remaining+(clue?' · '+clue:'');
        progress.after(left);
      }
    }
    if (focusedEntry) ui['journal-tabs'].querySelector('[data-journal-quest="' + focusedEntry + '"]')?.focus({ preventScroll: true });
  }

  function bagSlot(selection = selectedSlot) {
    return bagStacks.get(selection)?.index ?? selection;
  }

  function bagDetails(player) {
    const slot = bagSlot();
    const kind = itemAt(player, slot);
    const info = ITEMS[kind] ?? WEAPONS[kind];
    const gear = Boolean(kind && typeof slot === 'string');
    const count = bagStacks.get(selectedSlot)?.count ?? 0;
    if (pendingDestroy?.kind !== kind || pendingDestroy?.slot !== selectedSlot) pendingDestroy = null;
    ui['use-item'].hidden = !info?.resource || Boolean(pendingDestroy);
    const restore = info?.resource ? consumableRestore(player, info) : 0;
    ui['use-item'].disabled = restore <= 0;
    ui['item-use-note'].hidden = !info?.resource || Boolean(pendingDestroy);
    if (info?.resource) {
      const resource = info.resource === 'health' ? '체력' : resourceName(player);
      ui['item-use-note'].textContent = restore > 0 ? resource + ' +' + Math.ceil(restore) + ' 회복 가능' : (info.resource === 'health' ? '체력이' : resourceSubject(player)) + ' 가득 찼습니다.';
    }
    const equipped = gear && isEquipped(player, slot);
    ui['bag-guide'].hidden=!gear||info.setRow==null||Boolean(pendingDestroy);
    ui['bag-guide'].dataset.item=kind??'';
    ui['bag-gear-action'].hidden = !gear || Boolean(pendingDestroy);
    ui['bag-gear-action'].textContent = equipped ? '장착 해제' : '장착';
    ui['destroy-item'].hidden = lootPreview || !ITEMS[kind] || Boolean(pendingDestroy);
    ui['item-title'].classList.toggle('just-found',lootPreview && Boolean(kind));
    ui['destroy-confirm'].hidden = !pendingDestroy;
    const rank = gear ? upgradeLevel(player, slot) : 0;
    const title = info ? resourceLabel(info.name,player) + (rank ? ' +' + rank : '') : '가방';
    if (pendingDestroy) ui['destroy-note'].textContent = title +
      (count > 1 ? ' · 1개를 파괴할까요?' : ' · 파괴를 확정할까요?') + (equipped ? '\n' + gearComparison(player, slot) : '');
    if (ui['bag-feedback'].textContent !== bagFeedback) ui['bag-feedback'].textContent = bagFeedback;
    ui['bag-feedback'].hidden = !bagFeedback;
    itemHeading(ui['item-title'], renderer, title, info, kind);
    ui['item-title'].style.setProperty('--rarity', gear ? itemRarity(info).color : '');
    ui['item-grade'].hidden = !gear;
    ui['item-grade'].textContent = gear ? [itemRarity(info).label, info.level ? '필요 레벨 ' + info.level : '', info.source,setDescription(player,info)].filter(Boolean).join(' · ') : '';
    ui['bag-gear-action'].disabled = gear && !equipped && (info.level ?? 1) > player.level;
    ui['item-count'].hidden = count < 2;
    ui['item-count'].textContent = count > 1 ? '이 칸에 ' + count + '개' : '';
    const sale = ITEMS[kind]?.sell;
    ui['bag-sale-note'].hidden = !sale || Boolean(pendingDestroy);
    ui['bag-sale-note'].textContent = sale ? '상인 류에게 판매 · 동전 ' + sale + '개' : '';
    ui['bag-gear-meta'].hidden = !gear;
    ui['bag-gear-meta'].textContent = gear ? (equipped ? '장착 중' : '보관 중') +
      ' · 내구도 ' + durability(player, slot) + '/' + MAX_DURABILITY +
      (durability(player,slot)<MAX_DURABILITY?' · 광장 북쪽 대장장이 한에게 수리':'') : '';
    ui['bag-gear-compare'].hidden = !gear || Boolean(pendingDestroy);
    ui['bag-gear-compare'].textContent = gear ? gearComparison(player, slot) : '';
    ui['item-detail'].textContent = resourceLabel(info?.text ?? info?.type ?? '전리품 또는 보유 장비를 고르세요.',player);
    for (const cell of ui['bag-grid'].children) {
      cell.setAttribute('aria-pressed', String(cell.dataset.slot === selectedSlot));
    }
  }

  function bagCell(slot, kind, label, marker = '', equipped = false) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'bag-cell filled';
    button.dataset.slot = slot;
    button.dataset.group=ITEMS[kind]?.resource?'potion':ITEMS[kind]?.gearSlot||WEAPONS[kind]?'gear':'material';
    button.setAttribute('aria-label', label);
    button.title = label;
    if (ITEMS[kind]?.gearSlot || WEAPONS[kind]) button.style.setProperty('--item-rarity', itemRarity(ITEMS[kind]).color);
    const icon = document.createElement('canvas');
    icon.setAttribute('aria-hidden', 'true');
    paintIcon(icon, (ITEMS[kind] ?? WEAPONS[kind]).icon, kind);
    button.append(icon);
    if (marker) {
      const badge = document.createElement('span');
      badge.className = equipped ? 'bag-worn' : 'bag-count';
      badge.setAttribute('aria-hidden', 'true');
      badge.textContent = marker;
      button.append(badge);
    }
    button.addEventListener('click', () => chooseSlot(slot));
    return button;
  }

  function highlightBag(){
    const group=ui['bag-filter'].value;
    let found=0;
    for(const cell of ui['bag-grid'].querySelectorAll('.filled')){
      const matches=!group||cell.dataset.group===group;
      cell.classList.toggle('bag-muted',!matches);
      if(matches)found++;
    }
    ui['bag-matches'].textContent=group?found+'칸 일치':'';
  }
  ui['bag-filter'].onchange=highlightBag;
  function inventoryPage(game, opening = false) {
    const player = game.player;
    const signature = JSON.stringify([player.satchel,player.materials, player.weapon, player.weaponEquipped,
      player.gear, player.gearItems, player.upgrades, player.durability, player.reserveGear, renderer.itemColors()]);
    if (signature !== bagSignature) {
      bagSignature = signature;
      const focused = document.activeElement?.dataset.slot;
      bagStacks = new Map(materialStacks(player).map(stack => ['stack:' + stack.kind + ':' + stack.part, stack]));
      const materials = Array.from(bagStacks, ([slot, { kind, count }], index) =>
        bagCell(slot, kind, (index + 1) + '번 칸 · ' + resourceLabel(ITEMS[kind].name,player) + (count > 1 ? ' · ' + count + '개' : ''),
          count > 1 ? '×' + count : ''));
      const equipmentCells = ownedEquipmentSlots(player).map(slot => {
        const kind = itemAt(player, slot);
        const rank = upgradeLevel(player, slot);
        const equipped = isEquipped(player, slot);
        const label = (ITEMS[kind] ?? WEAPONS[kind]).name + (rank ? ' +' + rank : '') + (equipped ? ' · 장착 중' : ' · 보관 중');
        const condition=durability(player,slot);
        const cell=bagCell(slot,kind,label+' · '+itemRarity(ITEMS[kind]).label+' · 내구도 '+condition,
          equipped?'장착':'',equipped);
        if(condition<MAX_DURABILITY){
          cell.classList.add('bag-damaged');
          const tag=document.createElement('span');
          tag.className='wear-label';
          tag.setAttribute('aria-hidden','true');
          tag.textContent=condition===0?'파손':condition+'%';
          cell.append(tag);
        }
        return cell;
      });
      const filled = [...materials, ...equipmentCells];
      const empty = Array.from({ length: Math.max(0, bagCapacity(player) - filled.length) }, (_, index) => {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'bag-cell empty';
        cell.disabled = true;
        cell.setAttribute('aria-label', (filled.length + index + 1) + '번 칸 · 비어 있음');
        return cell;
      });
      ui['bag-grid'].replaceChildren(...filled, ...empty);
      highlightBag();
      if (!itemAt(player, bagSlot())) selectedSlot = null;
      if (focused) [...ui['bag-grid'].children].find(cell => cell.dataset.slot === focused)?.focus({ preventScroll: true });
    }
    if (opening && (selectedSlot === null || lootPreview) && !pendingDestroy) {
      selectedSlot = ui['bag-filter'].value ? null : recentLootSlot(game, bagStacks);
      lootPreview = selectedSlot !== null;
      if (lootPreview) bagFeedback = '';
    }
    ui['echo-pocket'].hidden = game.quests.restore !== 'seed';
    const canPlant = canPlantEchoSeed(game);
    ui['use-echo-seed'].disabled = !canPlant;
    const seedGuide = canPlant ? '지금 광장 우물에 씨앗을 심을 수 있습니다.' : '광장 우물 가까이에서 심을 수 있습니다.';
    if (ui['echo-pocket-note'].textContent !== seedGuide) ui['echo-pocket-note'].textContent = seedGuide;
    bagDetails(player);
  }

  function chooseSlot(slot) {
    lootPreview = false;
    selectedSlot = slot;
    pendingDestroy = null;
    bagFeedback = '';
    bagDetails(currentGame.player);
    ui['item-title'].closest('.item-page').scrollTop = 0;
    bag.querySelector('.bag-body').scrollTop = 0;
  }

  function updateBag(action, selection, key) {
    applyAction(() => {
      const slot = bagSlot(selection);
      lootPreview = false;
      action(currentGame, slot, key);
      bagFeedback = currentGame.message.text;
      pendingDestroy = null;
    });
  }

  function shopRow(key, mode, onTrade, count = 1, saleSlot = null) {
    const item = ITEMS[key];
    const displayName=resourceLabel(item.name,currentGame.player);
    const buying = mode === 'buy';
    const blocker = buying ? purchaseBlocker(currentGame.player, key) : '';
    const verb = buying ? '구매' : '판매';
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'shop-item';
    row.dataset.trade = mode + '-' + key;
    row.setAttribute('aria-label', displayName + ' ' + verb);
    const icon = document.createElement('canvas');
    icon.setAttribute('aria-hidden', 'true');
    paintIcon(icon, item.icon, key);
    const detail = document.createElement('span');
    const name = document.createElement('strong');
    name.textContent = displayName + (count > 1 ? ' ×' + count : '');
    detail.append(name);
    if (item.gearSlot) name.style.setProperty('--rarity',itemRarity(item).color);
    const descriptions = [];
    const soldGear = !buying && item.gearSlot;
    const rank = soldGear ? upgradeLevel(currentGame.player, saleSlot) : 0;
    const worn = soldGear && currentGame.player.gear[saleSlot] === 'equipped';
    if (soldGear) {
      name.textContent += rank ? ' +' + rank : '';
      const note = document.createElement('small');
      note.id = 'shop-sale-state-' + key;
      note.textContent = (worn ? '장착 중' : '보관 중') + ' · 내구도 ' + durability(currentGame.player, saleSlot) + '/100';
      descriptions.push(note.id);
      detail.append(note);
    }
    if (buying) {
      const note = document.createElement('small');
      note.id = 'shop-item-note-' + key;
      note.textContent = resourceLabel(item.text,currentGame.player);
      detail.append(note);
      descriptions.push(note.id);
      if (blocker) {
        row.setAttribute('aria-disabled', 'true');
        const status = document.createElement('small');
        status.id = 'shop-item-state-' + key;
        status.className = 'shop-unavailable';
        status.textContent = blocker;
        detail.append(status);
        descriptions.push(status.id);
      }
    }
    const price = document.createElement('span');
    price.className = 'shop-price';
    price.id = 'shop-price-' + mode + '-' + key;
    price.textContent = (buying ? '−' + item.buy : '+' + item.sell) + ' 동전';
    row.setAttribute('aria-describedby', [price.id, ...descriptions].join(' '));
    row.append(icon, detail, price);
    row.addEventListener('click', () => {
      if (blocker) return;
      if (soldGear && (worn || rank > 0)) {
        const itemName = displayName + (rank ? ' +' + rank : '');
        shopFeedback = '';
        pendingSale = { saleSlot, key, rank, itemName, worn };
        shopPage(currentGame);
        row.classList.add('pending-sale');
        row.scrollIntoView({block:'nearest'});
        ui['shop-sale-cancel'].focus();
        return;
      }
      applyAction(() => {
        pendingSale = null;
        const traded = onTrade();
        purchasedSlot = buying && traded && item.gearSlot
          ? itemAt(currentGame.player, item.gearSlot) === key ? item.gearSlot : reserveSlot(key) : null;
        shopFeedback = currentGame.message.text;
      });
    });
    return row;
  }

  function shopPage(game) {
    const confirming=Boolean(pendingSale);
    if (ui['shop-sale-confirm'].hidden===confirming) {
      ui['shop-sale-confirm'].hidden=!confirming;
      ui['shop-body'].inert=confirming;
      ui['shop-jump'].disabled=confirming;
      if (pendingSale) {
        const { key, itemName, worn } = pendingSale;
        ui['shop-sale-note'].textContent = itemName + ' 판매 · 동전 +' + ITEMS[key].sell + (worn ? ' · 장착 효과 해제' : '');
      } else {
        ui['shop-sell'].querySelector('.pending-sale')?.classList.remove('pending-sale');
      }
    }
    ui['shop-equipment'].hidden = !purchasedSlot || Boolean(pendingSale);
    if (ui['shop-feedback'].textContent !== shopFeedback) ui['shop-feedback'].textContent = shopFeedback;
    const { player } = game;
    const signature = JSON.stringify([player.coins, player.materials, player.gear, player.gearItems, player.reserveGear, player.upgrades, player.durability, renderer.itemColors()]);
    if (signature === shopSignature) return;
    shopSignature = signature;
    ui['shop-coins'].textContent = '동전 ' + player.coins;
    const active = document.activeElement?.dataset.trade;
    ui['shop-buy'].replaceChildren(...SHOP_STOCK.map(key => shopRow(key, 'buy', () => buyItem(currentGame, key))));
    const sale = new Map();
    player.materials.forEach((key, slot) => {
      const row = sale.get(key);
      if (row) row.count++;
      else sale.set(key, { slot, count: 1 });
    });
    for (const slot of ownedEquipmentSlots(player)) {
      if (slot !== 'weapon') sale.set(itemAt(player, slot), { slot, count: 1 });
    }
    ui['shop-sell'].replaceChildren(...Array.from(sale, ([key, { slot, count }]) =>
      shopRow(key, 'sell', () => sellItem(currentGame, slot, key), count, slot)));
    if (!sale.size) {
      const empty = document.createElement('p');
      empty.className = 'shop-empty';
      empty.textContent = '판매할 물건이 없습니다.';
      ui['shop-sell'].append(empty);
    }
    if (active) {
      const next = [...shop.querySelectorAll('[data-trade]')].find(row => row.dataset.trade === active);
      (next ?? ui['close-shop']).focus({ preventScroll: true });
    }
  }

  function refresh(game) {
    currentGame = game;
    if (journal.open) journalPage(game);
    if (bag.open) inventoryPage(game);
    if (shop.open) shopPage(game);
    if (dialogs.equipment.open) equipment.paint(game);
    if (dialogs.forge.open) forge.paint(game);
  }

  function isOpen() {
    return Object.values(dialogs).some(dialog => dialog.open);
  }

  function setMapDetail(detail) {
    ui['large-map'].dataset.detail=String(detail);
    ui['map-scale'].textContent=detail?'내 주변 지도':'전체 지도';
    ui['map-zoom'].textContent=detail?'전체 보기':'주변 확대';
    ui['large-map'].setAttribute('aria-label',detail?'내 주변 지도':'확대 지도');
  }
  ui['map-zoom'].addEventListener('click',()=>{
    setMapDetail(ui['large-map'].dataset.detail!=='true');
  });

  function toggle(kind, game, pane = 'gear', origin = null) {
    const dialog = dialogs[kind];
    if (dialog.open) {
      dialog.close();
      return;
    }
    for (const open of Object.values(dialogs)) if (open.open) open.close();
    resetInput();
    currentGame = game;
    if (kind === 'journal') {
      questId = trackedQuest(game) ?? 'hunt';
      showMemories(game,false);
    }
    else if (kind === 'bag') inventoryPage(game, true);
    else if (kind === 'equipment') {
      ui['equipment-back-bag'].hidden = origin !== 'bag';
      equipment.setPane(pane);
      equipment.paint(game);
    }
    else if (kind === 'forge') forge.paint(game);
    else if (kind === 'shop') {
      shopFeedback = '';
      purchasedSlot = null;
      pendingSale = null;
      shopPage(game);
    }
    if(kind==='map')setMapDetail(false);
    dialog.showModal();
    // A closed dialog has no scroll box. Reset only after layout exists.
    if (kind === 'journal') ui['journal-pages'].scrollTop=0;
    if (kind==='shop' || kind==='forge') ui[kind+'-body'].scrollTop=0;
    if (kind === 'forge' && !ui['forge-lesson'].hidden) ui['forge-lesson-action'].focus();
  }

  ui['equipment-back-bag'].addEventListener('click', () => {
    toggle('bag', currentGame);
    ui['bag-equipment'].focus();
  });
  ui['journal-map'].onclick=()=>toggle('map',currentGame);
  ui['map-journal'].onclick=()=>toggle('journal',currentGame);
  ui['track-quest'].addEventListener('click', () => applyAction(() => {
    if (!canTrackQuest(currentGame, questId)) return;
    currentGame.autoSupplyPin=false;
    currentGame.pinnedQuest = currentGame.pinnedQuest === questId ? null : questId;
    currentGame.revision++;
  }));
  const stock=ui['shop-body'], jump=ui['shop-jump'];
  function updateStockJump() {
    const end=stock.scrollHeight-stock.clientHeight-stock.scrollTop<2;
    const selling=stock.scrollTop>1 && (end || ui['shop-sell'].getBoundingClientRect().top<=stock.getBoundingClientRect().top+32);
    jump.textContent=selling?'구매 목록 보기':'판매 목록 보기';
    jump.setAttribute('aria-controls',selling?'shop-buy':'shop-sell');
  }
  stock.addEventListener('scroll',updateStockJump,{passive:true});
  jump.addEventListener('click',()=>{
    if(jump.getAttribute('aria-controls')==='shop-buy')stock.scrollTop=0;
    else ui['shop-sell'].scrollIntoView({block:'start'});
    updateStockJump();
  });

  ui['shop-sale-cancel'].addEventListener('click', () => {
    const selection = pendingSale;
    pendingSale = null;
    shopPage(currentGame);
    if (selection) shop.querySelector('[data-trade="sell-' + selection.key + '"]').focus();
  });
  ui['shop-sale-accept'].addEventListener('click', () => applyAction(() => {
    if (!pendingSale) return;
    const { saleSlot, key, rank } = pendingSale;
    pendingSale = null;
    if (rank === upgradeLevel(currentGame.player, saleSlot) && sellItem(currentGame, saleSlot, key)) {
      shopFeedback = currentGame.message.text;
    }
    ui['close-shop'].focus();
  }));
  ui['shop-equipment'].addEventListener('click', () => {
    if (!purchasedSlot) return;
    if (reservedItem(currentGame.player, purchasedSlot)) {
      lootPreview = false;
      selectedSlot = purchasedSlot;
      toggle('bag', currentGame);
    } else {
      equipment.select(purchasedSlot);
      toggle('equipment', currentGame);
    }
  });
  ui['use-echo-seed'].addEventListener('click', () => applyAction(() => {
    if (plantEchoSeed(currentGame)) bag.close();
  }));
  ui['bag-gear-action'].addEventListener('click', () => applyAction(() => {
    const kind = itemAt(currentGame.player, selectedSlot);
    const spare = reservedItem(currentGame.player, selectedSlot);
    if (toggleEquipment(currentGame, selectedSlot, kind)) {
      lootPreview = false;
      if (spare) selectedSlot = ITEMS[spare].gearSlot;
      bagFeedback = currentGame.message.text;
    }
  }));
  ui['use-item'].addEventListener('click', () =>
    updateBag(useItem, selectedSlot, itemAt(currentGame.player, bagSlot())));
  ui['destroy-item'].addEventListener('click', () => {
    const kind = itemAt(currentGame.player, bagSlot());
    if (!kind || lootPreview) return;
    pendingDestroy = { kind, slot: selectedSlot };
    bagFeedback = '';
    bagDetails(currentGame.player);
    ui['destroy-cancel'].focus();
  });
  ui['destroy-cancel'].addEventListener('click', () => {
    pendingDestroy = null;
    bagDetails(currentGame.player);
    ui['destroy-item'].focus();
  });
  ui['destroy-accept'].addEventListener('click', () => {
    if (pendingDestroy) updateBag(destroyItem, pendingDestroy.slot, pendingDestroy.kind);
    ui['close-bag'].focus();
  });

  for (const [kind, dialog] of Object.entries(dialogs)) {
    ui['close-' + kind].addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => {
      if (kind === 'bag') {
        pendingDestroy = null;
        bagFeedback = '';
      }
      if (kind === 'equipment') equipment.reset();
      if (kind === 'forge') forge.reset();
      if (!isOpen()) focusWorld();
    });
  }

  function confirmLesson() {
    if (!dialogs.forge.open || ui['forge-lesson'].hidden || !ui['forge-confirm'].hidden ||
        document.activeElement !== ui['forge-lesson-action']) return false;
    ui['forge-lesson-action'].click();
    return true;
  }

  for (const [dialog, panel, cancel] of [
    [bag, 'destroy-confirm', 'destroy-cancel'],
    [dialogs.equipment, 'equipment-confirm', 'equipment-cancel'],
    [dialogs.forge, 'forge-confirm', 'forge-cancel'],
    [shop, 'shop-sale-confirm', 'shop-sale-cancel'],
  ]) {
    dialog.addEventListener('cancel', event => {
      if (ui[panel].hidden) return;
      event.preventDefault();
      ui[cancel].click();
    });
  }

  // Closing a bag preserves its selection for this hero. A new hero can own
  // entirely different equipment in the same slot.
  function clearCharacter(){
    selectedSlot=pendingDestroy=null;
    lootPreview=false;
    bagSignature=shopSignature=journalSignature='';
    bagStacks.clear();
    ui['bag-filter'].value='';
    ui['memory-search'].value='';
    memories.replaceChildren();
  }
  return { refresh, toggle, isOpen, confirmLesson, clearCharacter };
}
