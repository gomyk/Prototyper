import {trackFlight} from './projectile.js';
import { recordLesson } from './lessons.js';
import { resourceSubject } from './resource.js';
import { district, HORN_RING, SUN_COURT } from './lands.js';
import { CLASSES, ELITE_AREA, FIELD, FOREST, FOREST_BOSS_AREA, PLACES, PLAYER_SPEED, clearSight, distance, inRect, move } from './world.js';
import { inCombat, basicAttack, canCollectDrop, collectDrop, lootMaterial, performFieldSkill, isTargetable, performSkill, resurrect, selectedMonster, updateCombat } from './combat.js';
import { attackInterval, basicRange, maxHealth, notify } from './state.js';
import { pose } from './motion.js';
import { checkProvisionGoal } from './provisions.js';
import { DODGE, LOOT_RANGE, REVIVAL, SKILL_REACH, TRAINING_RANGE } from './rules.js';

import { bagCapacity, bagSlotsUsed, canAddMaterial } from './items.js';

import { expansionMonsterActive, forestOpen, isBoss, stepExpansion } from './expansion.js';

const blockedDodgeMessage = '길이 가로막혀 회피할 수 없어요. 다른 방향으로 움직이세요.';

export function frameSeconds(previous, current, visible) {
  if (!visible || previous === null || current - previous > 500 || current <= previous) return 0;
  return Math.min(0.07, (current - previous) / 1000);
}

function stopAuto(game, reason = '') {
  if (game.auto.state === 'off') return;
  game.auto.state = 'off';
  game.auto.pause = '';
  if (reason) notify(game, reason);
}

function nearbyThread(game) {
  return game.quests.restore === 'loot' && game.drops.find(drop => drop.echo &&
    distance(game.player, drop) <= LOOT_RANGE && clearSight(game.player, drop));
}

export function focusRisk(game) {
  if (game.player.health <= maxHealth(game.player) * 0.32) return '체력 부족';
  const player = game.player;
  if (bagSlotsUsed(player) >= bagCapacity(player)) {
    // The thread is a quest flag and consumes no inventory space.
    if (nearbyThread(game) || (game.quests.restore === 'hunt' && game.monsters.some(enemy =>
      enemy.kind === 'echo' && isTargetable(game, enemy) && distance(player, enemy) <= basicRange(player) &&
      clearSight(player, enemy)))) return eliteRisk(game);
    const nearbyDrop = game.drops.some(drop => distance(player, drop) <= LOOT_RANGE &&
      clearSight(player, drop) && !canCollectDrop(player, drop));
    const target = selectedMonster(game);
    const kind = target?.kind;
    const materials = player.y < 0 ? ['moss-fiber', 'briar-scale'] : ['wolf', 'boar'];
    if (nearbyDrop || (kind ? !canAddMaterial(player, lootMaterial(kind)) :
      materials.every(material => !canAddMaterial(player, material)))) return '가방 가득';
  }
  return eliteRisk(game);
}

function eliteRisk(game) {
  if (game.monsters.some(enemy => isBoss(enemy.kind) && enemy.target === 'player')) return '정예 접근';
  return '';
}

export function cancelAttack(game) {
  const engaged = game.attackIntent || game.auto.state !== 'off';
  game.attackIntent = null;
  stopAuto(game);
  if (engaged) notify(game, '공격을 멈췄습니다.');
}

export function toggleAuto(game) {
  if (game.auto.state === 'hunting') {
    stopAuto(game, '집중 사냥을 멈췄습니다.');
    return false;
  }
  const area=district(game.player);
  const normal=inRect(game.player,FIELD)||area==='south'||area==='east'||area==='meadow'||
    (forestOpen(game)&&(inRect(game.player,FOREST)||area==='north'));
  if (!normal || [ELITE_AREA,FOREST_BOSS_AREA,HORN_RING,SUN_COURT].some(zone=>inRect(game.player,zone))) {
    notify(game, '일반 사냥터에서 집중 사냥을 켤 수 있습니다.');
    return false;
  }
  const risk = focusRisk(game);
  if (risk) {
    if (game.auto.state === 'paused') game.auto.pause = risk;
    notify(game, '집중 사냥을 시작할 수 없습니다. · ' + risk);
    return false;
  }
  game.attackIntent = null;
  game.auto.state = 'hunting';
  game.auto.pause = '';
  notify(game, '제자리에서 싸우고 가까운 전리품을 챙깁니다.');
  return true;
}

export function nearbyRespawn(game) {
  const range = basicRange(game.player);
  let soonest = Infinity;
  for (const enemy of game.monsters) {
    if (enemy.health > 0 || !(enemy.respawn > 0) || enemy.respawn >= soonest ||
        enemy.kind === 'training' || isBoss(enemy.kind) || !expansionMonsterActive(game,enemy)) continue;
    if (distance(game.player,enemy.home) <= range && clearSight(game.player,enemy.home)) {
      soonest = enemy.respawn;
    }
  }
  return Number.isFinite(soonest) ? Math.ceil(soonest) : null;
}

export function updateFocus(game, retarget = false) {
  const { player } = game;
  const range = basicRange(player);
  const focusRange = Math.max(range + 24, SKILL_REACH[player.classId]);
  // A sweep can land beyond a melee weapon's normal acquisition range.
  const followRange = Math.max(focusRange, 100);
  const trainingNearby = game.training.active && distance(player, PLACES.trainer) < TRAINING_RANGE;
  const hunting = game.auto.state === 'hunting';
  let nearest;
  let nearestDistance = Infinity;
  let currentDistance = Infinity;
  for (const enemy of game.monsters) {
    if (!isTargetable(game, enemy) || enemy.returning ||
        (trainingNearby ? enemy.kind !== 'training' : enemy.kind === 'training') ||
        (hunting && isBoss(enemy.kind))) continue;
    const gap = distance(player, enemy);
    const following = !hunting && !retarget && game.attackIntent === enemy.id;
    if (gap > (following ? followRange : focusRange) || !clearSight(player, enemy)) continue;
    if (following) {
      game.selectedId = enemy.id;
      return enemy;
    }
    if (hunting && enemy.kind === 'echo' && gap <= range) {
      game.selectedId = enemy.id;
      return enemy;
    }
    if (gap < nearestDistance) {
      nearest = enemy;
      nearestDistance = gap;
    }
    if (game.selectedId === enemy.id) currentDistance = gap;
  }
  // Once the target is lost, reacquiring it later must not restart combat.
  if (!retarget) game.attackIntent = null;
  if (currentDistance === Infinity || (currentDistance > range && nearestDistance <= range)) {
    game.selectedId = nearest?.id ?? null;
  }
  return selectedMonster(game);
}

export function manualFieldSkill(game) {
  if (game.fallen || game.revival) return;
  const result = performFieldSkill(game, updateFocus(game));
  if (result) notify(game, result);
}

export function manualSkill(game) {
  if (game.quests.training === 'report') {
    notify(game, '실습 완료 · 훈련관 단에게 보고하고 기술을 배우세요.');
    return;
  }
  if (game.quests.training === 'practice' && (!game.training.active || distance(game.player, PLACES.trainer) >= TRAINING_RANGE)) {
    notify(game, '훈련관 단에게 돌아가 실습을 이어가세요.');
    return;
  }
  const kit = CLASSES[game.player.classId];
  const target = updateFocus(game);
  const before = game.message.id;
  if (performSkill(game, target)) return;
  if (game.message.id !== before) return;
  if (game.quests.training !== 'learned' && !game.training.active) notify(game, '마을 남쪽의 훈련관 단에게서 ' + kit.skill + ' 기술을 배울 수 있습니다.');
  else if (game.player.mana < kit.manaCost) notify(game, resourceSubject(game.player) + ' 부족합니다.');
  else if (game.player.skillCooldown > 0) notify(game, '기술이 다시 준비되는 중입니다.');
  else if (!game.training.active && kit.role === '힐러' && game.player.health >= maxHealth(game.player) - 1) {
    notify(game, '체력이 가득 차 치유 기술을 쓸 필요가 없습니다.');
  }
  else notify(game, '기술을 사용하려면 대상과 거리를 확인하세요.');
}

export function startDodge(game, input = {}) {
  if (game.player.dodgeCooldown > 0) return false;
  const player = game.player;
  const direction = input.x || input.y ? input : player.facing;
  const probe = { x: player.x, y: player.y };
  moveInDirection(probe, direction.x ?? 0, direction.y ?? 0, 0.02, DODGE.speed, forestOpen(game));
  if (distance(probe, player) < 0.1) {
    notify(game, blockedDodgeMessage);
    return false;
  }
  stopAuto(game);
  const dust = { type: 'dodge', x: player.x, y: player.y, life: .28, duration: .28, trail: [] };
  game.dodge = { dust, x: direction.x ?? 0, y: direction.y ?? 0, remaining: DODGE.duration };
  if(inCombat(game))recordLesson(game,'dodge');
  player.dodgeCooldown = DODGE.cooldown;
  if (game.message.text === blockedDodgeMessage) notify(game, '');
  pose(player, 'evade', { x: player.x + direction.x, y: player.y + direction.y }, game.time, 0.26);
  game.effects.push(dust);
  return true;
}

function moveInDirection(player, dx, dy, dt, topSpeed, canEnterForest) {
  const length = Math.hypot(dx, dy);
  if (length === 0) return;
  player.facing = { x: dx / length, y: dy / length };
  const amount = topSpeed * dt;
  const before=player.x,priorY=player.y;
  move(player, player.facing.x * amount, player.facing.y * amount, undefined, canEnterForest);
  // The bridge is wider than the lane between the two houses. If a
  // straight walk catches a corner, slide at walking speed into the lane.
  // Never steer a diagonal, a dash or a player walking into a solid wall.
  if(player.y===priorY && dx===0 && topSpeed<=PLAYER_SPEED &&
      before>=262 && before<=324 && priorY>=88 && priorY<=380){
    const offset=Math.max(275,Math.min(311,before))-before;
    if(offset)move(player,Math.sign(offset)*Math.min(Math.abs(offset),amount),0,undefined,canEnterForest);
  }
  // Slide along the post only when horizontal input is blocked within one
  // body radius of the open lane. Never steer a dodge or override vertical input.
  if(player.x===before && dy===0 && topSpeed<=PLAYER_SPEED &&
     before>=624 && before<=810 && player.y>=434 && player.y<=491) {
    const edge=Math.max(447,Math.min(478,player.y));
    const offset=edge-player.y;
    if(offset)move(player,0,Math.sign(offset)*Math.min(Math.abs(offset),amount),undefined,canEnterForest);
  }
}

function sampleTrail(dust,player) {
  // Sample by travelled distance, including slides along collision edges.
  let last = dust.trail.at(-1) ?? dust;
  let gap = distance(last, player);
  while (gap >= 10) {
    last = { x: last.x + (player.x-last.x)*10/gap, y: last.y + (player.y-last.y)*10/gap };
    dust.trail.push(last);
    gap -= 10;
  }
}

function pauseHunt(game, risk) {
  if (!risk) return false;
  game.auto.state = 'paused';
  game.auto.pause = risk;
  notify(game, '집중 사냥 일시 정지 · ' + risk);
  return true;
}

function updateHunt(game, target) {
  if (game.auto.state !== 'hunting' || pauseHunt(game, focusRisk(game))) return false;
  const player = game.player;
  const drop = nearbyThread(game) || game.drops.find(item => distance(player, item) <= LOOT_RANGE && clearSight(player, item));
  if (drop && collectDrop(game, drop) && pauseHunt(game, focusRisk(game))) return false;
  const kit = CLASSES[player.classId];
  return game.auto.skills && game.quests.training === 'learned' &&
    (kit.role === '힐러' ? player.health < maxHealth(player) * 0.7 : Boolean(target)) &&
    performSkill(game, target, 'auto');
}

function swingAt(game, target, source) {
  if (!basicAttack(game, target, source)) return false;
  const duration = attackInterval(game.player);
  game.swing = { remaining: duration, duration };
  if (target.health === 0) game.attackIntent = null;
  return true;
}

export function requestBasicAttack(game) {
  const target = updateFocus(game, true);
  if (!target || target.kind === 'training') {
    notify(game, '기본 공격을 하려면 적에게 가까이 가세요.');
    return false;
  }
  game.attackIntent = target.id;
  if (distance(game.player, target) > basicRange(game.player)) {
    notify(game, '대상에게 한 걸음 더 가까이 가세요.');
    return false;
  }
  if (game.dodge || game.swing?.remaining > 0) return true;
  return swingAt(game, target, 'manual');
}

function updateSwing(game, target, dt, canAttack) {
  if (game.swing) game.swing.remaining = Math.max(0, game.swing.remaining - dt);
  if (!canAttack || game.swing?.remaining > 0) return;
  if (target && (game.auto.state === 'hunting' || game.attackIntent === target.id)) {
    swingAt(game, target, game.auto.state === 'hunting' ? 'auto' : 'manual');
  }
}

function ageEffects(game, dt) {
  game.effects = game.effects.filter(effect => {
    effect.life-=dt;
    return effect.life>0;
  });
}

export function step(game, dt, input = {}) {
  if (dt <= 0) return;
  // Only effects already on screen have lived through this interval.
  ageEffects(game,dt);
  if (game.revival) {
    game.time += dt;
    game.revival.elapsed += dt;
    if (game.fallen && game.revival.elapsed >= game.revival.arrival) resurrect(game);
    if (game.revival.elapsed >= game.revival.duration) game.revival = null;
    return;
  }
  if (game.fallen) {
    if (game.fallElapsed !== null && game.fallElapsed < REVIVAL.fallDuration) {
      const previous = game.fallElapsed;
      game.fallElapsed = Math.min(REVIVAL.fallDuration, previous + dt);
      if (previous < REVIVAL.fallImpact && game.fallElapsed >= REVIVAL.fallImpact) game.soundEvents.push('fall');
    }
    return;
  }
  const moving = Boolean(game.dodge || input.x || input.y);
  game.movementActive = moving;
  game.time += dt;
  updateCombat(game, dt);
  for(const effect of game.effects)if(effect.flight)trackFlight(effect);
  if (game.fallen) return;
  if (game.dodge) {
    const dash = game.dodge;
    const elapsed = Math.min(dt, dash.remaining);
    // A single blocked frame used to discard up to 29 units of motion.
    const parts = Math.max(1,Math.ceil(elapsed * DODGE.speed));
    const open = forestOpen(game);
    for(let i=0;i<parts;i++){
      moveInDirection(game.player,dash.x,dash.y,elapsed/parts,DODGE.speed,open);
      sampleTrail(dash.dust,game.player);
    }
    dash.remaining -= elapsed;
    if (dash.remaining <= 0) game.dodge = null;
  } else if (input.x || input.y) {
    stopAuto(game);
    const x = input.x ?? 0;
    const y = input.y ?? 0;
    moveInDirection(game.player, x, y, dt, PLAYER_SPEED * Math.min(1, Math.hypot(x, y)), forestOpen(game));
  }
  stepExpansion(game);
  if (checkProvisionGoal(game)) notify(game, '발밑의 돌이 덜컹거린다 · 모아에게 알리기');
  const target = updateFocus(game);
  const castSkill = !moving && !input.modal && updateHunt(game, target);
  updateSwing(game, target, dt, !moving && !input.modal && !castSkill && game.auto.state !== 'paused');
  game.drops = game.drops.filter(drop => (drop.echo && game.quests.restore === 'loot') || (drop.lifetime -= dt) > 0);
}
