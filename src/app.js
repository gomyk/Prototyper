import {combatFrame} from './impact.js';
import {dropMarker,markerHit} from './drop-marker.js';
import {paintedIcon} from './painted-icons.js';
import {ink} from './field-ink.js';
import {keptThread} from './stitches.js';
import {castTime} from './enemy-spells.js';
import {advanceWalk} from './walk-cycle.js';
import {wellPulses,showWellClicks} from './well-sound.js';
import {hornPulses,drawPulses} from './horn-signal.js';
import {roster} from './roster.js';
import {snapshot} from './state.js';
import {createReader,speakerLabel} from './dialogue-reader.js';
import { arrivalLines, arrivalScene, openingLine, QUESTION_PAGE, askNaru, newOpeningCues } from './arrival.js';
import { createLootLog } from './loot-log.js';
import { attackMatchup } from './stats.js';
import { resourceName } from './resource.js';
import { enemyLabels } from './enemy-audio.js';
import { cooldownText, guardText, healingText, ailments, lowHealth, recoverySeconds, pursuerCount } from './feedback.js';
import { loadSceneArt } from './scene-art.js';
import { HORN_RING, SUN_COURT } from './lands.js';
import { isHomecoming, patrolReceiptFor, isPatrolReport } from './chronicle.js';
import { CLASSES, ELITE_AREA, FOREST_BOSS_AREA, INTERACTION_RANGE, PLACES, distance, inRect, regionAt } from './world.js';
import { beginRevival, collectDrop, dropSpaceMessage, inCombat, selectedMonster } from './combat.js';
import { nearbyRespawn, cancelAttack, focusRisk, frameSeconds, requestBasicAttack, startDodge, step, toggleAuto } from './game.js';
import { describePlace, isPatrolDrop, patrolCombatCue, nearbyPlace, objectives, performInteraction, questCategory, questMarkers, questNavigation, startAdventure, trackedQuest } from './quests.js';
import { basicAction, basicRange, browserStorage, createGame, maxHealth, maxMana, notify, SAVE_KEY, xpToLevel } from './state.js';
import { createRenderer } from './renderer.js';
import { drawQuestMapIcon } from './quest-map-icons.js';
import { createEngine } from './engine.js';
import { createTouchStick, simultaneousControls, gameGestures } from './touch.js';
import { DODGE, HUNT_GOAL, HUNT_REWARD, LOOT_RANGE, REVIVAL, TRAINING_RANGE } from './rules.js';
import { createGameMenus } from './game-menus.js';
import { toggleEquipment, useItem } from './inventory.js';
import { gearComparison } from './equipment-view.js';
import { createQuestInput, QUEST_READ_MS } from './quest-input.js';
import { currentProvision, isProvisionDrop, escortSupply } from './provisions.js';
import { createSkillBook } from './skill-book.js';
import { forestOpen, isBoss } from './expansion.js';
import { bagCapacity, ITEMS, canAddGear, ownsGear, ownedEquipmentSlots, isEquipped, itemAt, MAX_DURABILITY, bagSlotsUsed, durability, equipmentLabel, mostDamagedWornSlot } from './items.js';

const ui = Object.fromEntries([...document.querySelectorAll('[id]')].map(element => [element.id, element]));
const paintLootLog=createLootLog(ui['loot-log']);
const guide=ui['guide-dialog'];
const guideFrame=ui['guide-frame'];
let pendingGuideItem;
function sendGuideItem(){
  if(pendingGuideItem)guideFrame.contentWindow.postMessage({item:pendingGuideItem},location.origin);
}
guideFrame.addEventListener('load',sendGuideItem);
function openGuide(item){
  pendingGuideItem=item;
  if(!guideFrame.hasAttribute('src'))guideFrame.src='/src/guide.html';
  else sendGuideItem();
  guide.showModal();
  guideFrame.focus();
}
ui['open-guide'].onclick=()=>openGuide();
ui['bag-guide'].onclick=()=>openGuide(ui['bag-guide'].dataset.item);
window.addEventListener('message',event=>{
  if(event.origin===location.origin && event.source===ui['guide-frame'].contentWindow && event.data==='close-guide')guide.close();
});
ui['journal-dialog'].addEventListener('close',()=>guide.close());
const profile = new URLSearchParams(window.location.search).get('profile');
const levelOneProfile = ['level1', 'level1-28', 'level1-60', 'level1-70', 'level1-90', 'level1-91', 'level1-158','level1-243','level1-245','level1-265'].includes(profile);
let saveKey = levelOneProfile ? SAVE_KEY + '-' + profile : SAVE_KEY;
let storage = browserStorage(saveKey);
ui['profile-note'].hidden = !levelOneProfile;
const canvas = ui.world;
async function prepareScene() {
  const progress = ui['loading-progress'];
  const status = ui['loading-status'];
  try {
    const [engine, art] = await Promise.all([
      createEngine(canvas),
      loadSceneArt((ready, total) => {
        progress.max = total;
        progress.value = ready;
        if(!progress.hidden)ui["loading-thread"].setAttribute("stroke-dashoffset",100*(total-ready)/total);
        if (!progress.hidden) ui['loading-count'].textContent = ready + ' / ' + total;
        if (ready === total && !progress.hidden) status.textContent = '마을을 준비하는 중…';
      }),
    ]);
    const renderer = createRenderer(canvas, ui['mini-map'], engine.surface, ui['large-map'], art);
    return { engine, renderer };
  } catch (error) {
    ui['loading-count'].hidden = true;
    progress.hidden = true;
    status.textContent = '마을을 불러오지 못했습니다. 연결을 확인해 주세요.';
    const retry = ui['loading-retry'];
    retry.hidden = false;
    retry.onclick = () => location.reload();
    retry.focus();
    throw error;
  }
}
const { engine, renderer } = await prepareScene();
ui['scene-loading'].hidden = true;
for (const icon of document.querySelectorAll('[data-map-action]')) {
  drawQuestMapIcon(icon.getContext('2d'), icon.dataset.mapAction, 6, 6, 9, '#f9deb1');
}
const stick = createTouchStick(ui['touch-stick'], ui['stick-knob']);
const soundKey = 'prototyper-sound-muted';
const volumeKey = 'prototyper-sound-volume';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const touchInput = window.matchMedia('(pointer: coarse)');
let muted = false;
let volume = 85, enemyVolume = 1;
try {
  muted = window.localStorage.getItem(soundKey) === '1';
  const saved = window.localStorage.getItem(volumeKey);
  if (saved !== null && Number.isFinite(Number(saved))) volume = Math.max(0, Math.min(100, Number(saved)));
} catch { /* Browser storage may be off. */ }

function updateEnemyPreview() {
  ui['enemy-preview'].disabled = muted || volume === 0 || enemyVolume === 0;
}
for (const [key, label] of Object.entries(enemyLabels)) ui['enemy-choice'].add(new Option(label, key));
ui['enemy-preview'].addEventListener('click', () => engine.play([ui['enemy-choice'].value]));
const openingSoundButtons=[ui['title-sound'],ui['arrival-sound']];
function updateSoundToggle() {
  updateEnemyPreview();
  engine.mute(muted);
  engine.volume(volume / 100);
  ui['sound-mute'].checked = muted;
  ui['sound-volume'].value = volume;
  ui['sound-volume-value'].value = volume + '%';
  ui['sound-preview'].disabled = muted || volume === 0;
  const audible=!muted && volume>0;
  ui['sound-label'].textContent = audible ? '음향' : '음소거';
  ui['sound-button'].classList.toggle('muted',!audible);
  for(const button of openingSoundButtons){
    button.setAttribute('aria-pressed',String(audible));
    button.title=audible?'효과음 끄기':volume===0?'효과음 켜기 · 음량 85%':'효과음 켜기';
  }
}
updateSoundToggle();
function setMuted(value) {
  muted=value;
  updateSoundToggle();
  try { window.localStorage.setItem(soundKey, muted ? '1' : '0'); } catch { /* Keep the current session preference. */ }
}
ui['sound-mute'].addEventListener('change',()=>setMuted(ui['sound-mute'].checked));
function setVolume(value) {
  volume=value;
  updateSoundToggle();
  try { window.localStorage.setItem(volumeKey, String(volume)); } catch { /* Keep the current session preference. */ }
}
ui['sound-volume'].addEventListener('input',()=>setVolume(Number(ui['sound-volume'].value)));
function toggleOpeningSound(){
  if(!volume){
    setVolume(85);
    setMuted(false);
  }else setMuted(!muted);
}
for(const b of openingSoundButtons)b.addEventListener('click',toggleOpeningSound);
ui['sound-preview'].addEventListener('click', () => engine.play([basicAction(game.player).sound]));
function preference(id, apply) {
  const input = ui[id], key = 'prototyper-' + id;
  try {
    const saved = localStorage.getItem(key);
    if (saved !== null && Number.isFinite(+saved)) input.value = saved;
  } catch { /* Session only. */ }
  function update() {
    ui[id + '-value'].value = input.value + '%';
    apply(input.valueAsNumber / 100);
  }
  input.addEventListener('input', () => {
    update();
    try { localStorage.setItem(key, input.value); } catch { /* Session only. */ }
  });
  update();
}
preference('enemy-volume', value => {
  enemyVolume = value;
  engine.enemyVolume(value);
  updateEnemyPreview();
});
let shakeStrength = 1;
preference('shake-strength', value => { shakeStrength = value; });
ui['shake-strength'].disabled = reducedMotion.matches;
reducedMotion.addEventListener('change', e => { ui['shake-strength'].disabled = e.matches; });
let managed=false,heroName='';
try{managed=!levelOneProfile && (localStorage.getItem('wellside:chooser')==='1'||Object.keys(localStorage).some(k=>k.startsWith(SAVE_KEY+':hero:')));}catch{}
const recovered = managed?null:storage.read();
let game = recovered ?? createGame('knight');
let started = Boolean(recovered);
let lastFrame = null;
let lastUI = -Infinity;
let lastSave = -Infinity;
let savedRevision = -1;
let savedMessage = -1;
let messageAt = -Infinity;
let objectiveRows = [];
let paintedClass = '';
let quickTonicColors;
let superseded = false;
let reopenPlaceAt = 0;
let lastConfirmedPlace;
const placeInput = createQuestInput(locked => {
  ui['place-actions'].dataset.reading = String(locked);
  ui['place-reading'].hidden = !locked;
  for (const button of document.querySelectorAll('#place-actions button, #place-receipt button')) {
    button.setAttribute('aria-disabled', String(locked || button.disabled));
  }
});
const keys = new Set();
const eliteWarningMargin = 44;
const eliteWarningArea = { x: ELITE_AREA.x - eliteWarningMargin, y: ELITE_AREA.y - eliteWarningMargin,
  width: ELITE_AREA.width + eliteWarningMargin * 2, height: ELITE_AREA.height + eliteWarningMargin * 2 };
const movement = new Map([
  ['KeyW', [0, -1]], ['ArrowUp', [0, -1]], ['KeyS', [0, 1]], ['ArrowDown', [0, 1]],
  ['KeyA', [-1, 0]], ['ArrowLeft', [-1, 0]], ['KeyD', [1, 0]], ['ArrowRight', [1, 0]],
]);

const menus = createGameMenus(ui, renderer, resetInput, focusWorld, userAction);
const skillBook = createSkillBook(ui,()=>game,menus,userAction);
const menuArt = {charm:'cuirass',journal:'ledger',bag:'pack',sound:'hornSound'};
const actionArt = {sword:'strike',boot:'evade',hand:'interact',auto:'focus'};
paintedIcon(document.getElementById('cancel-icon'),'stop');
paintedIcon(ui['open-book-glyph'],'library');
paintedIcon(document.getElementById('journal-compass'),'compass');
for (const icon of document.querySelectorAll('canvas[data-icon]')) {
  if(!icon.closest('#game-hud,#journal-dialog,.kit-window') || !ink(icon,icon.dataset.icon))renderer.paintIcon(icon, icon.dataset.icon);
  const key = icon.dataset.icon;
  const art = icon.closest('.action-rail') ? actionArt : icon.closest('#quick-menu') ? menuArt : null;
  paintedIcon(icon,art?.[key] ?? key);
}

function resetInput() {
  keys.clear();
  stick.reset();
}

function updateHint(hint,entry) {
  const text = (touchInput.matches && entry.touchHint) || entry.hint || '';
  if (hint.textContent !== text) hint.textContent = text;
  if (hint.hidden !== !text) hint.hidden = !text;
}

function paintObjectives() {
  const entries = objectives(game).filter(entry => !entry.done);
  const tracked = trackedQuest(game);
  ui['quest-tracker'].hidden = tracked === null;
  const active = entries.findIndex(entry => entry.id === tracked);
  const mapGoal = ui['map-dialog'].open ? entries[active] : null;
  const route = mapGoal && questNavigation(game, mapGoal.id);
  const mapText = mapGoal ? route?.hint || (mapGoal.id === 'provision' ? mapGoal.text : mapGoal.next || mapGoal.text) : '';
  ui['map-goal'].hidden = !mapText;
  if (ui['map-goal-text'].textContent !== mapText) ui['map-goal-text'].textContent = mapText;
  const mapCategory = questCategory(mapGoal?.id);
  const mapBadge = ui['map-goal-type'];
  mapBadge.hidden = !mapCategory;
  if (mapCategory && mapBadge.dataset.category !== mapCategory.type) {
    mapBadge.dataset.category = mapCategory.type;
    mapBadge.textContent = mapCategory.label;
  }
  ui['map-goal'].dataset.category = mapCategory?.type ?? '';
  if (active > 0) entries.unshift(entries.splice(active, 1)[0]);
  // An attack or pickup can change the text between pointerdown and pointerup.
  // Keep the tracked button connected until the actual quest changes.
  entries.forEach((entry,i) => {
    const selected = entry.id === tracked;
    let row = objectiveRows[i];
    if (!row || row.id !== entry.id || row.selected !== selected) {
      const previous = ui['quest-list'].children[i];
      row = objectiveRows[i] = createObjectiveRow(entry, tracked);
      if (previous) previous.replaceWith(row.item);
      else ui['quest-list'].append(row.item);
    }
    updateObjectiveRow(row, entry);
  });
  objectiveRows.length = entries.length;
  while (ui['quest-list'].childElementCount > entries.length) ui['quest-list'].lastElementChild.remove();
}

function createObjectiveRow(entry, tracked) {
  const item = ui['objective-template'].content.firstElementChild.cloneNode(true);
  item.dataset.quest = entry.id;
  item.classList.toggle('tracked', entry.id === tracked);
  const category = questCategory(entry.id);
  if (category && entry.id === tracked) {
    const open=document.createElement('button');
    open.className='objective-open';
    open.type='button';
    open.setAttribute('aria-label',entry.title+' 일지 열기');
    open.addEventListener('click',()=>userAction(()=>menus.toggle('journal',game)));
    item.append(open);
    item.dataset.category = category.type;
    const badge = item.querySelector('.quest-category');
    badge.dataset.category = category.type;
    badge.textContent = category.label;
    badge.hidden = false;
  }
  item.querySelector('strong').textContent = entry.title;
  return {
    item, id:entry.id, selected:entry.id === tracked,
    title:item.querySelector('strong'), open:item.querySelector('.objective-open'),
    description:item.querySelector('p'), hint:item.querySelector('.objective-hint'),
    next:item.querySelector('.objective-next')
  };
}

function updateObjectiveRow(row, entry) {
  const {title,open,description,hint,next} = row;
  if (title.textContent !== entry.title) {
    title.textContent = entry.title;
    open?.setAttribute('aria-label',entry.title+' 일지 열기');
  }
  if (row.text !== entry.text) {
    row.text = entry.text;
    const counts = entry.id === 'hunt' ? entry.text.split(' · ') : [];
    if (counts.length === 2) {
      if (!row.cue) {
        row.cue = document.createElement('small');
        row.cue.className = 'patrol-cue';
        description.after(row.cue);
        row.counts = counts.map(() => {
          const span = document.createElement('span');
          span.className = 'quest-count';
          return span;
        });
        description.replaceChildren(row.counts[0], ' · ', row.counts[1]);
      }
      counts.forEach((text,i) => { row.counts[i].textContent = text; });
    } else {
      row.cue?.remove();
      row.cue = row.counts = null;
      description.textContent = entry.text;
    }
  }
  updateHint(hint,entry);
  if (next.textContent !== (entry.next ?? '')) next.textContent = entry.next ?? '';
  if (next.hidden !== !entry.next) next.hidden = !entry.next;
}

function paintUI() {
  const { player, auto } = game;
  const restored = game.quests.well === 'restored';
  renderer.setItemColors(restored);
  if (restored !== quickTonicColors) {
    renderer.paintIcon(ui['quick-tonic-art'], 'loot-tonic');
    quickTonicColors = restored;
  }
  const kit = CLASSES[player.classId];
  const region = regionAt(player);
  const health = maxHealth(player);
  const mana = maxMana(player);
  const resource = resourceName(player);
  const tonics = player.materials.filter(item => item === 'tonic').length;
  ui['quick-tonic'].hidden = !tonics || game.fallen;
  ui['quick-tonic'].disabled = player.health >= health;
  const tonicLabel = '회복 물약 ' + tonics + '개 사용';
  if (ui['quick-tonic'].getAttribute('aria-label') !== tonicLabel) {
    ui['quick-tonic'].setAttribute('aria-label', tonicLabel);
    ui['quick-tonic-count'].textContent = '회복 물약 ×' + tonics;
  }
  const { place: nearby, drop: nearbyDrop } = currentInteraction();
  const target = selectedMonster(game);
  const fighting = inCombat(game);
  const localTraining = distance(player, PLACES.trainer) < TRAINING_RANGE;
  const trainingReminder = !localTraining || trackedQuest(game) === 'training' ? '' : game.quests.training === 'report'
    ? '실습 완료 · 단에게 대화해 기술 습득' : game.training.active
      ? (touchInput.matches ? '직업 실습 · 첫 기술 슬롯을 탭' : '직업 실습 · 1로 기술 사용') : '';
  ui['training-reminder'].hidden = !trainingReminder || game.fallen;
  if (ui['training-reminder'].textContent !== trainingReminder) ui['training-reminder'].textContent = trainingReminder;
  ui.region.textContent = region;
  const eliteWarning = inRect(player,HORN_RING)||inRect(player,SUN_COURT)||isBoss(target?.kind) || inRect(player, eliteWarningArea) || inRect(player, FOREST_BOSS_AREA);
  ui['zone-danger'].hidden = !eliteWarning;
  const dangerLabel = region === '정예 구역' || inRect(player,SUN_COURT) || inRect(player, FOREST_BOSS_AREA) ? '위험 구역' : '정예 접근';
  const band = region==='해시계 회랑' ? '6–10' : region === '겹빛 숲' ? (player.y >= -255 ? '5–6' : player.y >= -451 ? '7–8' : '9–10') :
    ['회색 들판', '동쪽 샘터','갈대 물길','바람목 초지'].includes(region) ? '1–3' : '';
  ui['zone-level'].hidden = !band;
  ui['zone-level'].textContent = band ? 'Lv. ' + band : '';
  ui['map-title'].textContent = forestOpen(game) ? '여덟 물길의 땅' : '우물가와 회색 들판 · 물길 지도';
  if (ui['zone-danger'].textContent !== dangerLabel) ui['zone-danger'].textContent = dangerLabel;
  ui.zone.classList.toggle('zone-danger', eliteWarning);
  ui.zone.classList.toggle('beside-stairs', !eliteWarning && player.x>=245 && player.x<=350 &&
    player.y>=0 && player.y<=345);
  ui['target-banner'].classList.toggle('target-elite', isBoss(target?.kind));
  canvas.dataset.positionX = String(player.x);
  canvas.dataset.positionY = String(player.y);
  canvas.dataset.wellState = game.quests.well;
  const name=ui['character-name'];
  const named=heroName && heroName!==kit.name;
  const primary=started?(named?heroName:kit.name):'직업 선택';
  const suffix=started?' · '+(named?kit.name:kit.role):'';
  if(name.title!==primary+suffix){
    const detail=document.createElement('span');
    detail.textContent=suffix;
    name.replaceChildren(primary,detail);
    name.title=primary+suffix;
  }
  const portraitKey = player.classId + '-' + forestOpen(game);
  if (paintedClass !== portraitKey) {
    paintedClass = portraitKey;
    ui['mana-meter'].setAttribute('aria-label', resource);
    document.body.dataset.resource = resource === '기력' ? 'energy' : 'mana';
    renderer.paintPortrait(ui['hud-portrait'],player.classId,forestOpen(game));
    renderer.paintPortrait(ui['menu-portrait'],player.classId,forestOpen(game));
    ui['hud-portrait'].dataset.portrait=player.classId;
    ui['menu-portrait'].dataset.portrait=player.classId;
  }
  ui['health-meter'].max = health;
  ui['health-meter'].value = player.health;
  const hpRatio=String(ui['health-meter'].value/health);
  const hpTrack=ui['health-meter'].parentElement;
  if(hpTrack.style.getPropertyValue('--hp')!==hpRatio)hpTrack.style.setProperty('--hp',hpRatio);
  ui['health-number'].textContent = Math.ceil(player.health) + ' / ' + health;
  ui['mana-meter'].max = mana;
  ui['mana-meter'].value = player.mana;
  const ratio = String(ui['mana-meter'].value / mana);
  const fill = ui['resource-fill'];
  if (fill.style.getPropertyValue('--remaining') !== ratio) fill.style.setProperty('--remaining', ratio);
  ui['mana-number'].textContent = resource + ' ' + Math.floor(player.mana) + ' / ' + mana;
  const seconds=recoverySeconds(player,fighting);
  const status=ui['combat-status'];
  const chasing=fighting?pursuerCount(game.monsters):0;
  const caption=chasing?'추격 ×'+chasing:fighting?'전투 중':seconds?'회복 '+seconds+'초':'';
  if(status.textContent!==caption){
    status.textContent=caption;
    status.classList.toggle('recovering',seconds>0);
    status.classList.toggle('pursued',chasing>0);
    status.title=chasing?'적이 따라오는 동안에는 자연 회복이 멈춰요':seconds?'자연 회복으로 체력이 가득 찰 때까지 약 '+seconds+'초':'';
  }
  ui['level-info'].textContent = 'Lv. ' + player.level;
  ui['xp-meter'].max = xpToLevel(player.level);
  ui['xp-meter'].value = player.xp;
  const xpGain = game.xpGain?.until > game.time;
  const activeBuff = guardText(game) || healingText(game);
  ui['xp-label'].classList.toggle('buff', Boolean(activeBuff));
  ui['xp-label'].textContent = activeBuff || '경험치 ' + player.xp + ' / ' + xpToLevel(player.level);
  ui['xp-delta'].hidden = !xpGain;
  if (xpGain) ui['xp-delta'].textContent = '+' + game.xpGain.amount + ' 획득';
  const story = game.storyBeat?.until > game.time ? game.storyBeat : null;
  ui['story-result'].hidden = !story;
  ui['story-result'].classList.toggle('departing',Boolean(story && game.walking));
  if (story && ui['story-result-title'].textContent !== story.title) {
    ui['story-result-title'].textContent = story.title;
    ui['story-result-text'].textContent = story.text;
  }
  const levelUp = game.levelUp?.until > game.time;
  const lesson=game.lessonNotice?.until>game.time ? game.lessonNotice.text : '';
  ui['level-up'].hidden = !levelUp && !lesson;
  if (!levelUp && lesson)ui['level-up'].textContent=lesson;
  if (levelUp) {
    const {health, mana, power} = game.levelUp.gains;
    const {promoted,lessons} = game.levelUp;
    const bonus = [promoted.length && '승급 · '+promoted.slice(0,2).join(', ')+(promoted.length>2?' 외 '+(promoted.length-2)+'개':''),
      lessons.length && '새 수련 · '+lessons[0]+' (기술서)'].filter(Boolean);
    const text = '레벨 ' + game.levelUp.level + ' 달성\n생명력 +' + health + ' · ' + resource + ' +' + mana + ' · 공격력 +' + power + (bonus.length?'\n'+bonus.join('\n'):'')+(lesson?'\n'+lesson:'');
    if (ui['level-up'].textContent !== text) ui['level-up'].textContent = text;
  }
  const capacityLabel = '가방 ' + bagSlotsUsed(player) + ' / ' + bagCapacity(player) + '칸';
  if (ui['loot-info'].textContent !== capacityLabel) ui['loot-info'].textContent = capacityLabel;
  ui['coin-info'].textContent = '동전 ' + player.coins;
  ui['manual-count'].textContent = '일반 처치 ' + player.manualKills;
  ui['auto-count'].textContent = '집중 사냥 처치 ' + player.autoKills;
  ui['target-banner'].hidden = !target;
  const danger = !game.fallen && lowHealth(player);
  ui['health-warning'].hidden = !danger;
  status.hidden = !caption || danger;
  ui['quest-tracker'].classList.toggle('in-battle',Boolean(fighting && game.monsters.some(m=>m.health>0 && (m.target==='player'||m.casting))));
  const cast=target?.casting;
  ui['target-state'].style.color=cast?.color??'';
  if (target) {
    const hit=attackMatchup(player,target).chance;
    ui['target-effects'].textContent = [hit<1?'적중 '+Math.round(hit*100)+'%':'',ailments(game,target)].filter(Boolean).join(' · ');
    ui['target-info'].textContent = 'Lv. ' + target.level + ' ' + target.name + ' · ' + Math.ceil(target.health) + ' / ' + target.hp;
    const banner=ui['target-banner'];
    const phase=cast?'cast':target.windup>0?'windup':'idle';
    if(banner.dataset.phase!==phase)banner.dataset.phase=phase;
    if(ui['target-health'].value!==target.health || ui['target-health'].max!==target.hp){
      banner.style.setProperty('--target-hp',String(Math.min(1,Math.max(0,target.health/target.hp))));
    }
    ui['target-health'].max = target.hp;
    ui['target-health'].value = target.health;
    ui['target-state'].textContent = cast ? cast.name+' · '+castTime(cast.remaining) : target.target === 'trainer' ? '훈련관 주시' :
      (isBoss(target.kind) ? '정예 · ' : '') + (target.windup > 0 ? '공격 준비' :
        target.target === 'player' ? '나를 주시' : '조준 중');
  }
  const paused = auto.state === 'paused';
  const recovered = paused && !focusRisk(game);
  ui['auto-button'].setAttribute('aria-pressed', String(auto.state === 'hunting'));
  ui['auto-button'].classList.toggle('auto-paused', paused);
  ui['auto-label'].textContent = auto.state === 'hunting' ? '집중 해제' : paused ? '집중 재개' : '집중 사냥';
  const pauseHelp = paused ? fighting ? '적의 공격은 계속돼요. 이동해 거리를 벌리세요.' : recovered
    ? (touchInput.matches ? '집중 재개를 탭하면 다시 시작해요.' : 'R로 집중 사냥 재개 · Esc로 종료') : {
    '체력 부족': '체력이 회복되면 집중 사냥을 다시 켤 수 있어요.',
    '가방 가득': '가방을 정리한 뒤 집중 사냥을 다시 켤 수 있어요.',
    '정예 접근': '정예와 멀어진 일반 사냥터에서 다시 시작하세요.',
  }[auto.pause] : '';
  ui['auto-help'].hidden = !pauseHelp;
  if (ui['auto-help'].textContent !== (pauseHelp ?? '')) ui['auto-help'].textContent = pauseHelp ?? '';
  ui['auto-status'].textContent = auto.state === 'hunting' ? '집중 사냥 중' : '집중 정지 · ' + auto.pause;
  ui['auto-status'].classList.toggle('paused', auto.state === 'paused');
  ui['auto-status'].hidden = auto.state === 'off';
  ui['auto-skills'].checked = auto.skills;
  ui['attack-label'].textContent = basicAction(player).name;
  skillBook.paint();
  ui['dodge-cooldown'].textContent = player.dodgeCooldown > 0 ? cooldownText(player.dodgeCooldown) : '';
  ui['skill-detail'].textContent = game.quests.training === 'report'
    ? '훈련관 단에게 실습을 보고해 기술을 배우세요.'
    : game.quests.training === 'learned' || game.training.active ? kit.skillDescription + ' ' + resource + ' ' + kit.manaCost
    : '마을 남쪽의 훈련관 단에게 기술을 배울 수 있습니다. 일지의 직업 기술을 추적하세요.';
  ui['interaction-hint'].hidden = !nearby && !nearbyDrop;
  const patrolLoot = isPatrolDrop(game, nearbyDrop);
  ui['quest-tracker'].classList.toggle('wood-in-reach', Boolean(patrolLoot));
  if (nearby || nearbyDrop) {
    const art = ui['interaction-art'];
    const key = (nearby || (patrolLoot ? 'firewood' : 'loot')) + '-' + forestOpen(game);
    if (art.dataset.target !== key) {
      art.dataset.target = key;
      // Cancel a pending painted hand before reusing this canvas for a place.
      paintedIcon(art, null);
      if (!nearby && patrolLoot) renderer.paintIcon(art, 'firewood');
      else if (!nearby) {
        renderer.paintIcon(art, 'hand');
        paintedIcon(art, 'hand');
      } else if (PLACES[nearby].kind === 'person') renderer.paintPortrait(art, nearby, forestOpen(game));
      else renderer.paintIcon(art, 'landmark', nearby);
    }
  }
  const supplyLoot = isProvisionDrop(game, nearbyDrop);
  const echoLoot = nearbyDrop?.echo && game.quests.restore === 'loot';
  ui['interaction-hint'].classList.toggle('patrol-loot', Boolean(patrolLoot || supplyLoot || echoLoot));
  ui['interaction-name'].textContent = nearby ? PLACES[nearby].name : echoLoot ? (game.quests.echoCount<7?'빛실 회수':'빛실 씨앗 조사') : patrolLoot ? '장작 줍기' : supplyLoot ? '보급 재료 조사' : '시체 조사';
  const markerLabels = { offer: '받을 수 있는 퀘스트', pending: '퀘스트 진행 중', ready: '완료 보고 가능' };
  const description = [ui['interaction-name'].textContent, ...questMarkers(game, nearby).map(mark => markerLabels[mark])];
  if (ui['interaction-hint'].getAttribute('aria-label') !== description.join(' · ')) {
    ui['interaction-hint'].setAttribute('aria-label', description.join(' · '));
  }
  ui['interact-label'].textContent = nearby === 'merchant' ? '상점' : nearby === 'smith' ? '대장간' : nearby ? '대화·조사' : echoLoot ? (game.quests.echoCount<7?'빛실 회수':'씨앗 조사') : nearbyDrop ? '시체 조사' : '상호작용';
  const damaged = mostDamagedWornSlot(player);
  ui['condition-hint'].hidden = !damaged || game.fallen;
  ui['map-repair-note'].hidden = !damaged || game.fallen;
  if (damaged) {
    const remaining = durability(player, damaged);
    const label = equipmentLabel(damaged) + (remaining ? ' 내구도 ' + remaining + '/' + MAX_DURABILITY : ' 파손');
    ui['condition-hint'].textContent = label + ' · 대장간 찾기';
  }
  paintObjectives();
  const cue = objectiveRows[0]?.selected && objectiveRows[0].cue;
  if (cue) {
    const text = patrolCombatCue(game, target, patrolLoot);
    if (cue.textContent !== text) cue.textContent = text;
  }
  menus.refresh(game);
  paintDeath();
  if (game.message.id !== savedMessage) {
    savedMessage = game.message.id;
    messageAt = game.time;
    ui.toast.textContent = game.message.text;
    ui.toast.classList.toggle('farewell', Boolean(game.message.farewell));
    if(game.message.crank)showWellClicks(ui.toast,game.message.crank);
    if(game.message.signal)drawPulses(ui.toast,hornPulses(game.message.signal));
  }
  ui.toast.hidden = (paused && game.message.text.startsWith('집중 사냥 일시 정지')) || !game.message.text || (!superseded && game.time - messageAt > 4.6);
}

function paintDeath() {
  const dialog = ui['death-dialog'];
  const waiting = game.fallen && !game.revival && (game.fallElapsed === null || game.fallElapsed >= REVIVAL.fallDuration);
  if (waiting && !dialog.open) {
    for (const open of document.querySelectorAll('dialog[open]')) open.close();
    resetInput();
    const loss = Object.entries(game.deathWear).filter(([, amount]) => amount > 0);
    const thread=keptThread(game.quests);
    ui['death-thread'].textContent=thread;
    ui['death-thread'].hidden=!thread;
    ui['death-penalty'].hidden = loss.length === 0;
    ui['death-repair'].hidden = !mostDamagedWornSlot(game.player);
    ui['death-penalty'].textContent = '내구도 ' + loss.map(([slot, amount]) => equipmentLabel(slot) + ' −' + amount).join(' · ');
    dialog.showModal();
  } else if (!waiting && dialog.open) {
    dialog.close();
  }
}

function save() {
  if (!started || superseded) return;
  const written = storage.write(game);
  if(!storage.flush || !written)ui['account-status'].textContent=ui['save-status'].textContent = written ? '이 브라우저에 저장됨' : '저장 공간을 확인하세요';
  savedRevision = game.revision;
  lastSave = game.time;
}

function userAction(action) {
  if (!started || superseded || game.revival || game.arrival!==undefined) return;
  const wasPracticing = game.quests.training === 'practice';
  action();
  if (wasPracticing && game.quests.training === 'report') reopenPlaceAt = 0;
  paintUI();
  if (game.revision !== savedRevision) save();
}

const placeReader=createReader(ui['place-text'],'talk',(speaker,source,end)=>{
  if(end && isHomecoming(source) && !game.quests.homecomingRead){
    game.quests.homecomingRead=true;
    game.revision++;
    save();
  }
  const place=ui['place-dialog'].dataset.place;
  game.talkSpeaker=!speaker?null:speaker==='나'?'player':speaker==='나루'?'child':place;
  if(PLACES[place]?.kind==='person' && ui['place-receipt'].dataset.item!=='true'){
    const face = speaker==='나' ? game.player.classId : speaker==='나루' ? 'child' : place;
    const relieved = speaker ? isPatrolReport(source) || isHomecoming(source) : null;
    renderer.paintPortrait(ui['place-icon'],face,undefined,relieved);
  }
},()=>game.heroName);

function openPlace(id, patrolReport = false, supplyReward = null, preferred = null) {
  if (!id || distance(game.player, PLACES[id]) > INTERACTION_RANGE) return;
  const dialog = ui['place-dialog'];
  if (!dialog.open && id === lastConfirmedPlace && performance.now() < reopenPlaceAt) return;
  if (id === 'merchant') {
    menus.toggle('shop', game);
    return;
  }
  if (id === 'smith') {
    menus.toggle('forge', game);
    return;
  }
  dialog.dataset.place=id;
  placeReader.reset();
  const recap = patrolReport || supplyReward;
  const nextSupply = currentProvision(game);
  const info = supplyReward ? {
    text: nextSupply ? nextSupply.story : '나루가 담비를 만난 곳은 동쪽 물레방아다. 꼬리가 또 걸릴 만한 곳이 있는지 살펴보자. 가방이 36칸으로 늘었다.',
    actions: [{ id: 'close-report', label: '계속하기', detail: nextSupply ? '다음 의뢰는 나중에 받기' : '갈대 물길의 물레방아 추적' }],
  } : patrolReport ? {
    text: patrolReceiptFor(game.quests),
    actions: [{ id: 'close-report', label: '계속하기', emphasis: 'primary' }],
  } : describePlace(game, id, preferred);
  if (nextSupply && patrolReport) {
    info.actions.push({ id: 'hear-provision', label: '기초 장비 보급 시작하기', detail: '첫 보급 · ' + ITEMS[nextSupply.item].name });
  }
  if (nextSupply && supplyReward && nextSupply.giver === id) {
    const actions=describePlace(game,id).actions;
    const offer=actions.find(option=>option.id==='provision-accept');
    const escort=actions.find(option=>option.id==='provision-escort');
    if(escort)info.actions.unshift(escort);
    if (offer) info.actions.unshift(escort
      ? {...offer,label:'수레 끈만 수락',detail:'가죽 8개 · 허리띠'}
      : {...offer,detail:nextSupply.goal+' · '+offer.detail});
  }
  if (patrolReport && game.quests.training !== 'learned') {
    info.actions.push({ id: 'track-trainer', label: '훈련관 단 추적', detail: '첫 기술 배우기' });
  }
  if (patrolReport && game.quests.well === 'available') {
    info.actions.push({ id: 'hear-well', label: '우물 고장 이야기 듣기', detail: '손잡이 수리' });
  }
  ui['place-title'].textContent = supplyReward ? '보급 보상' : patrolReport ? '들판 순찰 완료' : PLACES[id].name;
  if (supplyReward) renderer.paintIcon(ui['place-icon'], ITEMS[supplyReward].icon, supplyReward);
  else if (PLACES[id].kind === 'person') renderer.paintPortrait(ui['place-icon'], id);
  else renderer.paintIcon(ui['place-icon'], 'landmark', id);
  const receipt = ui['place-receipt'];
  receipt.hidden = !recap;
  receipt.dataset.item=String(Boolean(supplyReward));
  receipt.textContent = supplyReward ? ITEMS[supplyReward].name + ' 획득 · 경험치\u00a0+6' :
    patrolReport ? '순찰 보상 · 동전 +' + HUNT_REWARD.coins + ' · 경험치 +' + HUNT_REWARD.xp : '';
  if (supplyReward) {
    const slot = ownedEquipmentSlots(game.player).find(key => itemAt(game.player,key) === supplyReward);
    const wornSlot = ITEMS[supplyReward].gearSlot;
    if (slot && !isEquipped(game.player,slot)) {
      const exchange = isEquipped(game.player,wornSlot) ? ITEMS[itemAt(game.player,wornSlot)] : null;
      const compare = document.createElement('small');
      compare.textContent = (exchange ? exchange.name + ' 교체 · ' : '') + gearComparison(game.player,slot);
      const equip = document.createElement('button');
      equip.type = 'button';
      equip.className = 'text-button';
      equip.textContent = exchange ? '교체' : '장착';
      equip.setAttribute('aria-label', ITEMS[supplyReward].name + ' ' + equip.textContent);
      equip.setAttribute('aria-disabled','true');
      equip.addEventListener('click', event => userAction(() => {
        if (!dialog.open || !placeInput.ready(event.timeStamp) || !equip.isConnected || equip.disabled) return;
        if (toggleEquipment(game,slot,supplyReward)) {
          compare.textContent = '장착 완료 · ' + equipmentLabel(wornSlot);
          equip.setAttribute('aria-label',ITEMS[supplyReward].name + ' 착용 중');
          equip.textContent = '착용 중';
          equip.disabled = true;
          ui['place-actions'].querySelector('button')?.focus({preventScroll:true});
          placeInput.lock({afterPaint:true});
        }
      }));
      receipt.append(compare,equip);
    }
  }
  ui['place-alert'].hidden = true;
  const chapter = ui['place-chapter'];
  const topics=ui['place-topics'];
  const choices=info.actions.filter(a=>a.story && !a.id.startsWith('horn-'));
  if(info.visit)choices.push({id:'naru',tab:'나루와 이야기',topic:'주운 장작 · '+game.quests.huntLoot+' / '+HUNT_GOAL,story:info.visit});
  topics.hidden=Boolean(recap)||choices.length<2;
  topics.replaceChildren(...(topics.hidden?[]:choices.map(option=>{
    const tab=document.createElement('button');
    tab.type='button';
    tab.className='preview-talk';
    tab.dataset.preview=option.id;
    tab.textContent=option.tab ?? option.topic?.split(' · ').at(-1) ?? ({
      'accept-well':'우물','accept-hunt':'순찰','begin-training':'훈련','learn-skill':'실습 보고'
    })[option.id] ?? option.label;
    tab.setAttribute('aria-label',tab.textContent+' 이야기 읽기');
    tab.onclick=()=>{
      showStory(option);
      const actions=ui['place-actions'];
      const selected=[...actions.children].find(button=>button.dataset.placeAction===option.id);
      if(selected)actions.prepend(selected);
      ui['place-scroll'].scrollTop=0;
      placeInput.lock();
    };
    return tab;
  })));
  function showStory(option) {
    const aside=option?.id==='naru';
    ui['place-actions'].hidden=aside;
    ui['place-key-help'].hidden=aside || !info.actions.length;
    ui['place-cancel'].querySelector('span').textContent=aside||recap||!info.actions.length?'닫기':'취소';
    for(const tab of topics.children)tab.setAttribute('aria-pressed',String(tab.dataset.preview===option?.id));
    const heading = supplyReward ? nextSupply ? '다음 의뢰 · ' + PLACES[id].name + '의 ' + nextSupply.title : '새로운 단서 · 빛실 담비'
      : option?.topic ?? ({ 'accept-hunt': '첫 순찰 · 동쪽 짐수레 길', 'accept-well': '헛도는 손잡이 · 광장 우물',
        'finish-hunt': '들판 순찰 · 보고', 'begin-training': '직업 훈련 · 첫 기술', 'learn-skill': '직업 훈련 · 실습 완료' })[option?.id];
    chapter.hidden = !heading;
    chapter.textContent = heading ?? '';
    const text=option?.story ?? info.text ?? '';
    game.talkChild=id==='caretaker' && (patrolReport || text.includes('나루　'));
    if(!recap && id==='caretaker')ui['place-title'].textContent=game.talkChild?'우물지기 모아와 나루':PLACES[id].name;
    placeReader.show(text);
    for (const row of ui['place-actions'].children) {
      row.dataset.emphasis = row.dataset.placeAction === option?.id ? 'primary' : 'secondary';
    }
  }
  showStory(info.actions[0]);
  ui['place-actions'].replaceChildren(...info.actions.map(option => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.placeAction = option.id;
    button.addEventListener('focus', () => showStory(option));
    button.addEventListener('mousedown', event => event.preventDefault());
    const label = document.createElement('span');
    const needsRoom = option.gear && !canAddGear(game.player, option.gear);
    label.textContent = needsRoom ? '가방 정리하고 돌아오기' : option.label;
    button.append(label);
    if (!recap && info.actions.length>1 && option.story && !option.id.startsWith('horn-')) {
      const preview=document.createElement('span');
      preview.className='choice-story';
      preview.textContent = ({
        'accept-hunt':'나루가 수레를 끌다 넘어졌어요. 동문 밖에 장작이 다 쏟아졌대요.',
        'accept-well':'오늘 아침부터 줄을 손으로 당겨서 물을 길어요.',
        'begin-training':'이쪽으로 오세요. 골렘이랑 한번 해 봅시다.',
      })[option.id] ?? option.story.split('\n')[0];
      button.append(preview);
    }
    if (option.detail || needsRoom) {
      const detail = document.createElement('small');
      detail.id = 'place-detail-' + option.id;
      detail.textContent = needsRoom ? ('가방 한 칸 필요 · ' + (option.id === 'exp-boots' ? option.detail : ITEMS[option.gear].name + ' 보관')) : option.detail;
      button.append(detail);
      button.setAttribute('aria-label', label.textContent);
      button.setAttribute('aria-describedby', detail.id);
    }
    button.addEventListener('click', event => userAction(() => {
      if (!button.isConnected || !dialog.open || !placeInput.ready(event.timeStamp)) return;
      if (needsRoom) {
        dialog.close();
        reopenPlaceAt = 0;
        ui['bag-dialog'].addEventListener('close', () => {
          if (!menus.isOpen() && !game.fallen && !game.revival) openPlace(id, false, null, option.id);
        }, { once: true });
        menus.toggle('bag',game);
        return;
      }
      if (recap && option.id !== 'provision-accept' && option.id!=='provision-escort') {
        lastConfirmedPlace = id;
        reopenPlaceAt = performance.now() + QUEST_READ_MS;
        game.soundEvents.push('quest-next');
        if (option.id === 'hear-provision') {
          openPlace(id, false, null, 'provision-accept');
          return;
        }
        if (option.id === 'hear-well') {
          openPlace(id, false, null, 'accept-well');
          return;
        }
        if (option.id === 'track-trainer') {
          game.pinnedQuest = 'training';
          game.revision++;
        }
        dialog.close();
        return;
      }
      const reward = option.id === 'provision-complete' ? nextSupply?.item : null;
      const handIn=option.id==='lesson-report' && escortSupply(game) && game.quests.provisionStage==='report';
      if (!performInteraction(game, id, option.id)) {
        ui['place-alert'].textContent = game.message.text || '진행 조건을 확인해 주세요.';
        ui['place-alert'].hidden = false;
        return;
      }
      lastConfirmedPlace = id;
      reopenPlaceAt = performance.now() + QUEST_READ_MS;
      const accept = ['accept-hunt', 'accept-well', 'begin-training', 'provision-accept', 'provision-escort', 'horn-accept','apiary-accept','lesson-start'].includes(option.id);
      const complete = ['finish-hunt', 'repair-well', 'learn-skill', 'provision-complete', 'horn-finish','apiary-finish','lesson-report'].includes(option.id);
      if(game.message.crank===option.id){
        const chimes=['quest-complete'];
        const promotion=game.soundEvents.indexOf('level-up');
        if(complete && promotion>=0)chimes.push(...game.soundEvents.splice(promotion,1));
        engine.signal(wellPulses(option.id),complete?()=>engine.play(chimes):null);
      }else if (game.message.signal===option.id)engine.signal(hornPulses(option.id));
      else if (!option.id.startsWith('exp-')) game.soundEvents.push(accept ? 'quest-accept' : complete ? 'quest-complete' : 'quest-next');
      if (option.id === 'finish-hunt') openPlace(id, true);
      else if(handIn){
        openPlace(id,false,null,'provision-complete');
        receipt.textContent=game.message.text;
        receipt.hidden=false;
      }
      else if (reward) openPlace(id, false, reward);
      else dialog.close();
    }));
    return button;
  }));
  resetInput();
  game.talkPlace=id;
  if (!dialog.open) dialog.showModal();
  ui['place-scroll'].scrollTop = 0;
  if (!reducedMotion.matches) ui['place-scroll'].animate(
    [{ opacity: .65, transform: 'translateY(4px)' }, { opacity: 1, transform: 'translateY(0)' }],
    { duration: 155, easing: 'ease-out' });
  if (info.actions.length) placeInput.lock({afterPaint:Boolean(recap)});
  else placeInput.clear();
  (ui['place-actions'].querySelector('button') ?? ui['place-cancel']).focus({ preventScroll: true });
}

function currentInteraction() {
  const player = game.player;
  const place = nearbyPlace(game);
  let drop;
  let patrolDrop;
  let bestPatrol = LOOT_RANGE;
  let best = place ? Math.min(LOOT_RANGE, distance(player, PLACES[place])) : LOOT_RANGE;
  for (const item of game.drops) {
    const gap = distance(player, item);
    if ((item.echo || isPatrolDrop(game, item) || isProvisionDrop(game, item)) && gap <= bestPatrol) {
      patrolDrop = item;
      bestPatrol = gap;
    }
    if (gap <= best) {
      drop = item;
      best = gap;
    }
  }
  if (patrolDrop) return { drop: patrolDrop };
  return drop ? { drop } : { place };
}

function interact() {
  const { place, drop } = currentInteraction();
  if (place) openPlace(place);
  else if (drop) {
    if (!collectDrop(game, drop)) notify(game, dropSpaceMessage(game.player,drop));
  } else notify(game, '주민이나 조사할 물건에 가까이 가세요.');
}

function drinkTonic() {
  if (game.fallen) return;
  const slot = game.player.materials.indexOf('tonic');
  if (slot === -1) notify(game, '가방에 회복 물약이 없습니다.');
  else if (useItem(game, slot, 'tonic')) focusWorld();
}

function focusWorld() {
  canvas.focus({ preventScroll: true });
}

function buildClassChoices() {
  for (const role of ['탱커', '힐러', '딜러']) {
    const group = document.createElement('section');
    group.className = 'class-group';
    const title = document.createElement('h3');
    title.textContent = role;
    const row = document.createElement('div');
    row.className = 'class-row';
    for (const [id, kit] of Object.entries(CLASSES).filter(([, definition]) => definition.role === role)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'class-choice';
      button.setAttribute('aria-label', kit.name);
      const name = document.createElement('strong');
      name.textContent = kit.name;
      const detail = document.createElement('span');
      detail.textContent = kit.description;
      const preview = document.createElement('small');
      preview.className = 'class-preview';
      preview.id = 'class-preview-' + id;
      preview.textContent = (kit.range >= 100 ? '원거리' : '근접') + ' · ' + kit.skill;
      button.setAttribute('aria-describedby', preview.id);
      const portrait=document.createElement('canvas');
      portrait.setAttribute('aria-hidden','true');
      renderer.paintPortrait(portrait,id,false);
      button.append(portrait,name,detail,preview);
      button.addEventListener('click', () => {
        const fresh=createGame(id);
        startAdventure(fresh);
        fresh.arrival=0;
        if(levelOneProfile)enterCharacter(fresh,storage,saveKey,'');
        else characters.choose(fresh);
      });
      row.append(button);
    }
    group.append(title, row);
    ui['class-list'].append(group);
  }
}

const arrival=ui.arrival;
let nextLineAt=0,openingCue;
function paintArrival() {
  const [who,text]=openingLine(game);
  const relieved = game.arrival === 2 || game.arrival === QUESTION_PAGE;
  renderer.paintPortrait(ui['arrival-face'],who==='player'?game.player.classId:who,false,relieved);
  ui['arrival-speaker'].textContent=who==='child'?'나루':who==='caretaker'?'우물지기 모아':speakerLabel('나',game.heroName||CLASSES[game.player.classId].name);
  const scene=arrivalScene(game.arrival);
  if(game.arrival<=1 && !ui['arrival-cart'].hasAttribute('src'))ui['arrival-cart'].src='/src/art/lost-cart.png';
  arrival.dataset.scene=scene.key;
  ui['arrival-caption'].hidden=!scene.caption;
  ui['arrival-caption'].textContent=scene.caption;
  ui['arrival-memory'].hidden=scene.key!=='cart'||!ui['arrival-cart'].naturalWidth;
  arrival.dataset.speaker=who;
  ui['arrival-line'].closest('.arrival-panel').scrollTop=0;
  ui['arrival-line'].textContent=text;
  arrival.style.setProperty('--page', (game.arrival+1)/arrivalLines.length);
  ui['arrival-line'].classList.toggle('turn-page', game.arrival < arrivalLines.length-1);
  ui['arrival-page'].textContent=(game.arrival+1)+' / '+arrivalLines.length;
  ui['arrival-ask'].hidden=game.arrival!==QUESTION_PAGE;
  ui['arrival-ask'].disabled=Boolean(game.arrivalReply);
  ui['arrival-prev'].disabled=game.arrival===0;
  ui['arrival-next'].textContent=game.arrival===arrivalLines.length-1?'들판 순찰 시작':'다음 대화  ▸';
  nextLineAt=performance.now()+240;
}
// Loading the memory never gates the first line or a restored conversation.
ui['arrival-cart'].onload=()=>{
  if(arrival.open && arrival.dataset.scene==='cart')ui['arrival-memory'].hidden=false;
};
function openArrival() {
  openingCue=newOpeningCues(game.arrival);
  resetInput();
  game.player.facing={x:-1,y:0};
  ui['game-hud'].hidden=true;
  paintArrival();
  arrival.showModal();
  ui['arrival-next'].focus();
}
function readPrevious(){
  if(!arrival.open || superseded || !game.arrival || performance.now()<nextLineAt)return;
  if(game.arrivalReply)delete game.arrivalReply;
  else game.arrival--;
  paintArrival();
  save();
}
function readReply(){
  if(!arrival.open || superseded || performance.now()<nextLineAt || !askNaru(game))return;
  paintArrival();
  ui['arrival-next'].focus();
  save();
}
ui['arrival-ask'].addEventListener('click',readReply);
ui['arrival-prev'].addEventListener('click',readPrevious);
function readNext() {
  if(!arrival.open || superseded || performance.now()<nextLineAt)return;
  if(game.arrival<arrivalLines.length-1){
    delete game.arrivalReply;
    game.arrival++;
    paintArrival();
    const cue=openingCue(game.arrival);
    if(cue && !document.hidden)engine.play([cue]);
  }else{
    if(!performInteraction(game,'caretaker','accept-hunt'))return;
    delete game.arrival;
    arrival.close();
    resetInput();
    ui['game-hud'].hidden=false;
    paintUI();
    focusWorld();
  }
  save();
}
arrival.addEventListener('cancel',event=>event.preventDefault());
ui['arrival-next'].addEventListener('click',readNext);
// A tap on the dialogue may turn a page, never accept a quest.
ui['arrival-line'].addEventListener('click', () => {
  if (game.arrival < arrivalLines.length-1) readNext();
});
function handleKey(event) {
  if(ui['character-dialog'].open)return;
  if(arrival.open){
    if(event.code!=='Tab')event.preventDefault();
    if(!event.repeat){
      if(event.target===ui['arrival-sound'] && ['Enter','Space'].includes(event.code))toggleOpeningSound();
      else if(event.code==='ArrowLeft' || (event.target===ui['arrival-prev'] && ['Enter','Space'].includes(event.code)))readPrevious();
      else if(event.target===ui['arrival-ask'] && ['Enter','Space'].includes(event.code))readReply();
      else if(['KeyE','Enter','Space','ArrowRight'].includes(event.code))readNext();
    }
    return;
  }
  if(event.target===ui['memory-search'] || event.isComposing)return;
  if (!started || superseded || event.ctrlKey || event.altKey || event.metaKey) return;
  if (game.revival) return;
  if (game.fallen) {
    if (event.code === 'KeyE' && !event.repeat) {
      event.preventDefault();
      userAction(() => beginRevival(game, reducedMotion.matches));
    }
    return;
  }
  if (ui['place-dialog'].open) {
    if(['ArrowLeft','ArrowRight'].includes(event.code)){
      event.preventDefault();
      if(!event.repeat)placeReader.move(event.code==='ArrowLeft'?-1:1);
      return;
    }
    if (!['KeyE', 'Escape', 'ArrowUp', 'ArrowDown'].includes(event.code)) return;
    event.preventDefault();
    if (event.repeat) return;
    if (event.code === 'Escape') {
      ui['place-dialog'].close();
    } else {
      const actions = [...document.querySelectorAll('#place-actions:not([hidden]) button'), ...ui['place-receipt'].querySelectorAll('button:enabled')];
      const focused = document.activeElement;
      if (event.code === 'KeyE' && focused?.closest('#place-topics,.talk-controls')) {
        placeReader.move(1);
        return;
      }
      if (event.code === 'KeyE') {
        const action = actions.includes(focused) || focused === ui['place-cancel'] || focused === ui['close-dialog']
          ? focused : actions[0] ?? ui['place-cancel'];
        if (action.closest('#place-actions,#place-receipt') && !placeInput.ready(event.timeStamp)) return;
        action.click();
      } else if (actions.length) {
        const index = actions.indexOf(focused);
        const next = index < 0 ? 0 : (index + (event.code === 'ArrowDown' ? 1 : -1) + actions.length) % actions.length;
        actions[next].focus();
      }
    }
    return;
  }
  if (event.code === 'KeyK') {
    event.preventDefault();
    if (!event.repeat) userAction(()=>skillBook.toggle());
    return;
  }
  if (event.code === 'KeyJ' || event.code === 'KeyB' || event.code === 'KeyI' || event.code === 'KeyC' || event.code === 'KeyM' || event.code === 'KeyV') {
    event.preventDefault();
    if (!event.repeat) {
      const shortcut = { KeyJ: 'journal', KeyC: 'equipment', KeyM: 'map', KeyV: 'sound' };
      menus.toggle(shortcut[event.code] ?? 'bag', game);
    }
    return;
  }
  if (menus.isOpen()) {
    if (event.code === 'KeyE' && !event.repeat && menus.confirmLesson()) event.preventDefault();
    return;
  }
  if (/^Digit[0-9]$/.test(event.code)) {
    event.preventDefault();
    if (!event.repeat) userAction(()=>skillBook.activate((Number(event.code[5])+9)%10));
    return;
  }
  if (!movement.has(event.code) && !['KeyF', 'KeyE', 'KeyR', 'KeyH', 'ShiftLeft', 'ShiftRight', 'Escape'].includes(event.code)) return;
  event.preventDefault();
  if (movement.has(event.code)) {
    keys.add(event.code);
    return;
  }
  if (event.repeat) return;
  const actions = {
    KeyF() { requestBasicAttack(game); },
    KeyE: interact,
    KeyR() { toggleAuto(game); },
    KeyH: drinkTonic,
    Escape() { cancelAttack(game); },
    ShiftLeft() { startDodge(game, readMovement()); },
    ShiftRight() { startDodge(game, readMovement()); },
  };
  userAction(actions[event.code]);
}

function readMovement() {
  let { x, y } = stick.read();
  for (const key of keys) {
    const vector = movement.get(key);
    if (vector) {
      x += vector[0];
      y += vector[1];
    }
  }
  return { x, y, modal: Boolean(ui['place-dialog'].open || menus.isOpen() || ui['character-dialog'].open) };
}

ui['quick-tonic'].addEventListener('click', () => userAction(drinkTonic));
ui['attack-button'].addEventListener('click', () => userAction(() => requestBasicAttack(game)));
ui['death-dialog'].addEventListener('cancel', event => event.preventDefault());
ui['resurrect-button'].addEventListener('click', () => userAction(() => beginRevival(game, reducedMotion.matches)));
ui['dodge-button'].addEventListener('click', () => userAction(() => startDodge(game, readMovement())));
ui['interact-button'].addEventListener('click', () => userAction(interact));
ui['interaction-hint'].addEventListener('click', () => userAction(interact));
ui['condition-hint'].addEventListener('click', () => userAction(() => menus.toggle('map', game)));
ui['auto-button'].addEventListener('click', () => userAction(() => toggleAuto(game)));
ui['cancel-action'].addEventListener('click', () => userAction(() => cancelAttack(game)));
ui['equipment-toggle'].addEventListener('click', () => userAction(() => menus.toggle('equipment', game)));
ui['character-info-toggle'].addEventListener('click', () => userAction(() => menus.toggle('equipment', game, 'stats')));
ui['gear-menu-toggle'].addEventListener('click', () => userAction(() => menus.toggle('equipment', game, 'gear')));
ui['bag-equipment'].addEventListener('click', () => userAction(() => menus.toggle('equipment', game, 'gear', 'bag')));
ui['journal-toggle'].addEventListener('click', () => userAction(() => menus.toggle('journal', game)));
ui['bag-toggle'].addEventListener('click', () => userAction(() => menus.toggle('bag', game)));
const foldedMenuKey = 'prototyper-menu-folded';
function showShortcuts(expanded) {
  const button=ui['fold-menu'];
  ui['quick-menu'].hidden=!expanded;
  button.setAttribute('aria-expanded',String(expanded));
  button.setAttribute('aria-label',expanded?'바로가기 접기':'바로가기 펼치기');
  button.firstElementChild.textContent=expanded?'접기':'메뉴';
}
try {
  if (localStorage.getItem(foldedMenuKey) === '1') showShortcuts(false);
} catch { /* Keep the initial expanded menu. */ }
ui['fold-menu'].addEventListener('click', () => userAction(() => {
  const expanded = ui['quick-menu'].hidden;
  showShortcuts(expanded);
  try { localStorage.setItem(foldedMenuKey, expanded ? '0' : '1'); } catch { /* Session only. */ }
}));
ui['map-toggle'].addEventListener('click', () => userAction(() => menus.toggle('map', game)));
ui['sound-button'].addEventListener('click', () => userAction(() => menus.toggle('sound', game)));
ui['auto-skills'].addEventListener('change', () => userAction(() => {
  game.auto.skills = ui['auto-skills'].checked;
  game.revision++;
}));
ui['close-dialog'].addEventListener('click', () => ui['place-dialog'].close());
ui['place-cancel'].addEventListener('click', () => ui['place-dialog'].close());
ui['place-dialog'].addEventListener('close', () => {
  if (!ui['place-dialog'].open) placeInput.clear();
  if (!ui['place-dialog'].open && !menus.isOpen() && !game.fallen) focusWorld();
});
ui['character-dialog'].addEventListener('cancel', event => event.preventDefault());
function tapWorld(clientX, clientY) {
  userAction(() => {
    if (game.fallen || ui['place-dialog'].open || menus.isOpen() || ui['character-dialog'].open) return;
    focusWorld();
    const point = renderer.worldPoint(clientX, clientY);
    let drop;
    let nearest = 28;
    for (const candidate of game.drops) {
      // A visible loot badge is also a target, including its outer rim.
      const gear = ITEMS[candidate.gear]?.rarity && !ownsGear(game.player,candidate.gear);
      const badge = gear && Math.abs(point.x-candidate.x-24)<=14 && Math.abs(point.y-candidate.y+13)<=14;
      const quest = isPatrolDrop(game,candidate) || isProvisionDrop(game,candidate) || candidate.echo;
      const marked = quest && markerHit(point,dropMarker(candidate,game.player,gear));
      const gap = badge || marked ? 0 : distance(point, { x: candidate.x, y: candidate.y - 6 });
      if (gap >= nearest) continue;
      nearest = gap;
      drop = candidate;
    }
    if (drop) {
      if (!collectDrop(game, drop)) notify(game, distance(game.player, drop) > LOOT_RANGE ?
        '시체에 가까이 다가가서 다시 조사하세요.' : dropSpaceMessage(game.player,drop));
      return;
    }
    const place = renderer.placeAt(game, point, nearbyPlace(game));
    if (place) openPlace(place);
  });
}

simultaneousControls(ui['game-hud']);
gameGestures(()=>started && !superseded, ()=>{
  resetInput();
  save();
  notify(game,'다시 뒤로 가면 게임 화면을 떠납니다.');
});
window.addEventListener('keydown', handleKey);
window.addEventListener('keyup', event => keys.delete(event.code));
window.addEventListener('blur', resetInput);
function saveOnExit(){
  if(!started || superseded)return;
  save();
  storage.flush?.(true).catch(()=>{});
}
window.addEventListener('pagehide', saveOnExit);
window.addEventListener('storage', event => {
  if (event.key !== saveKey || !started || event.storageArea !== window.localStorage) return;
  superseded = true;
  keys.clear();
  notify(game, '다른 탭에서 플레이가 저장되었습니다. 이어 하려면 이 탭을 새로고침하세요.');
  ui['save-status'].textContent = '다른 탭에서 저장됨';
  paintUI();
});
document.addEventListener('visibilitychange', () => {
  lastFrame = null;
  resetInput();
  if (document.hidden) {engine.cancelSignal(); saveOnExit();}
});

function paintClock(clock, remaining, duration) {
  clock.hidden = remaining <= 0;
  if (remaining > 0) clock.style.setProperty('--remaining', (remaining / duration).toFixed(3));
}

function paintTiming() {
  const { player, swing } = game;
  const target = selectedMonster(game);
  const armed = Boolean(game.attackIntent || game.auto.state === 'hunting');
  const attackButton = ui['attack-button'];
  if (attackButton.getAttribute('aria-pressed') !== String(armed)) {
    attackButton.setAttribute('aria-pressed', String(armed));
  }
  const hunting = game.auto.state === 'hunting';
  const outside = armed && target && distance(player, target) > basicRange(player);
  const waiting = hunting && !target;
  const seconds = waiting || (hunting && outside) ? nearbyRespawn(game) : null;
  const caption = outside ? '거리 대기' : waiting ? '대상 대기' : armed ? '공격 중' : '기본 공격';
  const attackName = attackButton.querySelector('span');
  if (attackName.textContent !== caption) attackName.textContent = caption;
  const recovering = swing?.remaining > 0;
  ui['attack-progress'].value = (armed || recovering) && swing ? 1 - swing.remaining / swing.duration : 0;
  ui['attack-timing'].classList.toggle('swinging', Boolean(swing && armed));
  let label = '대상 없음';
  if (game.auto.state === 'paused') label = '집중 정지';
  else if (seconds !== null) label = '재등장 ' + seconds + '초';
  else if (outside) label = hunting ? '사거리 밖' : '조금 더 가까이';
  else if (recovering) label = (armed ? '' : '재사용 ') + cooldownText(swing.remaining) + '초' + (game.movementActive ? ' · 이동' : '');
  else if (game.movementActive) label = swing && armed ? '준비 완료 · 이동' :
    target ? '이동 중 · 공격 가능' : '이동 중';
  else if (target?.kind === 'training') label = '기술 실습';
  else if (target) label = '조준 중';
  if (ui['attack-time'].textContent !== label) ui['attack-time'].textContent = label;
  paintClock(ui['dodge-clock'], player.dodgeCooldown, DODGE.cooldown);
}

function paintRevival() {
  const overlay = ui['revive-overlay'];
  if (!game.revival) {
    if (!overlay.hidden) {
      overlay.hidden = true;
      ui['game-hud'].inert = false;
      focusWorld();
    }
    return;
  }
  if (overlay.hidden) {
    overlay.hidden = false;
    ui['game-hud'].inert = true;
    resetInput();
  }
  const { elapsed, arrival, darkStart, darkDuration, revealAt, revealDuration } = game.revival;
  const arrived = elapsed >= arrival;
  const rise = Math.max(0, Math.min(1, (elapsed - darkStart) / darkDuration));
  const reveal = Math.max(0, Math.min(1, (elapsed - revealAt) / revealDuration));
  overlay.style.setProperty('--veil', (rise * (1 - reveal)).toFixed(3));
  overlay.dataset.phase = arrived ? 'arrival' : 'departure';
  const caption = arrived ? '우물가 마을' : '마을로 돌아가는 중';
  if (ui['revive-caption'].textContent !== caption) ui['revive-caption'].textContent = caption;
}

function frame(timestamp) {
  const dt = frameSeconds(lastFrame, timestamp, !document.hidden && !superseded);
  lastFrame = timestamp;
  if(started && (game.arrival!==undefined || game.arrivalZoom>0)){
    const active=game.arrival!==undefined;
    const zoom=(game.arrivalZoom??0)+dt*(active?1.45:-2.4);
    game.arrivalZoom=reducedMotion.matches?Number(active):Math.max(0,Math.min(1,zoom));
  }
  const smith=ui['forge-dialog'].open && !ui['forge-lesson'].hidden;
  const talking=ui['place-dialog'].open || smith;
  if(smith){game.talkPlace='smith';game.talkSpeaker=null;}
  if(talking || game.talkZoom>0){
    const amount=(game.talkZoom??0)+dt*(talking?2.1:-3.4);
    game.talkZoom=reducedMotion.matches?Number(talking):Math.max(0,Math.min(1,amount));
  }
  if (game.hitStop && (dt === 0 || talking || game.arrival !== undefined)) game.hitStop = null;
  if (started && dt > 0 && game.arrival===undefined && !talking) {
    const origin = { x: game.player.x, y: game.player.y };
    const dashing=Boolean(game.dodge);
    const input = readMovement();
    const elapsed = combatFrame(game, dt, input, reducedMotion.matches);
    canvas.toggleAttribute('data-hit-stop', elapsed < dt);
    step(game, elapsed, input);
    advanceWalk(game,distance(origin,game.player),dashing);
    if (game.revision !== savedRevision || game.time - lastSave >= 1) save();
  } else canvas.removeAttribute('data-hit-stop');
  if (!document.hidden) {
    renderer.render(game, nearbyPlace(game), shakeStrength);
    paintRevival();
    paintTiming();
    paintLootLog(game,renderer.paintIcon);
    if (timestamp - lastUI > 83) {
      paintUI();
      lastUI = timestamp;
    }
  }
  const sounds = game.soundEvents.splice(0);
  if (!document.hidden && sounds.length) engine.play(sounds);
}

function enterCharacter(next,slot,key,title){
  game=next;
  storage=slot;
  saveKey=key;
  heroName=title;
  game.heroName=title && title!==CLASSES[game.player.classId].name?title:'';
  started=true;
  superseded=false;
  objectiveRows = [];
  savedMessage=-1;
  lastFrame=null;
  paintedClass='';
  if(slot.flush || key!==SAVE_KEY && !levelOneProfile){
    try{localStorage.setItem('wellside:chooser','1');}catch{}
  }
  ui['character-dialog'].close();
  paintUI();
  save();
  if(game.arrival!==undefined)openArrival();
  else focusWorld();
}
const characters=roster(ui,enterCharacter,renderer.paintPortrait);
ui['switch-hero'].onclick=()=>{
  engine.cancelSignal();
  menus.clearCharacter();
  save();
  started=false;
  resetInput();
  ui['sound-dialog'].close();
  characters.open(async()=>{
    try{if(!superseded)await storage.flush?.();}
    finally{storage.stop?.();game=createGame('knight');heroName='';paintUI();}
  });
};
ui['export-hero'].onclick=()=>{
  const a=document.createElement('a');
  a.download='Naru-'+(heroName||game.player.classId)+'.json';
  a.href=URL.createObjectURL(new Blob([JSON.stringify({...snapshot(game),heroName})],{type:'application/json'}));
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),5000);
};
ui['switch-hero'].hidden=ui['hero-controls'].hidden=ui['hero-name'].hidden=levelOneProfile;
buildClassChoices();
paintUI();
if(started && game.arrival!==undefined)openArrival();
else if(started)focusWorld();
else if(levelOneProfile)ui['character-dialog'].showModal();
else characters.open();
engine.run(frame,tapWorld);
