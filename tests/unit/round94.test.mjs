import { test } from 'node:test';
import assert from 'node:assert/strict';
import { collectDrop, updateCombat } from '../../src/combat.js';
import { buyItem, destroyItem } from '../../src/inventory.js';
import { bagSlotsUsed, materialStacks } from '../../src/items.js';
import { performInteraction, questMapMarkers, questNavigation } from '../../src/quests.js';
import { createGame, fromSnapshot, snapshot } from '../../src/state.js';
import { PLACES } from '../../src/world.js';

test('94 the bag reuses partial stacks at capacity and preserves a blocked provision reward', () => {
  const game = createGame('knight');
  Object.assign(game.player, PLACES.merchant, {
    coins: 75, materials: [...Array(16 * 99).fill('wolf'), ...Array(98).fill('tonic')],
  });
  assert.equal(bagSlotsUsed(game.player), 18);
  assert.equal(buyItem(game, 'tonic'), true);
  assert.equal(buyItem(game, 'tonic'), false);
  assert.equal(buyItem(game, 'gloves'), false);
  assert.equal(materialStacks(game.player).at(-1).count, 99);
  assert.equal(game.player.coins, 67);
  Object.assign(game.player, PLACES.caretaker);
  Object.assign(game.quests, { hunt: 'done', provisionStage: 'report' });
  assert.equal(performInteraction(game, 'caretaker', 'provision-complete'), false);
  assert.equal(game.player.xp, 0);
  assert.equal(game.quests.provisionIndex, 0);
  assert.equal(game.quests.provisionStage, 'report');
  for (let count = 0; count < 99; count++) assert.equal(destroyItem(game, 0, 'wolf'), true);
  assert.equal(performInteraction(game, 'caretaker', 'provision-complete'), true);
  assert.equal(game.player.xp, 6);
  assert.equal(game.player.gearItems.hands, 'guard-gloves');
  assert.equal(bagSlotsUsed(game.player), 18);
  const saved = fromSnapshot(snapshot(game));
  assert.equal(bagSlotsUsed(saved.player), 18);
  assert.deepEqual(saved.player.materials, game.player.materials);
});

test('94 the elite corpse waits intact until there is space for both items', () => {
  const game = createGame('knight');
  game.player.materials = Array(16 * 99).fill('elite');
  const drop = { id: 'test', x: game.player.x, y: game.player.y, kind: 'elite', charm: true, coins: 7 };
  game.drops.push(drop);
  assert.equal(collectDrop(game, drop), false);
  assert.deepEqual(game.drops, [drop]);
  assert.equal(game.player.coins, 0);
  assert.equal(game.player.gear.accessory, undefined);
  assert.equal(destroyItem(game, 0, 'elite'), true);
  assert.equal(collectDrop(game, drop), true);
  assert.equal(game.player.coins, 7);
  assert.equal(game.player.gear.accessory, 'stored');
  assert.equal(bagSlotsUsed(game.player), 18);
});

test('94 active quests keep distinct actions and the tracked route connects them through the gate', () => {
  const game = createGame('knight');
  Object.assign(game.player, { x: 1000, y: 559 });
  Object.assign(game.quests, { hunt: 'hunt', huntKills: 1, huntLoot: 16, well: 'inspect', training: 'report' });
  game.pinnedQuest = 'well';
  assert.match(questNavigation(game).hint, /북쪽 포석길/);
  assert.deepEqual(questMapMarkers(game).map(({ id, action }) => [id, action]), [
    ['well', 'travel'], ['well', 'search'], ['hunt', 'kill'], ['training', 'interact'],
  ]);
  game.quests.huntLoot = 1;
  assert.equal(questMapMarkers(game).find(marker => marker.id === 'hunt').action, 'loot');
  game.quests.well = 'restored';
  const restored = fromSnapshot(snapshot(game));
  assert.equal(restored.pinnedQuest, null);
  assert.equal(questMapMarkers(restored).some(marker => marker.id === 'well'), false);
});

test('94 field levels and HP roll on spawn and respawn, and a saved creature keeps its roll', t => {
  const random = t.mock.method(Math, 'random', () => 0.99);
  const game = createGame('knight');
  const wolf = game.monsters.find(monster => monster.id === 'wolf-north');
  const elite = game.monsters.find(monster => monster.kind === 'elite');
  assert.equal(wolf.level, 3);
  assert.equal(wolf.hp, 100);
  assert.equal(elite.level, 3);
  assert.equal(elite.hp, 175);
  wolf.health = 25;
  random.mock.mockImplementation(() => 0);
  const restored = fromSnapshot(snapshot(game));
  const restoredWolf = restored.monsters.find(monster => monster.id === wolf.id);
  assert.equal(restoredWolf.level, 3);
  assert.equal(restoredWolf.health, 25);
  assert.equal(restoredWolf.hp, 100);
  Object.assign(restoredWolf, { health: 0, respawn: 0.01 });
  updateCombat(restored, 0.025);
  assert.equal(restoredWolf.level, 1);
  assert.equal(restoredWolf.health, 64);
  assert.equal(restoredWolf.hp, 64);
  const old = snapshot(game);
  delete old.monsters.find(monster => monster.id === wolf.id).level;
  assert.equal(fromSnapshot(old).monsters.find(monster => monster.id === wolf.id).level, 1);
});
