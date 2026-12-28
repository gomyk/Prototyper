import { APIARY_STAGES } from './apiary.js';
import {arrivalLines,QUESTION_PAGE} from './arrival.js';
import { initialSlots, known, skillRank, restoreTechniques, catalogue } from './techniques.js';
import { restoreLesson } from './lessons.js';
import { growthOf, combatStats } from './stats.js';
import { HORN_STAGES } from './horns.js';
import { CLASSES, CREATURES, PLACES, SPAWN, blocks, distance } from './world.js';
import { creatureHealth, BASIC_SKILLS, DODGE, HUNT_GOAL, LOOT_LIFETIME, MONSTER_RULES, STACK_LIMIT, TRAINING_RANGE } from './rules.js';

import { provisionQuests } from './provisions.js';
import { canTrackQuest } from './quests.js';
import { FOREST_STEPS, RESTORATION_STEPS, revealRestoration } from './expansion.js';
import { GEAR_SLOTS, DEATH_WEAR, ITEMS, MAX_DURABILITY, WEAPONS, WEAPON_UPGRADE_POWER, bagCapacity, bagItem, durability, equipmentSlots, gearBonus, isEquipped, itemAt, upgradeLevel } from './items.js';

export const SAVE_KEY = 'prototyper-rpg-save-v1';
const WELL_STEPS = ['available', 'inspect', 'workshop', 'repair', 'restored'];
const HUNT_STEPS = ['available', 'hunt', 'done'];
const TRAINING_STEPS = ['available', 'practice', 'report', 'learned'];
const FORGE_STEPS = ['available', 'repair', 'upgrade', 'report', 'done'];

function creatureStats(monster, savedLevel) {
  const [lowest, highest] = monster.levels ?? MONSTER_RULES[monster.kind]?.levels ?? [1, 1];
  const level = savedLevel === undefined
    ? lowest + Math.floor(Math.random() * (highest - lowest + 1))
    : Math.trunc(number(savedLevel, lowest, lowest, highest));
  return {level,hp:creatureHealth(monster.kind,level,monster.baseHp,lowest)};
}

export function respawnCreatureStats(monster) {
  const stats = creatureStats(monster);
  return { ...stats, health: stats.hp };
}

export function createCreature(definition) {
  const base = { ...definition, baseHp: definition.hp };
  // Only the two wolves on the road edge start at the entry level.
  // Restore and respawn still use the full pack range.
  const roadEdge=base.id==='wolf-west'||base.id==='wolf-south';
  const stats=creatureStats(base,roadEdge?1:undefined);
  return {
    ...base,
    ...stats, health:stats.hp,
    home: { x: definition.x, y: definition.y },
    respawn: 0,
    threat: {},
    target: null,
    forced: 0,
    cooldown: 0,
    slow: 0,
    windup: 0,
    facing: { x: -1, y: 0 },
    moving: false,
    roamWait: 0.35 + (definition.x % 11) * 0.06,
    roamStep: definition.x % 7,
    roamTarget: null,
    returning: false,
    blockedFor: 0,
  };
}

export function createGame(classId) {
  const definition = CLASSES[classId];
  if (!Object.hasOwn(CLASSES, classId)) throw new Error('Unknown class');
  return {
    player: {
      ...SPAWN,
      classId,
      weapon: definition.weapon,
      weaponEquipped: true,
      health: definition.hp,
      mana: definition.mana,
      level: 1,
      xp: 0,
      coins: 0,
      scraps: 0,
      materials: [],
      kills: 0,
      manualKills: 0,
      autoKills: 0,
      gear: {},
      gearItems: {},
      reserveGear: {},
      durability: {},
      upgrades: {},
      repairVoucher: false,
      skillCooldown: 0,
      secondCooldown: 0,
      slots:initialSlots(), skillPage:0, learned:[], techCooldowns:{}, techLock:0,
      dodgeCooldown: 0,
      lastHit: 0,
      facing: { x: 1, y: 0 },
    },
    quests: { lesson:null, pausedLessons:{}, well: 'available', hunt: 'available', huntKills: 0, huntLoot: 0, training: 'available', forge: 'available', provisionIndex: 0, provisionStage: 'offer',
      apiary:'offer', horn:'quiet', hornPeace:0, provisionStep: 0, provisionLoot: 0, echoCount: 0, seals: 0, traceStep: 0, towerRead: false,
      restore: 'locked', forest: 'enter', forestKills: 0, mantleClaimed: false, secondSkill: false },
    monsters: CREATURES.map(createCreature),
    drops: [],
    effects: [],
    effectSerial: 0,
    healing: [],
    guarding: null,
    bleeding: [],
    soundEvents: [],
    dodge: null,
    fallen: false,
    fallElapsed: null,
    revival: null,
    deathWear: {},
    auto: { state: 'off', skills: false, pause: '' },
    training: { health: 34, active: false },
    swing: null,
    attackIntent: null,
    movementActive: false,
    selectedId: null,
    pinnedQuest: null, autoSupplyPin:false,
    time: 0,
    levelUp: null,
    xpGain: null,
    storyBeat: null,
    message: { id: 0, text: '' },
    revision: 0,
  };
}

export function activatePractice(game) {
  game.training.active = true;
  const golem = game.monsters.find(monster => monster.kind === 'training');
  golem.threat = { trainer: 8 };
  golem.target = 'trainer';
  golem.facing = { x: -1, y: 0 };
  game.selectedId = golem.id;
}

export function maxHealth(player) {
  return CLASSES[player.classId].hp + (player.level - 1) * growthOf(player).health + gearBonus(player, 'health');
}

export function maxMana(player) {
  return CLASSES[player.classId].mana + (player.level - 1) * growthOf(player).mana + gearBonus(player, 'mana');
}

export function attackPower(player) {
  const equipped = isEquipped(player, 'weapon');
  const base = (equipped ? CLASSES[player.classId].damage + upgradeLevel(player, 'weapon') * WEAPON_UPGRADE_POWER : 6) +
    Math.floor((player.level - 1) * growthOf(player).power);
  const weaponPower = !equipped || durability(player, 'weapon') > 0 ? base : Math.ceil(base / 2);
  return weaponPower + gearBonus(player, 'power');
}

const unarmed = { name: '맨손 공격', type: '맨손', interval: 1.45, icon: 'hand', effect: 'impact', sound: 'hurt' };

export function equippedWeapon(player) {
  return isEquipped(player, 'weapon') ? WEAPONS[player.weapon] ?? WEAPONS[CLASSES[player.classId].weapon] : unarmed;
}

export function basicRange(player) {
  return isEquipped(player, 'weapon') ? CLASSES[player.classId].range : 52;
}

export function basicAction(player) {
  return isEquipped(player, 'weapon') ? BASIC_SKILLS[player.classId] : unarmed;
}

export function attackInterval(player) {
  const speed = 1 + (player.level - 1) * growthOf(player).haste + gearBonus(player, 'haste');
  return Math.max(0.25, equippedWeapon(player).interval / speed);
}

export function damageTakenScale(player) {
  return 1 - combatStats(player).reduction;
}

export function recoveryRates(player) {
  const kit = CLASSES[player.classId];
  const growth=growthOf(player);
  return { health:kit.recovery*.4 + (player.level-1)*growth.recovery,
    mana:kit.spirit*.5 + (player.level-1)*growth.spirit };
}

export function xpToLevel(level) {
  const steps = level - 1;
  return 58 + steps * 22 + steps * (steps - 1) * 2;
}

export function gainXp(game, amount) {
  const player = game.player;
  const previousLevel = player.level;
  player.xp += amount;
  game.xpGain = { amount, until: game.time + 2 };
  while (player.xp >= xpToLevel(player.level)) {
    player.xp -= xpToLevel(player.level);
    player.level++;
    player.health = Math.min(maxHealth(player), player.health + 16);
    player.mana = Math.min(maxMana(player), player.mana + 10);
  }
  if (player.level > previousLevel) {
    const before = { ...player, level: previousLevel };
    const gains = {
      health: maxHealth(player) - maxHealth(before),
      mana: maxMana(player) - maxMana(before),
      power: attackPower(player) - attackPower(before),
    };
    const skills=catalogue(player.classId);
    const promoted=skills.filter(s=>known(game,s.id) && skillRank(before,s.id)<skillRank(player,s.id))
      .map(s=>s.name+' '+skillRank(player,s.id)+'등급');
    const lessons=skills.filter(s=>s.task && s.level>previousLevel && s.level<=player.level).map(s=>s.name);
    game.levelUp = {level:player.level, gains, promoted, lessons, until:game.time+4.5};
    game.soundEvents.push('level-up');
  }
}

export function notify(game, text) {
  game.message = { id: game.message.id + 1, text };
}

export function snapshot(game) {
  const { pose, impact, ...player } = game.player;
  return {
    version: 3, campaign: 2, encounterVersion: 2, arrival:game.arrival, arrivalReply:game.arrivalReply,
    player: { ...player, slots:[...player.slots], learned:[...player.learned], techCooldowns:{...player.techCooldowns}, gear: { ...player.gear }, gearItems: { ...player.gearItems }, reserveGear: { ...player.reserveGear }, durability: { ...player.durability }, upgrades: { ...player.upgrades }, materials: [...player.materials] },
    quests: { ...game.quests, pausedLessons:{...game.quests.pausedLessons}, lesson:game.quests.lesson ? {...game.quests.lesson} : null },
    monsters: game.monsters.filter(monster => monster.kind !== 'training').map(monster => ({
      id: monster.id, x: monster.x, y: monster.y, level: monster.level, health: monster.health, respawn: monster.respawn,
      returning: monster.returning, engaged: monster.target === 'player' && !monster.returning,
    })),
    drops: game.drops.map(drop => ({ ...drop })),
    useAutoSkills: game.auto.skills,
    pinnedQuest: game.pinnedQuest,
    autoSupplyPin:game.pinnedQuest==='provision' && game.autoSupplyPin===true,
    trainingActive: game.training.active && game.quests.training === 'practice',
    fallen: game.fallen,
    deathWear: { ...game.deathWear },
  };
}

function number(value, fallback, min = 0, max = 1000000) {
  return Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;
}

function usablePosition(source, fallback, forestOpen = true) {
  if (!Number.isFinite(source?.x) || !Number.isFinite(source?.y) || blocks(source, undefined, forestOpen)) return fallback;
  return { x: source.x, y: source.y };
}

// Before the rebuild these lanes were open. Keep a returning character
// and any unclaimed loot close to their former location on each side.
function savedLane(source, fallback, open) {
  const {x,y}=source;
  if (!Number.isFinite(x)||!Number.isFinite(y)) return fallback;
  if (!blocks(source,undefined,open)) return {x,y};
  let landing;
  if (x>=31 && x<694 && y>=38 && y<202) landing={x:292,y};
  else if (x>=31 && x<563 && y>=-104 && y<38 && open)
    landing={x:292,y};
  else if (x>=744 && x<2120 && y>=12 && y<=163) landing={x,y:177};
  else if (x>=744 && x<2120 && y>=701 && y<=862)
    landing={x,y:x>=1218&&x<1548 ? 691 : 734};
  else if (x>=2046 && x<2120 && y>=549 && y<=635) landing={x:2034,y};
  return usablePosition(landing,fallback,open);
}

export function fromSnapshot(data) {
  if (![1, 2, 3].includes(data?.version) || !Object.hasOwn(CLASSES, data.player?.classId)) return null;
  const game = createGame(data.player.classId);
  const savedPlayer = data.player;
  const player = game.player;
  player.weaponEquipped = savedPlayer.weaponEquipped !== false;
  const canRestoreForestPosition = data.quests?.restore === 'restored' && savedPlayer.level >= 5;
  Object.assign(player,savedLane(savedPlayer,SPAWN,canRestoreForestPosition));
  for (const key of ['level', 'xp', 'coins', 'scraps', 'kills', 'manualKills', 'autoKills']) {
    player[key] = Math.trunc(number(savedPlayer[key], player[key], key === 'level' ? 1 : 0));
  }
  const materials = Array.isArray(savedPlayer.materials) ? savedPlayer.materials : [];
  player.satchel=data.quests?.provisionIndex>=8;
  const savedCount = Math.min(Math.max(player.scraps, materials.length), bagCapacity(player) * STACK_LIMIT);
  player.materials = Array.from({ length: savedCount }, (_, index) => bagItem(materials[index]));
  player.scraps = player.materials.length;
  if (data.version === 1 && savedPlayer.charm === true) {
    player.gear.accessory = savedPlayer.charmEquipped === true ? 'equipped' : 'stored';
  } else {
    for (const slot of Object.keys(GEAR_SLOTS)) {
      const status = savedPlayer.gear?.[slot];
      if (status === 'stored' || status === 'equipped') {
        player.gear[slot] = status;
        const key = savedPlayer.gearItems?.[slot];
        if (ITEMS[key]?.gearSlot === slot) player.gearItems[slot] = key;
      }
    }
  }
  for (const [key, record] of Object.entries(savedPlayer.reserveGear ?? {})) {
    const slot = ITEMS[key]?.gearSlot;
    if (!slot || itemAt(player, slot) === key || !record || typeof record !== 'object') continue;
    player.reserveGear[key] = {
      condition: Math.trunc(number(record.condition, MAX_DURABILITY, 0, MAX_DURABILITY)),
      rank: Math.trunc(number(record.rank, 0, 0, 3)),
    };
  }
  game.fallen = data.fallen === true && savedPlayer.health === 0;
  for (const slot of equipmentSlots(player)) {
    if (Number.isFinite(savedPlayer.durability?.[slot])) player.durability[slot] = Math.trunc(number(savedPlayer.durability[slot], MAX_DURABILITY, 0, MAX_DURABILITY));
    if (Number.isFinite(savedPlayer.upgrades?.[slot])) player.upgrades[slot] = Math.trunc(number(savedPlayer.upgrades[slot], 0, 0, 3));
    if (game.fallen && Number.isFinite(data.deathWear?.[slot])) game.deathWear[slot] = Math.trunc(number(data.deathWear[slot], 0, 0, DEATH_WEAR));
  }
  player.health = game.fallen ? 0 : number(savedPlayer.health, maxHealth(player), 1, maxHealth(player));
  player.mana = number(savedPlayer.mana, maxMana(player), 0, maxMana(player));
  player.skillCooldown = number(savedPlayer.skillCooldown, 0, 0, 10);
  player.secondCooldown = number(savedPlayer.secondCooldown, 0, 0, 30);
  player.dodgeCooldown = number(savedPlayer.dodgeCooldown, 0, 0, DODGE.cooldown);

  player.repairVoucher = savedPlayer.repairVoucher === true;
  const savedQuests = data.quests;
  if (WELL_STEPS.includes(savedQuests?.well)) game.quests.well = savedQuests.well;
  if (HUNT_STEPS.includes(savedQuests?.hunt)) game.quests.hunt = savedQuests.hunt;
  if (FORGE_STEPS.includes(savedQuests?.forge)) game.quests.forge = savedQuests.forge;
  if (TRAINING_STEPS.includes(savedQuests?.training)) game.quests.training = savedQuests.training;
  game.quests.provisionIndex = Math.trunc(number(savedQuests?.provisionIndex, 0, 0, provisionQuests.length));
  if (['active', 'report'].includes(savedQuests?.provisionStage)) game.quests.provisionStage = savedQuests.provisionStage;
  if (RESTORATION_STEPS.includes(savedQuests?.restore)) game.quests.restore = savedQuests.restore;
  if (FOREST_STEPS.includes(savedQuests?.forest)) game.quests.forest = savedQuests.forest;
  game.quests.forestKills = Math.trunc(number(savedQuests?.forestKills, 0, 0, 16));
  for(const [key,max] of Object.entries({provisionStep:2,provisionLoot:8,echoCount:7,seals:7,traceStep:2}))
    game.quests[key]=Math.trunc(number(savedQuests?.[key],0,0,max));
  if(game.quests.forest==='done' && savedQuests?.homecomingRead===true)game.quests.homecomingRead=true;
  game.quests.towerRead=savedQuests?.towerRead===true;
  game.quests.apiary=APIARY_STAGES.includes(savedQuests?.apiary)?savedQuests.apiary:'offer';
  game.quests.hornPeace=number(savedQuests?.hornPeace,0,0,60);
  if(HORN_STAGES.includes(savedQuests?.horn))game.quests.horn=savedQuests.horn;
  if(data.campaign!==2){
    if(game.quests.restore==='loot'||game.quests.restore==='hunt')game.quests.echoCount=7;
    if(game.quests.forest==='boss')game.quests.seals=7;
    if(game.quests.forest==='inspect')game.quests.towerRead=true;
  }
  game.quests.mantleClaimed = savedQuests?.mantleClaimed === true;
  game.quests.secondSkill = savedQuests?.secondSkill === true;
  restoreTechniques(game,savedPlayer);
  restoreLesson(game,savedQuests?.lesson,savedQuests?.pausedLessons);
  revealRestoration(game);
  if (data.trainingActive === true && game.quests.training === 'practice' && !game.fallen &&
      distance(player, PLACES.trainer) < TRAINING_RANGE) activatePractice(game);
  game.quests.huntKills = Math.trunc(number(savedQuests?.huntKills, 0, 0, HUNT_GOAL));
  const migratedLoot = Math.min(game.quests.huntKills, player.scraps);
  game.quests.huntLoot = game.quests.hunt === 'done' ? HUNT_GOAL :
    Math.trunc(number(savedQuests?.huntLoot, migratedLoot, 0, HUNT_GOAL));

  if(data.campaign!==2 && game.quests.huntKills>=2 && game.quests.huntLoot>=2)
    game.quests.huntKills=game.quests.huntLoot=HUNT_GOAL;
  if (Array.isArray(data.monsters)) {
    for (const monster of game.monsters) {
      if (monster.kind === 'training') continue;
      const saved = data.monsters.find(entry => entry?.id === monster.id);
      if (!saved) continue;
      const baseLevel = (monster.levels ?? MONSTER_RULES[monster.kind].levels)[0];
      Object.assign(monster, data.campaign!==2 && !saved.engaged ? monster.home : usablePosition(saved, monster.home), creatureStats(monster, saved.level ?? baseLevel));
      const oldHp = monster.baseHp + (monster.level-baseLevel)*2;
      const scale = data.encounterVersion===2 || oldHp<=0 ? 1 : monster.hp/oldHp;
      monster.health = Math.ceil(number(saved.health, monster.hp/scale, 0, monster.hp/scale)*scale);
      const rule = MONSTER_RULES[monster.kind];
      // Migrate idle actors from older, scattered homes without ending a fight.
      if (monster.habitat && !saved.engaged && !saved.returning && distance(monster,monster.home)>rule.wander+1)
        Object.assign(monster,monster.home);
      monster.respawn = monster.health > 0 ? 0 : number(saved.respawn, rule.respawn, 0, rule.respawn);
      monster.returning = monster.health > 0 && saved.returning === true;
      if (!game.fallen && monster.health > 0 && !monster.returning && saved.engaged === true &&
          distance(player, monster.home) <= rule.leash && distance(monster, monster.home) <= rule.leash) {
        monster.target = 'player';
        monster.threat.player = 1;
      }
    }
  }
  if (Array.isArray(data.drops)) {
    game.drops = data.drops.filter(drop => typeof drop?.id === 'string')
      .map(drop=>{ const spot=savedLane(drop,null,canRestoreForestPosition); return spot && {...drop,...spot}; })
      .filter(Boolean)
      .slice(0, 64).map(drop => ({
        id: drop.id, x: drop.x, y: drop.y, coins: number(drop.coins, 0, 0, 10),
        kind: Object.hasOwn(MONSTER_RULES, drop.kind) ? drop.kind : (drop.id.startsWith('boar') ? 'boar' : drop.id.startsWith('elite') ? 'elite' : 'wolf'),
        facing: drop.facing < 0 ? -1 : 1,
        questHunt: drop.questHunt === true || (drop.questHunt === undefined && game.quests.hunt === 'hunt' &&
          game.quests.huntKills > 0 && !drop.id.startsWith('elite')),
        provision: Number.isInteger(drop.provision) && drop.provision >= 0 && drop.provision < provisionQuests.length ? drop.provision : undefined,
        charm: drop.charm === true, echo: drop.echo === true && drop.kind === 'echo',
        gear: ITEMS[drop.gear]?.gearSlot && (['spring-bracers', 'horn-clasp', 'moss-grips', 'keeper-shell'].includes(drop.gear)||[0,1,30].includes(ITEMS[drop.gear].setRow)) ? drop.gear : undefined,
        lifetime: number(drop.lifetime, 0, 0, LOOT_LIFETIME),
      }));
  }
  if (game.quests.restore === 'loot' && !game.drops.some(drop => drop.echo)) {
    const echo = game.monsters.find(monster => monster.kind === 'echo' && monster.thread===game.quests.echoCount);
    game.drops.push({ ...echo.home, id: 'echo-recovered', kind: 'echo', echo: true, coins: 0, facing: -1, lifetime: LOOT_LIFETIME });
  }
  game.auto.skills = data.useAutoSkills === true;
  if (canTrackQuest(game, data.pinnedQuest)) game.pinnedQuest = data.pinnedQuest;
  game.autoSupplyPin=game.pinnedQuest==='provision' && data.autoSupplyPin===true;
  if(Number.isInteger(data.arrival) && data.arrival>=0 && data.arrival<arrivalLines.length &&
     game.quests.hunt==='available' && !game.fallen && distance(player,PLACES.caretaker)<70) {
    game.arrival=data.arrival;
    if(game.arrival===QUESTION_PAGE && data.arrivalReply===true)game.arrivalReply=true;
  }
  if(game.arrivalReply || (savedQuests?.askedNaru===true &&
    (game.arrival!==undefined || game.quests.hunt!=='available')))game.quests.askedNaru=true;
  return game;
}

export function browserStorage(key = SAVE_KEY) {
  return {
    read() {
      try {
        const stored = window.localStorage.getItem(key);
        return stored ? fromSnapshot(JSON.parse(stored)) : null;
      } catch {
        return null;
      }
    },
    write(game) {
      try {
        window.localStorage.setItem(key, JSON.stringify(snapshot(game)));
        return true;
      } catch {
        return false;
      }
    },
  };
}
