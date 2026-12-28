import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, fromSnapshot, snapshot } from '../../src/state.js';
import { PLACES } from '../../src/world.js';
import { performInteraction, objectives } from '../../src/quests.js';
import { checkProvisionGoal, provisionPlace, provisionQuests, tagProvisionDrop } from '../../src/provisions.js';
import { ITEMS, durability, itemAt, ownedEquipmentSlots, reserveSlot, upgradeLevel } from '../../src/items.js';
import { toggleEquipment } from '../../src/inventory.js';

test('기초 보급은 순찰 보고 후 열리고 8부위를 차례로 한 번 지급한다', () => {
  let game = createGame('knight');
  assert.equal(objectives(game).some(quest => quest.id === 'provision'), false);
  assert.equal(performInteraction(game, 'caretaker', 'provision-accept'), false);
  game.quests.hunt = 'done';
  const awarded = [];
  for (const [index, entry] of provisionQuests.entries()) {
    Object.assign(game.player, PLACES[entry.giver]);
    assert.equal(performInteraction(game, entry.giver, 'provision-accept'), true);
    assert.equal(performInteraction(game, entry.giver, 'provision-accept'), false);
    if (entry.target) {
      for(let step=0;step<3 && game.quests.provisionStage==='active';step++){
        const site=provisionPlace(game);
        Object.assign(game.player, PLACES[site]);
        assert.equal(performInteraction(game,site,'provision-inspect'),true);
        game=fromSnapshot(snapshot(game));
      }
    } else if (entry.gate) {
      assert.equal(checkProvisionGoal(game), false);
      Object.assign(game.player, { x: 777, y: 465 });
      assert.equal(checkProvisionGoal(game), true);
    } else if (entry.loot) {
      const kind = entry.loot === 'boar' ? 'boar' : 'wolf';
      assert.equal(checkProvisionGoal(game, { kind }), false);
      assert.equal(checkProvisionGoal(game, { kind, provision: index - 1 }), false);
      const tagged = { kind, provision: tagProvisionDrop(game, kind) };
      for(let i=1;i<=8;i++){
        assert.equal(checkProvisionGoal(game,{...tagged}),i===8);
        assert.equal(game.quests.provisionLoot,i);
        game=fromSnapshot(snapshot(game));
      }
    }
    Object.assign(game.player, PLACES[entry.report]);
    assert.equal(performInteraction(game, entry.report, 'provision-complete'), true);
    assert.equal(performInteraction(game, entry.report, 'provision-complete'), false);
    game = fromSnapshot(snapshot(game));
    const slot = ITEMS[entry.item].gearSlot;
    assert.equal(itemAt(game.player, slot), entry.item);
    assert.equal(game.player.gear[slot], 'stored');
    assert.equal(game.quests.provisionIndex, index + 1);
    awarded.push(slot);
  }
  assert.deepEqual(awarded, ['hands', 'feet', 'waist', 'head', 'shoulders', 'wrists', 'legs', 'body']);
  assert.ok(objectives(game).find(quest => quest.id === 'provision').done);
});

test('전리품 묶음과 기존 장비를 보존하고 같은 부위의 두 아이템을 장착 교체한다', () => {
  const game = createGame('knight');
  game.quests.hunt = 'done';
  Object.assign(game.player, {
    gear: { hands: 'equipped' }, durability: { hands: 69 }, upgrades: { hands: 2 }, scraps: 18, materials: Array(18).fill('wolf'),
  });
  Object.assign(game.player, PLACES.caretaker);
  assert.equal(performInteraction(game, 'caretaker', 'provision-accept'), true);
  Object.assign(game.player, PLACES.workshop);
  assert.equal(performInteraction(game, 'workshop', 'provision-inspect'), true);
  Object.assign(game.player, PLACES.caretaker);
  assert.equal(performInteraction(game, 'caretaker', 'provision-complete'), true);
  const next = fromSnapshot(snapshot(game));
  const glove = reserveSlot('guard-gloves');
  assert.equal(next.player.scraps, 18);
  assert.equal(itemAt(next.player, 'hands'), 'gloves');
  assert.equal(itemAt(next.player, glove), 'guard-gloves');
  assert.equal(upgradeLevel(next.player, 'hands'), 2);
  assert.equal(durability(next.player, 'hands'), 69);
  assert.equal(toggleEquipment(next, glove, 'guard-gloves'), true);
  assert.equal(next.player.gear.hands, 'equipped');
  assert.equal(itemAt(next.player, 'hands'), 'guard-gloves');
  assert.equal(durability(next.player, 'hands'), 100);
  assert.equal(upgradeLevel(next.player, reserveSlot('gloves')), 2);
  assert.equal(durability(next.player, reserveSlot('gloves')), 69);
  assert.equal(ownedEquipmentSlots(next.player).length, 3);
});

test('364 배달 사고의 원인부터 강아지 코까지 보급 대화가 순서대로 이어진다',()=>{
  const [book,gate,strap,water,wind,leather,sack,sleeve]=provisionQuests;
  assert.match(book.inspect,/부스러기/);
  assert.match(gate.thanks,/네 잘못 아니야.*돌/);
  assert.match(strap.story,/가죽 여덟 장/);
  assert.match(water.thanks,/솔이/);
  assert.match(wind.inspect,/밀가루/);
  assert.match(leather.thanks,/자루/);
  assert.match(sack.thanks,/바늘/);
  assert.match(sleeve.thanks,/나루　.*담비/);
  for(const q of provisionQuests.slice(0,6))assert.doesNotMatch(JSON.stringify(q),/반짝|매듭|덮개|담비/);
});
