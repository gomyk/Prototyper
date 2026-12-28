import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addThreat, basicAttack, performSkill, updateCombat } from '../../src/combat.js';
import { questWaypoint } from '../../src/quests.js';
import { attackPower, basicRange, createGame, fromSnapshot, snapshot } from '../../src/state.js';
import { CLASSES, PLAYER_SPEED, distance } from '../../src/world.js';
import { MONSTER_RULES, SKILL_REACH } from '../../src/rules.js';
import { toggleEquipment } from '../../src/inventory.js';
import { isEquipped, wearEquippedGear } from '../../src/items.js';
import { toggleAuto } from '../../src/game.js';

test('79 벗은 활을 다시 착용하면 사거리와 강화 수치가 복구된다', () => {
  const game = createGame('hunter');
  Object.assign(game.player, { durability: { weapon: 83 }, upgrades: { weapon: 2 } });
  const bow = game.player.weapon;
  assert.equal(toggleEquipment(game, 'weapon', bow), true);
  assert.equal(basicRange(game.player), 52);
  assert.equal(attackPower(game.player), 6);
  assert.deepEqual(wearEquippedGear(game.player), {});
  const returned = fromSnapshot(snapshot(game));
  assert.equal(isEquipped(returned.player, 'weapon'), false);
  assert.equal(returned.player.durability.weapon, 83);
  assert.equal(toggleEquipment(returned, 'weapon', bow), true);
  assert.equal(basicRange(returned.player), 205);
  assert.equal(attackPower(returned.player), 17);
});

test('90 정지 중 위험한 재시도는 유지되고 정리 뒤 한 번에 다시 시작한다', () => {
  const game = createGame('hunter');
  Object.assign(game.player, { x: 822, y: 465, scraps: 17 * 99, materials: Array(17 * 99).fill('wolf') });
  Object.assign(game.auto, { state: 'paused', pause: '가방 가득' });
  assert.equal(toggleAuto(game), false);
  assert.equal(game.auto.state, 'paused');
  game.player.materials.pop();
  game.player.scraps--;
  assert.equal(toggleAuto(game), true);
  assert.equal(game.auto.state, 'hunting');
  assert.equal(game.auto.pause, '');
});

test('76 다시 접속할 때 교전과 귀환을 각각 복원하며 이전 저장도 읽는다', () => {
  const game = createGame('hunter');
  const wolf = game.monsters.find(monster => monster.kind === 'wolf');
  const boar = game.monsters.find(monster => monster.kind === 'boar');
  Object.assign(game.player, { x: 906, y: 468 });
  Object.assign(wolf, { target: 'player', health: 17, threat: { player: 20 } });
  Object.assign(boar, { returning: true, x: 1079 });
  const data = snapshot(game);
  const resumed = fromSnapshot(data);
  assert.equal(resumed.monsters.find(monster => monster.id === wolf.id).target, 'player');
  assert.ok(resumed.monsters.find(monster => monster.id === boar.id).returning);
  delete data.monsters.find(monster => monster.id === wolf.id).engaged;
  assert.equal(fromSnapshot(data).monsters.find(monster => monster.id === wolf.id).target, null);
});

test('75 사냥을 추적할 때 귀환 중인 적이 새 목표로 잡히지 않는다', () => {
  const game = createGame('hunter');
  game.quests.hunt = 'hunt';
  Object.assign(game.player, { x: 811, y: 462 });
  const wolf = game.monsters.find(enemy => enemy.id === 'wolf-west');
  wolf.returning = true;
  assert.notEqual(questWaypoint(game), wolf);
});

test('74 벽이 지속해서 막으면 교전을 해제하고 안전한 원위치로 복귀한다', () => {
  const game = createGame('knight');
  const wolf = game.monsters.find(monster => monster.kind === 'wolf');
  Object.assign(wolf, { x: 742, y: 566, target: 'player', health: 11, threat: { player: 8 } });
  Object.assign(game.player, { x: 666, y: 566 });
  for (let step = 0; step < 22; step++) updateCombat(game, 0.05);
  assert.equal(wolf.returning, true);
  assert.equal(wolf.health, wolf.hp);
  assert.equal(wolf.target, null);
  for (let step = 0; step < 60 && wolf.returning; step++) updateCombat(game, 0.05);
  assert.ok(distance(wolf, wolf.home) < 3);
  assert.equal(wolf.returning, false);
});

test('73 실제 이탈 경계에서 한 번 귀환하고 귀환 중 타격을 막는다', () => {
  const game = createGame('hunter');
  const wolf = game.monsters.find(monster => monster.kind === 'wolf');
  wolf.x += 165;
  wolf.health = 18;
  wolf.threat.player = 30;
  wolf.target = 'player';
  wolf.forced = 2;
  wolf.slow = 2;
  game.selectedId = wolf.id;
  game.attackIntent = wolf.id;
  const leash = MONSTER_RULES.wolf.leash;
  Object.assign(game.player, { x: wolf.home.x + leash - 1, y: wolf.home.y });
  updateCombat(game, 0.02);
  assert.equal(wolf.health, 18);
  game.player.x = wolf.home.x + leash + 1;
  updateCombat(game, 0.02);
  assert.equal(wolf.health, wolf.hp);
  assert.equal(wolf.returning, true);
  assert.deepEqual(wolf.threat, {});
  assert.equal(wolf.slow, 0);
  assert.equal(game.attackIntent, null);
  assert.match(game.message.text, /귀환/);
  game.player.x = wolf.x + 35;
  assert.equal(basicAttack(game, wolf), false);
  updateCombat(game, 0.02);
  assert.equal(wolf.target, null);
});

test('72 추격 속도는 캐릭터 달리기보다 조금 빠르고 배회는 느리다', () => {
  for (const kind of ['wolf', 'boar', 'elite']) {
    const game = createGame('knight');
    const enemy = game.monsters.find(monster => monster.kind === kind);
    Object.assign(game.player, { x: enemy.x + 100, y: enemy.y });
    addThreat(enemy, 'player', 4);
    const x = enemy.x;
    updateCombat(game, 0.1);
    const chase = (enemy.x - x) / 0.1;
    assert.ok(chase > PLAYER_SPEED && chase < PLAYER_SPEED * 1.15, kind);
    assert.ok(MONSTER_RULES[kind].roamSpeed < PLAYER_SPEED / 3, kind);
  }
});

test('71 원거리의 최대 유효 사거리에서 첫 타격과 위협이 유지된다', () => {
  for (const classId of ['hunter', 'priest', 'herbalist']) {
    const game = createGame(classId);
    const wolf = game.monsters.find(monster => monster.id === 'wolf-west');
    wolf.x += 36;
    Object.assign(game.player, { x: wolf.x + CLASSES[classId].range - 1, y: wolf.y });
    assert.ok(distance(wolf, game.player) > MONSTER_RULES.wolf.notice);
    assert.equal(basicAttack(game, wolf), true);
    const health = wolf.health;
    updateCombat(game, 0.016);
    assert.equal(wolf.health, health);
    assert.equal(wolf.target, 'player');
    assert.equal(wolf.returning, false);
  }
  const game = createGame('hunter');
  game.combatRandom = () => .99;
  game.quests.training = 'learned';
  const boar = game.monsters.find(monster => monster.kind === 'boar');
  boar.x += 24;
  game.player.level=boar.level;
  Object.assign(game.player, { x: boar.x + SKILL_REACH.hunter - 1, y: boar.y });
  assert.equal(performSkill(game, boar), true);
  updateCombat(game, 0.016);
  assert.equal(boar.health, boar.hp - 13);
  assert.equal(boar.target, 'player');
});
