import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buyItem, destroyItem, sellItem, toggleEquipment, useItem } from '../../src/inventory.js';
import { BAG_CAPACITY } from '../../src/rules.js';
import { attackInterval, attackPower, createGame, fromSnapshot, maxHealth, maxMana, snapshot } from '../../src/state.js';
import { PLACES } from '../../src/world.js';

function atMerchant() {
  const game = createGame('knight');
  const { x, y } = PLACES.merchant;
  Object.assign(game.player, { x, y });
  return game;
}

test('shopping keeps bag slots, coins and quest progress consistent through saving', () => {
  const game = atMerchant();
  Object.assign(game.player, { coins: 16, materials: ['wolf', 'boar'], scraps: 2 });
  game.quests.huntLoot = 1;
  assert.equal(buyItem(game, 'tonic'), true);
  assert.equal(sellItem(game, 0, 'wolf'), true);
  const saved = fromSnapshot(snapshot(game));
  assert.deepEqual(saved.player.materials, ['boar', 'tonic']);
  assert.equal(saved.player.scraps, 2);
  assert.equal(saved.player.coins, 10);
  assert.equal(saved.quests.huntLoot, 1);
});

test('rejected transactions do not spend money or remove items', () => {
  const game = atMerchant();
  assert.equal(buyItem(game, 'tonic'), false);
  Object.assign(game.player, { coins: 50, materials: Array((BAG_CAPACITY - 1) * 99).fill('wolf'), scraps: (BAG_CAPACITY - 1) * 99 });
  assert.equal(buyItem(game, 'tonic'), false);
  assert.equal(sellItem(game, 0, 'boar'), false);
  assert.equal(destroyItem(game, 99, undefined), false);
  game.player.x += 150;
  assert.equal(sellItem(game, 0, 'wolf'), false);
  assert.equal(game.player.coins, 50);
  assert.equal(game.player.scraps, (BAG_CAPACITY - 1) * 99);
});

test('selling or destroying a charm also removes its equipped bonus', () => {
  const game = atMerchant();
  game.player.coins = 80;
  assert.equal(buyItem(game, 'charm'), true);
  assert.equal(buyItem(game, 'charm'), false);
  assert.equal(toggleEquipment(game, 'accessory', 'charm'), true);
  assert.equal(attackPower(game.player), 15);
  assert.equal(sellItem(game, 'accessory', 'charm'), true);
  assert.equal(game.player.coins, 63);
  assert.equal(attackPower(game.player), 12);
  assert.equal(buyItem(game, 'charm'), true);
  assert.equal(toggleEquipment(game, 'accessory', 'charm'), true);
  assert.equal(destroyItem(game, 'accessory', 'charm'), true);
  assert.equal(game.player.gear.accessory, undefined);
  assert.equal(attackPower(game.player), 12);
  assert.equal(game.player.coins, 37);
});

test('equipping affects attack timing and saving migrates older charms', () => {
  const game = atMerchant();
  game.player.coins = 42;
  const original = attackInterval(game.player);
  assert.equal(buyItem(game, 'gloves'), true);
  assert.equal(attackInterval(game.player), original);
  assert.equal(toggleEquipment(game, 'hands', 'gloves'), true);
  assert.equal(attackInterval(game.player), original / 1.18);
  assert.equal(attackInterval(fromSnapshot(snapshot(game)).player), original / 1.18);
  assert.equal(toggleEquipment(game, 'hands', 'gloves'), true);
  assert.equal(attackInterval(game.player), original);
  const oldSave = snapshot(game);
  oldSave.version = 1;
  delete oldSave.player.gear;
  oldSave.player.charm = true;
  oldSave.player.charmEquipped = true;
  assert.equal(attackPower(fromSnapshot(oldSave).player), 15);
});

test('potions restore only missing resources and cannot be used at full health', () => {
  const game = atMerchant();
  const player = game.player;
  Object.assign(player, { health: maxHealth(player), mana: maxMana(player) - 30, materials: ['tonic', 'ether'], scraps: 2 });
  assert.equal(useItem(game, 0, 'tonic'), false);
  assert.equal(player.scraps, 2);
  player.health -= 12;
  assert.equal(useItem(game, 0, 'tonic'), true);
  assert.equal(player.health, maxHealth(player));
  assert.equal(game.effects.at(-1).value, 12);
  assert.equal(useItem(game, 0, 'ether'), true);
  assert.equal(player.mana, maxMana(player) - 6);
  assert.equal(player.scraps, 0);
});
