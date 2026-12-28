import test from 'node:test';
import assert from 'node:assert/strict';
import { basicAttack, canCollectDrop, collectDrop, isTargetable, performFieldSkill, rollGearDrop, updateCombat } from '../../src/combat.js';
import { collectEchoSeed, forestOpen, plantEchoSeed, revealRestoration, stepExpansion } from '../../src/expansion.js';
import { FIELD_SKILLS } from '../../src/field-skills.js';
import { step, toggleAuto } from '../../src/game.js';
import { bagSlotsUsed, gearBonus, grantGear, ITEMS, itemAt, itemRarity, RARITIES, reserveSlot } from '../../src/items.js';
import { toggleEquipment } from '../../src/inventory.js';
import { objectives, performInteraction, questMapMarkers, questNavigation, trackedQuest } from '../../src/quests.js';
import { createGame, fromSnapshot, snapshot } from '../../src/state.js';
import { blocks, distance, EAST_MEADOW, FOREST_PASS, PLACES, regionAt, WORLD } from '../../src/world.js';

function hero(classId = 'knight') {
  return createGame(classId);
}

function enterForest(game, level = 5) {
  Object.assign(game.quests, { hunt: 'done', well: 'restored', provisionIndex: 8, restore: 'restored' });
  Object.assign(game.player, { level, ...FOREST_PASS });
}

function byId(game, id) {
  return game.monsters.find(monster => monster.id === id);
}

function placeAt(game, place) {
  Object.assign(game.player, { x: place.x, y: place.y });
}

function defeatOne(game, id) {
  const monster = byId(game, id);
  placeAt(game, { x: monster.x - 33, y: monster.y });
  monster.health = 1;
  game.accuracyRandom=()=>0;
  assert.equal(basicAttack(game, monster), true);
  return game.drops.at(-1);
}

test('95 확장 동쪽 경계는 기존 들판과 연결되고 다닐 수 있는 폭을 가진다', () => {
  assert.ok(WORLD.width >= 2240);
  assert.equal(EAST_MEADOW.x, 1536);
  for (let x = 1410; x <= 1600; x += 10) assert.equal(blocks({ x, y: 271 }), false);
  assert.equal(blocks({ x: 1510, y: 455 }), true);
  assert.equal(regionAt({ x: 1800, y: 384 }), '동쪽 샘터');
});

test('96 동쪽 샘터는 초보 몬스터와 발견 지점을 안전한 바닥에 배치한다', () => {
  const game = hero();
  const newField = game.monsters.filter(monster => monster.home.x >= EAST_MEADOW.x && monster.home.x < EAST_MEADOW.x+EAST_MEADOW.width && monster.home.y < 900 && monster.home.y>0);
  assert.equal(newField.length, 5);
  for (const monster of newField) {
    assert.equal(blocks(monster.home), false);
    if (monster.kind !== 'echo') assert.ok(monster.level >= 1 && monster.level <= 3);
  }
});

test('97 여덟 번째 보급 보고가 정확히 한 번 색 흔적을 시작한다', () => {
  const game = hero();
  Object.assign(game.quests, { hunt: 'done', provisionIndex: 7, provisionStage: 'active' });
  assert.equal(revealRestoration(game), false);
  placeAt(game, PLACES.caretaker);
  assert.equal(performInteraction(game, 'caretaker', 'provision-complete'), true);
  assert.equal(game.quests.restore, 'trace');
  assert.equal(trackedQuest(game), 'restore');
  assert.equal(revealRestoration(game), false);
  assert.equal(game.player.xp, 6);
});

test('98 구 저장의 보급 완료 상태는 아이템과 레벨을 유지하며 샘터부터 추적한다', () => {
  const game = hero('hunter');
  Object.assign(game.player, { level: 4, coins: 76, materials: ['wolf'], scraps: 1 });
  Object.assign(game.quests, { hunt: 'done', provisionIndex: 8 });
  const data = snapshot(game);
  delete data.quests.restore;
  data.pinnedQuest = 'provision';
  const loaded = fromSnapshot(data);
  assert.equal(loaded.quests.restore, 'trace');
  assert.equal(trackedQuest(loaded), 'restore');
  assert.equal(byId(loaded, 'echo').level, 4);
  assert.deepEqual([loaded.player.level, loaded.player.coins, loaded.player.materials], [4, 76, ['wolf']]);
});

test('99 히든 담비는 세 물길을 조사하고 잔상을 거둔 뒤에만 조준할 수 있다', () => {
  const game = hero();
  const echo = byId(game, 'echo');
  game.quests.restore = 'trace';
  placeAt(game, { x: echo.x - 213, y: echo.y });
  stepExpansion(game);
  assert.equal(isTargetable(game, echo), false);
  for(const key of ['mill','skiff','spring']){
    placeAt(game,PLACES[key]);
    assert.ok(performInteraction(game,key,'exp-trace'));
    assert.equal(isTargetable(game,echo),false);
  }
  for(let i=0;i<7;i++){
    const body=defeatOne(game,'thread-'+i);
    assert.ok(collectDrop(game,body));
    assert.equal(game.quests.echoCount,i+1);
  }
  assert.equal(game.quests.restore, 'hunt');
  assert.equal(isTargetable(game, echo), true);
});

test('100 담비의 씨앗은 가득 찬 가방에서도 시체 조사로 한 번 얻는다', () => {
  const game = hero();
  game.quests.restore = 'hunt';
  game.quests.echoCount=7;
  game.player.materials = Array(17 * 99).fill('wolf');
  const corpse = defeatOne(game, 'echo');
  assert.equal(game.quests.restore, 'loot');
  assert.equal(bagSlotsUsed(game.player), 18);
  assert.equal(collectDrop(game, corpse), true);
  assert.equal(game.quests.restore, 'seed');
  assert.equal(collectDrop(game, corpse), false);
  assert.equal(collectEchoSeed(game), false);
  assert.equal(game.player.materials.length, 17 * 99);
});

test('101 씨앗을 우물에 한 번 심어 최소 레벨 5와 숲길을 얻는다', () => {
  const game = hero();
  game.quests.restore = 'seed';
  assert.equal(plantEchoSeed(game), false);
  placeAt(game, { x: 300, y: 561 });
  assert.equal(plantEchoSeed(game), true);
  assert.deepEqual([game.quests.restore, game.quests.well, game.player.level, game.pinnedQuest], ['restored', 'restored', 5, 'forest']);
  assert.equal(forestOpen(game), true);
  assert.equal(itemAt(game.player, 'shoulders'), 'well-mantle');
  const xp = game.player.xp;
  assert.equal(plantEchoSeed(game), false);
  assert.equal(game.player.xp, xp);
});

test('102 가득 찬 가방에서도 지역 복원 후 모아에게 장비 보상을 받을 수 있다', () => {
  const game = hero();
  game.quests.restore = 'seed';
  game.player.materials = Array(17 * 99).fill('wolf');
  placeAt(game, { x: 300, y: 561 });
  assert.equal(plantEchoSeed(game), true);
  assert.equal(game.quests.mantleClaimed, false);
  placeAt(game, PLACES.caretaker);
  assert.equal(performInteraction(game, 'caretaker', 'exp-mantle'), false);
  game.player.materials.splice(0, 99);
  assert.equal(performInteraction(game, 'caretaker', 'exp-mantle'), true);
  assert.equal(performInteraction(game, 'caretaker', 'exp-mantle'), false);
});

test('103 샘터 귀환은 출발 위치에 따라 나무 아래와 절벽 옆 윗길을 구분한다', () => {
  const game = hero();
  game.quests.restore = 'trace';
  placeAt(game, { x: 1435, y: 475 });
  const east = questNavigation(game);
  assert.equal(east.destination,PLACES.mill);
  assert.ok(east.path.every(p=>!blocks(p)));
  assert.equal(blocks(east.point), false);
  game.quests.restore = 'seed';
  placeAt(game, { x: 1675, y: 528 });
  const west = questNavigation(game);
  assert.ok(west.path.some(p=>p.x<1512&&p.x>=1440&&p.y>=550));
  assert.ok(west.path.every(p=>!blocks(p)));
  placeAt(game,{x:2233,y:382});
  const cliff=questNavigation(game);
  assert.ok(cliff.point.x<2200 && cliff.path.some(p=>p.x<1512&&p.x>=1440&&p.y<300));
  assert.ok(cliff.path.every(p=>!blocks(p)));
  assert.equal(blocks(west.point), false);
});

test('104 닫힌 나무길은 레벨 4를 막고 열린 길은 직접 걸어 진입한다', () => {
  const game = hero();
  enterForest(game, 4);
  for (let index = 0; index < 25; index++) step(game, 0.05, { y: -1 });
  assert.ok(game.player.y >= 38);
  game.player.level = 5;
  for (let index = 0; index < 20; index++) step(game, 0.05, { y: -1 });
  assert.ok(game.player.y < -50);
  assert.equal(regionAt(game.player), '겹빛 숲');
  assert.equal(game.quests.forest, 'intro');
});

test('105 숲은 5~6, 7~8, 9~10레벨 몬스터와 10레벨 우두머리를 가진다', () => {
  const game = hero();
  for (const [id, range] of [['forest-hare', [5, 6]], ['grove-briar', [7, 8]], ['ridge-hare', [9, 10]], ['ridge-keeper', [10, 10]]]) {
    const monster = byId(game, id);
    assert.ok(monster.level >= range[0] && monster.level <= range[1]);
    assert.equal(monster.health, monster.hp);
    assert.equal(blocks(monster.home), false);
  }
});

test('106 숲지기 솔에게서 두 번째 기술을 받고 최소 레벨 6이 된다', () => {
  const game = hero();
  enterForest(game);
  game.quests.forest = 'intro';
  placeAt(game, { x: 303, y: -88 });
  assert.equal(performInteraction(game, 'ranger', 'exp-intro'), true);
  assert.equal(game.player.level, 6);
  assert.equal(game.quests.secondSkill, true);
  assert.equal(game.quests.forest, 'scout');
  assert.equal(performInteraction(game, 'ranger', 'exp-intro'), false);
});

test('107 처치 목표는 검 아이콘을 쓰고 열여섯 번째 몬스터 후 조사로 전환한다', () => {
  const game = hero();
  enterForest(game, 6);
  game.quests.forest = 'scout';
  assert.equal(questMapMarkers(game).find(marker => marker.id === 'forest' && marker.action === 'kill').id, 'forest');
  defeatOne(game, 'forest-hare');
  assert.equal(game.quests.forestKills, 1);
  for(const m of game.monsters.filter(m=>m.pack?.startsWith('north')).slice(0,14))defeatOne(game,m.id);
  assert.equal(game.quests.forest,'scout');
  defeatOne(game, 'forest-briar');
  assert.equal(game.quests.forest, 'inspect');
  assert.ok(questMapMarkers(game).some(marker => marker.id === 'forest' && marker.action === 'search'));
});

test('108 회색 나무 조사 시 별도 사냥 반복 없이 레벨 7에 도달한다', () => {
  const game = hero();
  enterForest(game, 6);
  game.quests.forest = 'inspect';
  placeAt(game,PLACES.tower);
  assert.ok(performInteraction(game,'tower','exp-tower'));
  placeAt(game, { x: 170, y: -475 });
  assert.ok(distance(game.player, PLACES.graytree) < 75);
  assert.equal(performInteraction(game, 'graytree', 'exp-tree'), true);
  assert.equal(game.quests.forest, 'report');
  assert.equal(game.player.level, 7);
});

test('109 솔은 보고 시 희귀 장화를 주고 최소 레벨 8을 보장한다', () => {
  const game = hero();
  enterForest(game, 7);
  game.quests.forest = 'report';
  placeAt(game, { x: 303, y: -88 });
  assert.equal(grantGear(game.player, 'guard-boots'), true);
  game.player.durability.feet = 54;
  game.player.upgrades.feet = 2;
  assert.equal(performInteraction(game, 'ranger', 'exp-boots'), true);
  assert.equal(game.player.level, 8);
  assert.equal(itemRarity(ITEMS['grove-boots']).label, '희귀');
  assert.equal(itemAt(game.player, reserveSlot('grove-boots')), 'grove-boots');
  assert.equal(toggleEquipment(game, reserveSlot('grove-boots'), 'grove-boots'), true);
  assert.deepEqual(game.player.reserveGear['guard-boots'], { condition: 54, rank: 2 });
});

test('110 우두머리를 쓰러뜨리면 전승 드랍 성공과 무관하게 보고할 수 있다', () => {
  const game = hero();
  enterForest(game, 8);
  game.quests.forest = 'boss';
  for(let i=0;i<7;i++){
    assert.equal(isTargetable(game,byId(game,'ridge-keeper')),false);
    defeatOne(game,'seal-'+i);
  }
  const corpse = defeatOne(game, 'ridge-keeper');
  assert.equal(game.quests.forest, 'final');
  assert.equal(corpse.kind, 'forestboss');
  assert.equal(toggleAuto(game), false);
});

test('111 숲지기에게 최종 보고하면 레벨 10과 완료 상태가 저장된다', () => {
  const game = hero();
  enterForest(game, 8);
  game.quests.forest = 'final';
  game.pinnedQuest = 'forest';
  placeAt(game, { x: 303, y: -88 });
  assert.equal(performInteraction(game, 'ranger', 'exp-finish'), true);
  const loaded = fromSnapshot(snapshot(game));
  assert.equal(loaded.player.level, 10);
  assert.equal(loaded.quests.forest, 'done');
  assert.equal(loaded.pinnedQuest, null);
  assert.equal(loaded.player.y, -88);
  assert.equal(objectives(loaded).some(quest => quest.id === 'forest'), false);
});

test('112 필드 일반 드랍은 동쪽 샘터 출신 몬스터의 18% 규칙을 따른다', () => {
  const game = hero();
  assert.equal(rollGearDrop(byId(game, 'spring-wolf'), () => 0.179999), 'spring-bracers');
  assert.equal(rollGearDrop(byId(game, 'spring-wolf'), () => 0.18), undefined);
  assert.equal(rollGearDrop(byId(game, 'wolf-west'), () => 0), undefined);
});

test('113 숲 일반 드랍은 이끼실 장갑 18%를 쓰며 저장 후 굴림 결과를 보존한다', () => {
  const game = hero();
  enterForest(game, 6);
  const mob = byId(game, 'forest-hare');
  assert.equal(rollGearDrop(mob, () => 0.179999), 'moss-grips');
  assert.equal(rollGearDrop(mob, () => 0.18), undefined);
  game.drops.push({ ...mob.home, id: 'test-grove', kind: 'moss', gear: 'moss-grips', coins: 5, lifetime: 10 });
  const loaded = fromSnapshot(snapshot(game));
  const drop = loaded.drops[0];
  placeAt(loaded, drop);
  assert.equal(collectDrop(loaded, drop), true);
  assert.equal(itemAt(loaded.player, 'hands'), 'moss-grips');
  assert.deepEqual(loaded.player.materials, ['moss-fiber']);
});

test('114 필드 우두머리 둘은 서로 다른 35%와 32% 확률을 쓴다', () => {
  const game = hero();
  assert.equal(rollGearDrop(byId(game, 'elite'), () => 0.349999), 'horn-clasp');
  assert.equal(rollGearDrop(byId(game, 'elite'), () => 0.35), undefined);
  assert.equal(rollGearDrop(byId(game, 'ridge-keeper'), () => 0.319999), 'keeper-shell');
  assert.equal(rollGearDrop(byId(game, 'ridge-keeper'), () => 0.32), undefined);
});

test('115 다섯 장비 등급은 색과 텍스트가 모두 구별된다', () => {
  assert.deepEqual(Object.values(RARITIES).map(rarity => rarity.label), ['일반', '희귀', '전승', '유일', '전설']);
  assert.equal(new Set(Object.values(RARITIES).map(rarity => rarity.color)).size, 5);
  assert.equal(itemRarity(ITEMS['keeper-shell']).label, '전승');
});

test('116 희귀·전승을 미리 얻어도 필요 레벨 전에는 장착할 수 없다', () => {
  const game = hero();
  assert.equal(grantGear(game.player, 'keeper-shell'), true);
  assert.equal(toggleEquipment(game, 'body', 'keeper-shell'), false);
  game.player.level = 8;
  assert.equal(toggleEquipment(game, 'body', 'keeper-shell'), true);
  assert.equal(gearBonus(game.player, 'skill'), 5);
  assert.equal(toggleEquipment(game, 'body', 'keeper-shell'), true);
});

const classEffects = {
  knight: game => assert.equal(game.guarding.reduction, 0.35),
  beast: (game, target) => { assert.ok(target.health < target.hp); assert.equal(target.target, 'player'); },
  priest: game => { assert.equal(game.guarding.reduction, 0.22); assert.ok(game.player.health > 40); },
  herbalist: game => { assert.equal(game.healing[0].ticks, 4); assert.equal(game.healing[0].amount, 9); },
  rogue: (game, target) => { assert.equal(game.bleeding[0].target, target); assert.equal(game.bleeding[0].ticks, 3); },
  hunter: (game, target) => { assert.ok(target.health < target.hp); assert.ok(byId(game, 'forest-briar').health < byId(game, 'forest-briar').hp); },
};

for (const [index, [classId, check]] of Object.entries(classEffects).entries()) {
  test((117 + index) + ' 숲 기술 ' + FIELD_SKILLS[classId].name + '은 역할 효과, 마나와 재사용을 검증한다', () => {
    const game = hero(classId);
    enterForest(game, 6);
    game.player.health = 40;
    const target = byId(game, 'forest-hare');
    placeAt(game, { x: target.x + 40, y: target.y });
    Object.assign(byId(game, 'forest-briar'), { x: target.x + 73, y: target.y });
    const mana = game.player.mana;
    assert.match(performFieldSkill(game, target), /배울 수 있습니다/);
    game.quests.secondSkill = true;
    assert.equal(performFieldSkill(game, target), '');
    check(game, target);
    assert.equal(game.player.mana, mana - FIELD_SKILLS[classId].mana);
    assert.match(performFieldSkill(game, target), /재사용/);
    assert.equal(fromSnapshot(snapshot(game)).player.secondCooldown, FIELD_SKILLS[classId].cooldown);
  });
}

test('123 죽기 전 저장된 씨앗 시체가 없으면 복구하며 숲 몬스터는 해금 전 교전하지 않는다', () => {
  const game = hero();
  game.quests.restore = 'loot';
  const restored = fromSnapshot(snapshot(game));
  const corpse = restored.drops.find(drop => drop.echo);
  assert.ok(corpse);
  placeAt(restored, corpse);
  assert.equal(collectDrop(restored, corpse), true);
  const moss = byId(game, 'forest-hare');
  assert.equal(isTargetable(game, moss), false);
  updateCombat(game, 0.1);
  assert.equal(moss.target, null);
});

test('124 장비와 재료를 함께 받는 새 시체는 빈칸 부족 시 원형을 유지한다', () => {
  const game = hero();
  enterForest(game, 8);
  const boss = byId(game, 'ridge-keeper');
  placeAt(game, boss);
  game.player.materials = Array(16 * 99).fill('wolf');
  const drop = { ...boss.home, id: 'two-tiles', kind: 'forestboss', gear: 'keeper-shell', coins: 7, lifetime: 12 };
  game.drops.push(drop);
  assert.equal(canCollectDrop(game.player, drop), false);
  assert.equal(collectDrop(game, drop), false);
  assert.equal(game.drops.length, 1);
  assert.equal(game.player.coins, 0);
  game.player.materials.splice(0, 99);
  assert.equal(collectDrop(game, drop), true);
  assert.equal(itemAt(game.player, 'body'), 'keeper-shell');
  assert.equal(bagSlotsUsed(game.player), 18);
});

test('344 숲 입구 멧돼지 두 마리를 잡으면 봉인 파수꾼과 별개로 토끼 무리를 안내한다',()=>{
  const game=hero();
  enterForest(game,6);
  game.quests.forest='scout';
  const herd=byId(game,'forest-briar').habitat;
  placeAt(game,herd);
  for(const m of game.monsters){
    if(m.seal!==undefined)assert.equal(m.habitat,undefined);
    if(m.habitat===herd)Object.assign(m,{health:0,respawn:31});
  }
  const route=()=>questNavigation(game,'forest').point;
  assert.equal(route(),byId(game,'forest-hare').habitat);
  game.auto.state='hunting';
  assert.equal(route().waiting,true);
  game.auto.state='off';
  game.player.level=5;
  assert.equal(route().waiting,true);
  game.player.level=6;
  byId(game,'grove-hare').level=9;
  assert.equal(route().waiting,true);
  byId(game,'grove-hare').level=8;
  byId(game,'forest-briar').respawn=4;
  assert.equal(route().waiting,true);
  game.quests.forest='boss';
  assert.equal(game.monsters.find(m=>isTargetable(game,m)&&m.seal!==undefined)?.seal,0);
});

import {scoutNote} from '../../src/chronicle.js';
import {onExpansionKill} from '../../src/expansion.js';
test('345 숲의 네 번째 소리마다 새 단서가 남고 나루의 답장을 읽은 경우에만 이름이 나온다',()=>{
  const g=hero();
  enterForest(g,6);
  g.quests.forest='scout';
  for(let i=1;i<=16;i++){
    const message=onExpansionKill(g,byId(g,'forest-hare'));
    const note=scoutNote(g.quests);
    if(i%4===0)assert.ok(note && message.includes(note));
    else assert.doesNotMatch(message,/방울|울림|발소리|답장/);
    assert.doesNotMatch(note,/나루/);
    if(i===12){
      g.quests.horn='done';
      assert.match(scoutNote(fromSnapshot(snapshot(g)).quests),/나루의 답장/);
      g.quests.horn='quiet';
    }
  }
  assert.match(scoutNote(g.quests),/시계탑/);
  assert.equal(g.quests.forest,'inspect');
});
