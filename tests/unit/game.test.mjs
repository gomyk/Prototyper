import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addThreat, applyHeal, basicAttack, beginRevival, collectDrop, defeat, inCombat, performSkill, resurrect, threatTarget, updateCombat } from '../../src/combat.js';
import { nearbyRespawn, cancelAttack, frameSeconds, requestBasicAttack, startDodge, step, toggleAuto } from '../../src/game.js';
import { describePlace, objectives, performInteraction, questMarkers, questWaypoint, startAdventure, trackedQuest } from '../../src/quests.js';
import { attackInterval, createGame, fromSnapshot, maxMana, recoveryRates, snapshot } from '../../src/state.js';
import { CLASSES, PLACES, SPAWN, distance } from '../../src/world.js';
import { durability } from '../../src/items.js';
import { HUNT_REWARD, MONSTER_RULES, QUEST_XP } from '../../src/rules.js';

function approach(game, x, y) {
  Object.assign(game.player, { x, y });
}

function tick(game, seconds, input) {
  for (let count = 0; count < Math.ceil(seconds / 0.025); count++) step(game, 0.025, input);
}

test('six classes cover all three roles twice', () => {
  const roles = Object.values(CLASSES).map(kit => kit.role);
  assert.deepEqual(['탱커', '힐러', '딜러'].map(role => roles.filter(value => value === role).length), [2, 2, 2]);
});

test('movement takes time, slides along barriers, and crosses the village gate', () => {
  const game = createGame('knight');
  approach(game, 661, 409);
  tick(game, 1.5, { x: 1 });
  assert.ok(game.player.x < 700);
  tick(game, 0.30, { y: 1 });
  const beforeGate = game.player.x;
  tick(game, 0.86, { x: 1 });
  assert.ok(game.player.x > 797);
  assert.ok(game.player.x - beforeGate < 175);
});

test('basic attacks obey range and cooldown', () => {
  const game = createGame('knight');
  game.combatRandom = () => .99;
  const wolf = game.monsters[0];
  wolf.level = game.player.level; // Range and cooldown use the full base damage.
  assert.equal(basicAttack(game, wolf), false);
  approach(game, wolf.x - 38, wolf.y);
  const interval = attackInterval(game.player);
  tick(game, interval + 0.1);
  assert.equal(wolf.health, wolf.hp);
  assert.equal(requestBasicAttack(game), true);
  assert.equal(game.swing.remaining, interval);
  assert.equal(wolf.health, wolf.hp - CLASSES.knight.damage);
  assert.equal(requestBasicAttack(game), true);
  assert.equal(wolf.health, wolf.hp - CLASSES.knight.damage);
  assert.equal(game.player.pose.type, 'slash');
  assert.ok(wolf.impact.duration > 0);
  assert.ok(game.effects.some(effect => effect.type === 'damage' && effect.value === CLASSES.knight.damage));
});

test('threat sticks until surpassed and a forced taunt ends normally', () => {
  const game = createGame('knight');
  const wolf = game.monsters[0];
  addThreat(wolf, 'trainer', 10);
  wolf.target = 'trainer';
  addThreat(wolf, 'player', 11);
  assert.equal(threatTarget(wolf), 'trainer');
  addThreat(wolf, 'player', 2);
  assert.equal(threatTarget(wolf), 'player');

  game.quests.training = 'learned';
  approach(game, wolf.x - 50, wolf.y);
  addThreat(wolf, 'trainer', 30);
  assert.equal(performSkill(game, wolf), true);
  assert.deepEqual(game.soundEvents, ['skill-guard']);
  assert.ok(game.effects.some(effect => effect.type === 'skill-guard'));
  assert.equal(game.player.pose.type, 'shield');
  assert.ok(game.player.pose.duration > 0.3);
  addThreat(wolf, 'trainer', 25);
  assert.equal(threatTarget(wolf), 'player');
  wolf.forced = 0;
  assert.equal(threatTarget(wolf), 'trainer');
});

test('only effective healing builds threat on enemies participating in the fight', () => {
  const game = createGame('priest');
  const [engaged, neutral] = game.monsters;
  addThreat(engaged, 'player', 1);
  assert.equal(applyHeal(game, 'player', 22), 0);
  game.player.health -= 5;
  assert.equal(applyHeal(game, 'player', 20), 5);
  assert.equal(engaged.threat.player, 5);
  assert.equal(neutral.threat.player, undefined);
});

test('manual attack lands during movement, repeated swings wait for movement to stop', () => {
  const game = createGame('knight');
  game.combatRandom = () => .99;
  const wolf = game.monsters[0];
  wolf.level = game.player.level; // Exercise cadence independently of randomized spawn levels.
  approach(game, wolf.home.x - 92, wolf.home.y);
  const start = game.player.x;
  tick(game, 0.5);
  assert.equal(game.selectedId, wolf.id);
  assert.equal(game.player.x, start);
  assert.equal(wolf.health, wolf.hp);
  approach(game, wolf.home.x - 37, wolf.home.y);
  tick(game, 0.1, { y: 0.03 });
  assert.equal(requestBasicAttack(game), true);
  assert.equal(wolf.health, wolf.hp - CLASSES.knight.damage);
  requestBasicAttack(game);
  tick(game, 0.025);
  assert.equal(wolf.health, wolf.hp - CLASSES.knight.damage);
  tick(game, attackInterval(game.player) + 0.1, { y: 0.03 });
  assert.equal(game.swing.remaining, 0);
  assert.equal(wolf.health, wolf.hp - CLASSES.knight.damage);
  tick(game, 0.025);
  assert.equal(wolf.health, wolf.hp - CLASSES.knight.damage * 2);
});

test('a fallen character keeps its position on save and only revives on confirmation', () => {
  const game = createGame('knight');
  approach(game, 840, 449);
  game.player.gear.body = 'equipped';
  game.player.gear.hands = 'stored';
  game.player.durability.body = 7;
  assert.equal(defeat(game), true);
  assert.equal(durability(game.player, 'weapon'), 85);
  assert.equal(durability(game.player, 'body'), 0);
  assert.equal(durability(game.player, 'hands'), 100);
  assert.equal(defeat(game), false);
  tick(game, 2, { x: 1 });
  const restored = fromSnapshot(snapshot(game));
  assert.equal(restored.fallen, true);
  assert.equal(restored.player.health, 0);
  assert.equal(restored.player.x, 840);
  assert.deepEqual(restored.deathWear, { weapon: 15, body: 7 });
  assert.equal(resurrect(restored), true);
  assert.equal(resurrect(restored), false);
  assert.equal(restored.player.x, SPAWN.x);
  assert.equal(restored.player.health, CLASSES.knight.hp);
});

test('revival retains the field position until the covered cut and locks movement during arrival', () => {
  const game = createGame('knight');
  approach(game, 835, 444);
  defeat(game);
  assert.equal(beginRevival(game), false);
  tick(game, 0.35);
  assert.equal(beginRevival(game), true);
  assert.equal(beginRevival(game), false);
  assert.deepEqual(game.soundEvents, ['fall', 'revive']);
  tick(game, 0.45, { x: 1 });
  assert.equal(game.player.x, 835);
  assert.equal(game.fallen, true);
  tick(game, 0.25, { x: 1 });
  assert.equal(game.player.x, SPAWN.x);
  assert.equal(game.fallen, false);
  assert.ok(game.revival);
  tick(game, 0.98);
  assert.equal(game.revival, null);
  assert.equal(game.player.x, SPAWN.x);
});

test('out-of-combat health and mana recovery use class and level stats', () => {
  const game = createGame('priest');
  game.player.health = 50;
  game.player.mana = 40;
  game.player.lastHit = 1;
  assert.equal(inCombat(game), true);
  tick(game, 0.5);
  assert.equal(game.player.health, 50);
  assert.equal(game.player.mana, 40);
  tick(game, 1);
  assert.equal(inCombat(game), false);
  assert.ok(game.player.health > 50 && game.player.health < 53);
  assert.ok(game.player.mana > 42 && game.player.mana < 46);
  assert.ok(recoveryRates(game.player).mana > recoveryRates(createGame('knight').player).mana);
  const prior = recoveryRates(game.player);
  game.player.level++;
  assert.ok(recoveryRates(game.player).health > prior.health);
});

test('a successful skill spends mana; older saved games initialize mana without losing progress', () => {
  const game = createGame('priest');
  game.quests.training = 'learned';
  game.player.health -= 30;
  game.player.mana = 20;
  assert.equal(performSkill(game), true);
  assert.equal(game.player.mana, 20 - CLASSES.priest.manaCost);
  game.player.skillCooldown = 0;
  assert.equal(performSkill(game), false);
  const oldSave = snapshot(game);
  delete oldSave.player.mana;
  const restored = fromSnapshot(oldSave);
  assert.equal(restored.quests.training, 'learned');
  assert.equal(restored.player.mana, maxMana(restored.player));
});

test('new characters are offered a patrol and must accept before it becomes active', () => {
  const game = createGame('knight');
  assert.equal(fromSnapshot(snapshot(game)).quests.hunt, 'available');
  startAdventure(game);
  assert.equal(game.quests.hunt, 'available');
  assert.equal(performInteraction(game, 'caretaker', 'accept-hunt'), true);
  assert.equal(game.quests.hunt, 'hunt');
  assert.equal(game.quests.well, 'available');
  assert.equal(game.player.coins, 0);
  assert.equal(objectives(game)[0].next, '동쪽 성문 밖으로 이동');
  assert.equal(performInteraction(game, 'caretaker', 'finish-hunt'), false);
});

test('NPC markers track available, pending, ready and completed quest states', () => {
  const game = createGame('knight');
  assert.deepEqual(questMarkers(game, 'caretaker'), ['offer']);
  performInteraction(game, 'caretaker', 'accept-hunt');
  assert.deepEqual(questMarkers(game, 'caretaker'), ['offer', 'pending']);
  performInteraction(game, 'caretaker', 'accept-well');
  assert.deepEqual(questMarkers(game, 'caretaker'), ['pending']);
  game.quests.huntKills = 16;
  assert.deepEqual(questMarkers(game, 'caretaker'), ['pending']);
  assert.equal(performInteraction(game, 'caretaker', 'finish-hunt'), false);
  game.quests.huntLoot = 16;
  assert.deepEqual(questMarkers(game, 'caretaker'), ['ready']);
  assert.equal(performInteraction(game, 'caretaker', 'finish-hunt'), true);
  assert.equal(performInteraction(game, 'caretaker', 'finish-hunt'), false);
  assert.equal(game.player.coins, HUNT_REWARD.coins);
  assert.equal(game.player.xp, HUNT_REWARD.xp);
  assert.deepEqual(questMarkers(game, 'caretaker'), ['offer']);
  game.quests.provisionIndex = 8;
  assert.deepEqual(questMarkers(game, 'caretaker'), []);
  game.quests.training = 'practice';
  assert.deepEqual(questMarkers(game, 'trainer'), ['pending']);
  game.quests.training = 'report';
  assert.deepEqual(questMarkers(game, 'trainer'), ['ready']);
});

test('quest tracking and waypoint agree across training, explicit pin and completed patrol', () => {
  const game = createGame('knight');
  startAdventure(game);
  assert.equal(performInteraction(game, 'caretaker', 'accept-hunt'), true);
  assert.equal(trackedQuest(game), 'hunt');
  game.quests.training = 'report';
  assert.equal(questWaypoint(game), PLACES.trainer);
  game.pinnedQuest = 'well';
  game.quests.well = 'workshop';
  const loaded = fromSnapshot(snapshot(game));
  assert.equal(trackedQuest(loaded), 'well');
  assert.equal(questWaypoint(loaded), PLACES.workshop);
  loaded.pinnedQuest = null;
  loaded.quests.training = 'learned';
  loaded.quests.hunt = 'done';
  assert.equal(trackedQuest(loaded), 'well');
});

test('focused hunting fights and collects loot within reach without moving', () => {
  const game = createGame('knight');
  assert.equal(toggleAuto(game), false);
  approach(game, game.monsters[0].home.x-15,game.monsters[0].home.y);
  const start = { x: game.player.x, y: game.player.y };
  assert.equal(toggleAuto(game), true);
  game.accuracyRandom=()=>0;
  tick(game, attackInterval(game.player) * 9 + 0.35);
  assert.equal(distance(start, game.player), 0);
  assert.ok(game.player.autoKills >= 1);
  assert.ok(game.player.scraps >= 1);
  tick(game, 0.1, { y: -1 });
  assert.equal(game.auto.state, 'off');
});

test('focused hunting pauses at low health without retreating or targeting elites', () => {
  const game = createGame('knight');
  approach(game, 1210, 560);
  assert.equal(toggleAuto(game), true);
  game.player.health = 20;
  const start = { x: game.player.x, y: game.player.y };
  tick(game, 0.6);
  assert.equal(game.auto.state, 'paused');
  assert.equal(distance(start, game.player), 0);
  assert.equal(game.swing, null);
  tick(game, 0.1, { x: -1 });
  assert.equal(game.auto.state, 'off');

  approach(game, 1430, 615);
  game.player.health = 120;
  assert.equal(toggleAuto(game), false);
  assert.equal(game.monsters.find(monster => monster.kind === 'elite').health, 175);
});

test('filling the bag pauses focused hunting before a prepared hit in the same tick', () => {
  const game = createGame('knight');
  approach(game, game.monsters[0].home.x-15,game.monsters[0].home.y);
  assert.equal(toggleAuto(game), true);
  const wolf = game.monsters[0];
  game.selectedId = wolf.id;
  game.swing = { target: wolf.id, remaining: 0.001, duration: attackInterval(game.player) };
  game.player.materials = Array(17 * 99 - 1).fill('wolf');
  game.player.scraps = game.player.materials.length;
  game.drops.push({ id: 'test', x:game.player.x, y:game.player.y, kind: 'wolf', lifetime: 40, coins: 2 });
  tick(game, 0.025);
  assert.equal(game.player.scraps, 17 * 99);
  assert.equal(game.auto.state, 'paused');
  assert.equal(game.auto.pause, '가방 가득');
  assert.equal(wolf.health, wolf.hp);
  assert.equal(toggleAuto(game), false);
  assert.equal(game.auto.state, 'paused');
  cancelAttack(game);
  assert.equal(game.auto.state, 'off');
});

test('the well repair needs all local interactions and survives saving while targets stay transient', () => {
  const game = createGame('hunter');
  assert.equal(performInteraction(game, 'well', 'repair-well'), false);
  assert.equal(performInteraction(game, 'caretaker', 'accept-well'), true);
  assert.equal(performInteraction(game, 'well', 'inspect-well'), false);
  approach(game, PLACES.well.x, PLACES.well.y + 54);
  assert.equal(performInteraction(game, 'well', 'inspect-well'), true);
  approach(game, PLACES.workshop.x, PLACES.workshop.y + 42);
  assert.equal(performInteraction(game, 'workshop', 'take-pin'), true);
  approach(game, PLACES.well.x, PLACES.well.y + 54);
  assert.equal(performInteraction(game, 'well', 'repair-well'), true);
  assert.equal(performInteraction(game, 'well', 'repair-well'), false);
  game.auto.state = 'hunting';
  game.selectedId = 'wolf-west';

  const restored = fromSnapshot(JSON.parse(JSON.stringify(snapshot(game))));
  assert.equal(restored.quests.well, 'restored');
  assert.equal(restored.player.x, game.player.x);
  assert.equal(restored.auto.state, 'off');
  assert.equal(restored.selectedId, null);
  assert.equal(fromSnapshot({ version: 99 }), null);
});

test('restoration and first skill grant XP once and preserve it on reload', () => {
  const game = createGame('knight');
  game.quests.well = 'repair';
  approach(game, PLACES.well.x, PLACES.well.y);
  assert.equal(performInteraction(game, 'well', 'repair-well'), true);
  assert.equal(performInteraction(game, 'well', 'repair-well'), false);
  game.quests.training = 'report';
  approach(game, PLACES.trainer.x, PLACES.trainer.y);
  assert.equal(performInteraction(game, 'trainer', 'learn-skill'), true);
  assert.equal(performInteraction(game, 'trainer', 'learn-skill'), false);
  assert.equal(fromSnapshot(snapshot(game)).player.xp, QUEST_XP.well + QUEST_XP.training);
});

test('Moa acknowledges restored water while the separate patrol is still active', () => {
  const game = createGame('knight');
  game.quests.hunt = 'hunt';
  game.quests.huntKills = 1;
  game.quests.well = 'restored';
  const greeting = describePlace(game, 'caretaker').text;
  assert.match(greeting, /풀숲.*장작/);
  assert.match(greeting, /우물에서 다시 물을 길어요/);
  assert.doesNotMatch(greeting, /하루치/);
});

test('an already collected drop cannot issue rewards again, including after reload', () => {
  const game = createGame('hunter');
  const drop = { id: 'wolf-west-1', ...SPAWN, coins: 2, charm: false, lifetime: 40 };
  game.drops.push(drop);
  assert.equal(collectDrop(game, drop), true);
  assert.equal(collectDrop(game, drop), false);
  const restored = fromSnapshot(snapshot(game));
  assert.equal(restored.player.coins, 2);
  assert.equal(restored.drops.length, 0);
  assert.equal(collectDrop(restored, drop), false);
});

test('wandering monsters move around home and aggro only inside their notice range', () => {
  const game = createGame('knight');
  const wolf = game.monsters[0];
  const before = { ...wolf.home };
  tick(game, 1.45);
  assert.ok(distance(wolf, before) > 9);
  assert.ok(distance(wolf, wolf.home) <= MONSTER_RULES.wolf.wander + 1);
  const notice = MONSTER_RULES.wolf.notice;
  approach(game, wolf.x - notice - 9, wolf.y);
  updateCombat(game, 0.01);
  assert.equal(wolf.target, null);
  approach(game, wolf.x - notice + 5, wolf.y);
  updateCombat(game, 0.01);
  assert.equal(wolf.target, 'player');
});

test('kills create a local corpse, and examination advances the hunt once', () => {
  const game = createGame('hunter');
  assert.equal(performInteraction(game, 'caretaker', 'accept-hunt'), true);
  const wolf = game.monsters[0];
  approach(game, wolf.x - 73, wolf.y);
  game.accuracyRandom = () => 0; // Test the corpse after a successful hit.
  wolf.health = 1;
  assert.equal(basicAttack(game, wolf), true);
  const corpse = game.drops[0];
  assert.equal(corpse.kind, 'wolf');
  assert.equal(wolf.respawn, MONSTER_RULES.wolf.respawn);
  assert.equal(game.quests.huntKills, 1);
  assert.equal(game.quests.huntLoot, 0);
  assert.equal(collectDrop(game, corpse), false);
  approach(game, corpse.x - 27, corpse.y);
  assert.equal(collectDrop(game, corpse), true);
  assert.deepEqual(game.player.materials, ['wolf']);
  assert.equal(game.quests.huntLoot, 1);
  assert.match(game.message.text, /장작 회수 1 \/ 16/);
  assert.equal(collectDrop(game, corpse), false);
  tick(game, MONSTER_RULES.wolf.respawn - 0.2);
  assert.equal(wolf.health, 0);
  tick(game, 0.3);
  assert.equal(wolf.health, wolf.hp);
});

test('a pre-update patrol keeps eligible corpses and previously collected progress', () => {
  const game = createGame('knight');
  const saved = snapshot(game);
  saved.quests.hunt = 'hunt';
  saved.quests.huntKills = 2;
  delete saved.quests.huntLoot;
  saved.player.scraps = 1;
  saved.drops = [{ id: 'boar-path-2', x: 1050, y: 488, lifetime: 23, coins: 2, charm: false }];
  const restored = fromSnapshot(saved);
  assert.equal(restored.quests.huntKills, 2);
  assert.equal(restored.quests.huntLoot, 1);
  assert.deepEqual(restored.player.materials, ['scrap']);
  assert.equal(restored.drops[0].kind, 'boar');
  assert.equal(restored.drops[0].questHunt, true);
});

test('a manual evade moves in the input direction and cannot be spammed', () => {
  const game = createGame('knight');
  assert.equal(startDodge(game, { x: 1, y: 0 }), true);
  assert.equal(startDodge(game, { x: 1, y: 0 }), false);
  tick(game, 0.25);
  assert.ok(game.player.x > SPAWN.x + 70);
  assert.equal(game.dodge, null);
  assert.ok(game.player.dodgeCooldown > 0);
});

test('hidden or suspended frames award no elapsed simulation', () => {
  assert.equal(frameSeconds(null, 20, true), 0);
  assert.equal(frameSeconds(20, 40, false), 0);
  assert.equal(frameSeconds(20, 30000, true), 0);
  assert.equal(frameSeconds(20, 40, true), 0.02);
});

test('each class can complete its training through its actual first skill', () => {
  for (const id of Object.keys(CLASSES)) {
    const game = createGame(id);
    approach(game, PLACES.trainer.x + 30, PLACES.trainer.y + 15);
    assert.equal(performInteraction(game, 'trainer', 'begin-training'), true, id);
    const golem = game.monsters.find(monster => monster.kind === 'training');
    if (id === 'rogue') approach(game, golem.x + 32, golem.y);
    assert.equal(performSkill(game, golem), true, id);
    if (id === 'herbalist') tick(game, 0.5);
    assert.equal(game.quests.training, 'report', id);
    approach(game, PLACES.trainer.x + 30, PLACES.trainer.y);
    assert.equal(performInteraction(game, 'trainer', 'learn-skill'), true, id);
    assert.equal(game.quests.training, 'learned', id);
  }
});

test('231 성문 기둥에 스친 수평 이동은 문 쪽으로 미끄러지고 벽을 통과하지 않는다',async()=>{
  const {blocks,PLAYER_SPEED}=await import('../../src/world.js');
  for(const x of [618,810])for(const y of [435,445,465,480,489]){
    const game=createGame('knight'),p=game.player;
    Object.assign(p,{x,y});
    const dir=x<700?1:-1;
    for(let i=0;i<70;i++){
      const {x:prevX,y:prevY}=p;
      step(game,.025,{x:dir,y:0});
      assert.ok(!blocks(p));
      assert.ok(Math.hypot(p.x-prevX,p.y-prevY)<=PLAYER_SPEED*.025+.001);
    }
    assert.ok(dir>0?p.x>800:p.x<627,[x,y,p.x,p.y].join(','));
  }
  const g=createGame('knight');
  Object.assign(g.player,{x:810,y:505});
  for(let i=0;i<70;i++)step(g,.025,{x:-1,y:0});
  assert.ok(g.player.x>785);
  assert.equal(g.player.y,505);
});

test('406 집중 사냥 반경에 실제로 돌아올 일반 몬스터만 센다',()=>{
  const g=createGame('knight');
  Object.assign(g.player,{x:840,y:365});
  const monster=(x,respawn,kind='wolf')=>({kind,health:0,home:{x,y:365},respawn});
  g.monsters=[monster(1080,1),monster(840,2,'elite'),monster(840,3,'echo'),monster(844,4,'training')];
  assert.equal(nearbyRespawn(g),null);
  g.monsters.push(monster(830,17),monster(840,6.2));
  assert.equal(nearbyRespawn(g),7);
  g.monsters.at(-1).health=30;
  assert.equal(nearbyRespawn(g),17);
});
