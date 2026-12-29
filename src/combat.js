import {contactPhase} from './projectile.js';
import {threadClue,threadReward} from './stitches.js';
import { logLoot } from './loot-log.js';
import { known, lessonById, remaining, firstValues, techniqueValues } from './techniques.js';
import { recordLesson } from './lessons.js';
import { resourceSubject } from './resource.js';
import { enemySound } from './enemy-audio.js';
import { beginSpell, inSpell, interruptSpell } from './enemy-spells.js';
import { district } from './lands.js';
import { roadDistance } from './habitats.js';
import { CLASSES, EAST_MEADOW, PLACES, SPAWN, blocks, clearSight, distance, inRect, move } from './world.js';
import { attackPower, basicAction, basicRange, damageTakenScale, gainXp, maxHealth, maxMana, notify, recoveryRates, respawnCreatureStats } from './state.js';
import { completePractice, huntReady, isPatrolDrop } from './quests.js';
import { checkProvisionGoal, tagProvisionDrop, isProvisionDrop, clothNote } from './provisions.js';
import { impact, pose } from './motion.js';
import { attackMatchup, combatStats, rollStrike, enemyStrike, incomingSpell } from './stats.js';
import { queueHitStop, registerImpact } from './impact.js';
import { showCombatText } from './combat-text.js';
import {hornDefeated,HORN_ID} from './horns.js';
import { rollSetDrop } from './sets.js';
import { STACK_LIMIT, ENEMY_XP, FIRST_SKILL_SOUND, HUNT_GOAL, LOOT_LIFETIME, LOOT_RANGE, MONSTER_RULES, REVIVAL, TRAINING_RANGE } from './rules.js';

import { ITEMS, bagCapacity, bagSlotsUsed, materialStacks, canAddMaterial, gearBonus, grantGear, isEquipped, ownsGear, wearEquippedGear } from './items.js';

import { collectEchoSeed, expansionMonsterActive, isForestMonster, isBoss, onExpansionKill } from './expansion.js';
import { FIELD_SKILLS } from './field-skills.js';

export function addThreat(monster, id, amount) {
  if (amount > 0) monster.threat[id] = (monster.threat[id] ?? 0) + amount;
}

export function threatTarget(monster) {
  if (monster.forced > 0 && monster.threat.player > 0) return 'player';
  const strongest = Object.keys(monster.threat).reduce(
    (best, candidate) => !best || monster.threat[candidate] > monster.threat[best] ? candidate : best, null,
  );
  if (!strongest || !Object.hasOwn(monster.threat, monster.target)) return strongest;
  const currentThreat = monster.threat[monster.target];
  return monster.threat[strongest] > currentThreat * 1.12 ? strongest : monster.target;
}

export function isVisibleEnemy(game, monster) {
  return monster.health > 0 && !monster.returning && expansionMonsterActive(game, monster) &&
    (monster.kind !== 'training' || game.training.active);
}

export function isTargetable(game, monster) {
  return isVisibleEnemy(game, monster) && (!isForestMonster(monster.kind) || game.player.y < 0);
}

export function selectedMonster(game) {
  return game.monsters.find(monster => monster.id === game.selectedId && isTargetable(game, monster));
}

function face(entity, target) {
  const length = distance(entity, target);
  if (length > 1) entity.facing = { x: (target.x - entity.x) / length, y: (target.y - entity.y) / length };
}

function effect(game, type, origin, target, time = 0.35, delay = 0) {
  const visual={ type, x: origin.x, y: origin.y, tx: target.x, ty: target.y, life: time + delay, duration: time };
  if((type==='projectile' || type==='slash') && origin===game.player)visual.role=origin.classId;
  game.effects.push(visual);
  return visual;
}

export function rollGearDrop(monster, random = Math.random) {
  if (monster.kind === 'elite') return random() < 0.35 ? 'horn-clasp' : undefined;
  if (monster.kind === 'forestboss') {
    const roll=random();
    if(roll<.32)return 'keeper-shell';
    // A separate, non-overlapping 14% window lets players finish the set after the seven seals.
    return roll>=.5?rollSetDrop(monster,random,roll-.5):undefined;
  }
  if (monster.kind === 'moss' || monster.kind === 'briar') {
    const roll=random();
    if(roll<.18)return 'moss-grips';
    return rollSetDrop(monster,random,roll-.18);
  }
  if (['wolf', 'boar'].includes(monster.kind) && (inRect(monster.home, EAST_MEADOW) || district(monster.home)==='east')) {
    return random() < 0.18 ? 'spring-bracers' : undefined;
  }
}

function strike(game, monster, damage, source, skill = false, periodic = false) {
  const match = attackMatchup(game.player,monster);
  if (!periodic && match.chance<1 && (game.accuracyRandom?.() ?? Math.random())>=match.chance) {
    addThreat(monster,'player',1);
    monster.target=threatTarget(monster);
    game.player.lastHit=3;
    showCombatText(game,monster,0,'miss','miss');
    return false;
  }
  // Normalize burst against ordinary mobs for the faster weapon kits.
  const burst=skill && !isBoss(monster.kind) ? ({rogue:.58,hunter:.78}[game.player.classId]??1) : 1;
  damage=Math.max(1,Math.round(damage*match.scale*burst));
  const hit = periodic ? { damage } : rollStrike(damage, combatStats(game.player), game.combatRandom?.());
  const actualDamage = Math.min(monster.health, hit.damage);
  monster.health -= actualDamage;
  if (!periodic && actualDamage > 0) {
    const travel = !skill && basicAction(game.player).effect === 'projectile' ? .16 * contactPhase : 0;
    queueHitStop(game, hit.outcome, skill, monster.health <= 0, travel);
  }
  impact(monster, game.player, game.time);
  showCombatText(game, monster, actualDamage, skill ? 'skill' : 'hit', hit.outcome);
  addThreat(monster, 'player', actualDamage);
  monster.target = threatTarget(monster);
  const player = game.player;
  player.lastHit = 3;
  if (monster.health > 0) return true;

  monster.casting = null;
  monster.spellWait = 0;
  monster.respawn = MONSTER_RULES[monster.kind].respawn;
  monster.moving = false;
  monster.roamTarget = null;
  monster.returning = false;
  monster.threat = {};
  monster.target = null;
  monster.forced = 0;
  monster.cooldown = 0;
  monster.windup = 0;
  const ordinary = monster.kind === 'wolf' || monster.kind === 'boar';
  player.kills++;
  recordLesson(game,'kill',monster);
  if (source === 'auto') player.autoKills++;
  else player.manualKills++;
  const questHunt = ordinary && game.quests.hunt === 'hunt';
  const beforeLevel = player.level;
  const xp = ENEMY_XP[monster.kind];
  const questUpdate = hornDefeated(game,monster)||onExpansionKill(game, monster);
  gainXp(game, xp);
  notify(game, questUpdate || monster.name + ' 처치 · 경험치 +' + xp + (beforeLevel < player.level ? ' · 레벨 ' + player.level : ''));
  if (questHunt) game.quests.huntKills = Math.min(HUNT_GOAL, game.quests.huntKills + 1);
  game.drops.push({
    id: monster.id + '-' + player.kills,
    x: monster.x,
    y: monster.y,
    coins: isBoss(monster.kind) ? 7 : ordinary ? 2 : 5,
    charm: player.kills === 3,
    kind: monster.kind,
    facing: monster.facing.x,
    questHunt,
    echo: monster.kind === 'echo',
    gear: rollGearDrop(monster),
    provision: tagProvisionDrop(game, monster.kind),
    lifetime: LOOT_LIFETIME,
  });
  game.revision++;
  return true;
}

export function basicAttack(game, monster, source = 'manual') {
  const player = game.player;
  if (!monster || !isTargetable(game, monster) || monster.kind === 'training' ||
      distance(player, monster) > basicRange(player)) return false;
  const attack = basicAction(player);
  pose(player, attack.effect === 'projectile' ? 'release' : 'slash', monster, game.time);
  const flight = attack.effect === 'projectile' ? 0.16 : 0;
  const attackVisual=effect(game, attack.effect, player, monster, flight || 0.35);
  game.soundEvents.push(attack.sound);
  if (strike(game, monster, attackPower(player), source)) {
    const delay=flight*contactPhase;
    monster.impact.time+=delay;
    const spark=effect(game, 'weapon-impact', player, monster, 0.24, delay);
    if(delay && monster.health<=0)spark.fallingId=game.drops.at(-1)?.id;
    else if(delay)spark.flight={target:monster,bolt:attackVisual};
  } else if(!flight)attackVisual.missed=true;
  return true;
}

export function applyHeal(game, target, amount) {
  const holder = target === 'trainer' ? game.training : game.player;
  const maximum = target === 'trainer' ? 75 : maxHealth(game.player);
  const healed = Math.max(0, Math.min(amount, maximum - holder.health));
  holder.health += healed;
  if (healed === 0) return 0;
  for (const monster of game.monsters) {
    if (monster.health > 0 && Object.hasOwn(monster.threat, target)) {
      addThreat(monster, 'player', healed * 0.8);
      monster.target = threatTarget(monster);
    }
  }
  const destination = target === 'trainer' ? PLACES.trainer : game.player;
  effect(game, 'heal', destination, destination, 0.65);
  showCombatText(game, destination, healed, 'heal');
  if (target === 'trainer' && game.training.active) completePractice(game);
  return healed;
}

// A skill only arms the normal swing loop. Never enable hunting or looting.
function followAttack(game, victims) {
  if (!victims.length || game.auto.state !== 'off') return;
  let target;
  for (const enemy of victims) {
    if (enemy.kind === 'training' || !isTargetable(game, enemy) || !clearSight(game.player, enemy)) continue;
    if (!target || distance(game.player, enemy) < distance(game.player, target)) target = enemy;
    if (enemy.id === game.selectedId) {
      target = enemy;
      break;
    }
  }
  game.attackIntent = target?.id ?? null;
  if (!target) return;
  game.selectedId = target.id;
  const duration = game.player.pose.duration;
  if (!(game.swing?.remaining >= duration)) game.swing = { remaining:duration, duration };
}

export function performSkill(game, monster, source = 'manual') {
  const player = game.player;
  const kit = CLASSES[player.classId];
  const values=firstValues(player);
  const wasFighting=inCombat(game);
  const practicing = game.training.active && distance(player, PLACES.trainer) < TRAINING_RANGE;
  if ((game.quests.training !== 'learned' && !practicing) || player.skillCooldown > 0 || player.mana < kit.manaCost) return false;
  const target = monster && isTargetable(game, monster) ? monster : null;
  const onGolem = target?.kind === 'training' && practicing;
  const skillEffect = FIRST_SKILL_SOUND[player.classId];
  if (player.classId === 'hunter' && !isEquipped(player, 'weapon')) {
    if (source === 'manual') notify(game, '발목 사격을 사용하려면 활을 장착하세요.');
    return false;
  }

  let victims = [];
  let landed = true;
  switch (player.classId) {
    case 'knight':
      if (!target || distance(player, target) > 132) return false;
      target.threat.player = Math.max(1, ...Object.values(target.threat)) + 1;
      victims = [target];
      target.forced = values.seconds;
      target.target = 'player';
      pose(player, 'shield', target, game.time, 0.46);
      effect(game, skillEffect, player, target, 0.6);
      if (onGolem) completePractice(game);
      break;
    case 'beast': {
      const targets = game.monsters.filter(enemy => isTargetable(game, enemy) && distance(player, enemy) <= 108 && clearSight(player,enemy));
      if (targets.length === 0) return false;
      victims = targets;
      for (const enemy of targets) {
        addThreat(enemy, 'player', values.threat);
        enemy.target = threatTarget(enemy);
        if (enemy.kind === 'training' && practicing) completePractice(game);
      }
      pose(player, 'shield', targets[0], game.time, 0.46);
      effect(game, skillEffect, player, player, 0.68);
      break;
    }
    case 'priest':
    case 'herbalist': {
      const receiver = practicing && distance(player, PLACES.trainer) <= 82 ? 'trainer' : 'player';
      if (receiver === 'player' && player.health >= maxHealth(player) - 1) return false;
      const recipient = receiver === 'trainer' ? PLACES.trainer : player;
      pose(player, 'cast', recipient, game.time, 0.43);
      effect(game, skillEffect, player, recipient, player.classId === 'priest' ? 0.85 : 0.77);
      if (player.classId === 'priest') applyHeal(game, receiver, values.heal);
      else game.healing.push({ target: receiver, ticks: 4, next: 0.35, amount:Math.floor(values.heal/4), extra:values.heal%4 });
      break;
    }
    case 'rogue': {
      if (!target || distance(player, target) > 72) return false;
      victims = [target];
      const length = Math.max(1, distance(player, target));
      const position = ((player.x - target.x) * target.facing.x + (player.y - target.y) * target.facing.y) / length;
      if (onGolem && position > 0.25) {
        notify(game, '골렘의 측면이나 등 쪽으로 돌아가세요.');
        return false;
      }
      pose(player, 'slash', target, game.time, 0.42);
      effect(game, skillEffect, player, target, 0.44);
      if (onGolem) completePractice(game);
      else if (target.kind !== 'training') landed = strike(game, target, position <= 0.25 ? values.flank : values.damage, source, true);
      break;
    }
    case 'hunter':
      if (!target || distance(player, target) > 222) return false;
      victims = [target];
      pose(player, 'release', target, game.time, 0.38);
      effect(game, skillEffect, player, target, 0.65);
      if (onGolem) completePractice(game);
      else if (target.kind !== 'training') {
        landed = strike(game, target, values.damage, source, true);
        if (landed) target.slow = values.slow;
      }
      break;
  }
  if (source === 'manual' && !practicing) followAttack(game, victims);
  if(landed && ['beast','hunter','knight','rogue'].includes(player.classId)){
    const interrupted=victims.filter(interruptSpell);
    for(const caster of interrupted)showCombatText(game,caster,0,'interrupt','interrupt');
    if(interrupted.length){
      const whom=interrupted.length===1?interrupted[0].name:interrupted.length+'마리';
      notify(game, kit.skill+' · '+whom+' 시전 차단');
      game.soundEvents.push('shield');
    }
  }
  game.soundEvents.push(skillEffect);
  if(source==='manual' && !practicing && (wasFighting || inCombat(game) || (target && kit.role!=='힐러')))recordLesson(game,'skill');
  player.mana -= kit.manaCost;
  player.skillCooldown = game.quests.training === 'report' ? 0 : kit.cooldown;
  return true;
}

export function performFieldSkill(game, target) {
  const player = game.player;
  const { classId } = player;
  const skill = FIELD_SKILLS[classId];
  const wasFighting=inCombat(game);
  if (!game.quests.secondSkill) return '겹빛 숲의 솔에게서 두 번째 직업 기술을 배울 수 있습니다.';
  if (player.secondCooldown > 0) return skill.name + ' 재사용 대기 중';
  if (player.mana < skill.mana) return resourceSubject(game.player) + ' 부족합니다.';
  const power = gearBonus(player, 'skill');
  const skillEffect = FIRST_SKILL_SOUND[classId];
  const valid = monster => monster && monster.kind !== 'training' && isTargetable(game, monster);
  let aim = player;
  const victims = [];

  if (classId === 'knight') {
    game.guarding = { reduction: 0.35, until: game.time + 5 };
  } else if (classId === 'priest') {
    game.guarding = { reduction: 0.22, until: game.time + 5 };
    applyHeal(game, 'player', 19 + power);
  } else if (classId === 'herbalist') {
    if (player.health >= maxHealth(player)) return '체력이 가득 찼습니다.';
    game.healing.push({ next: 1, ticks: 4, target: 'player', amount: 9 + Math.floor(power / 2) });
  } else if (classId === 'beast') {
    const nearby = game.monsters.filter(enemy => valid(enemy) && distance(player, enemy) <= 97);
    if (!nearby.length) return '적에게 더 가까이 다가가세요.';
    for (const enemy of nearby) {
      victims.push(enemy);
      addThreat(enemy, 'player', 25);
      strike(game, enemy, 10 + Math.floor(attackPower(player) / 2) + power, 'manual', true);
    }
  } else {
    const hunter = classId === 'hunter';
    if (hunter && !isEquipped(player, 'weapon')) return '가지 사이 사격에는 활이 필요합니다.';
    if (!valid(target) || distance(player, target) > (hunter ? 208 : 72)) return '기술 사거리 안에 적을 조준하세요.';
    aim = target;
    victims.push(target);
    const landed = strike(game, target, attackPower(player) + (hunter ? 8 : 5) + power, 'manual', true);
    if (hunter && landed) {
      const bounce = game.monsters.find(enemy => enemy !== target && valid(enemy) && distance(aim, enemy) <= 95);
      if (bounce) {
        victims.push(bounce);
        strike(game, bounce, 8 + power + Math.floor(attackPower(player) / 2), 'manual', true);
        effect(game, 'projectile', aim, bounce, 0.32);
      }
    } else if (landed && target.health > 0) {
      game.bleeding.push({ target, next: 1, ticks: 3, amount: 5 + Math.floor(power / 2) });
    }
  }

  if(wasFighting || inCombat(game) || ['hunter','rogue','beast'].includes(classId))recordLesson(game,'skill');
  player.mana -= skill.mana;
  player.secondCooldown = skill.cooldown;
  pose(player, aim === player ? 'cast' : classId === 'hunter' ? 'release' : 'slash', aim, game.time, 0.42);
  followAttack(game, victims);
  effect(game, skillEffect, player, aim, 0.63);
  game.soundEvents.push(skillEffect);
  game.revision++;
  return '';
}

const interruptReach=190;

export function interruptTarget(game,preferred=selectedMonster(game)) {
  let closest, best=interruptReach;
  for(const m of game.monsters) {
    if(!m.casting || m.kind==='training' || !isTargetable(game,m))continue;
    const gap=distance(m,game.player);
    if(gap>interruptReach || !clearSight(game.player,m))continue;
    if(m===preferred)return m;
    if(gap<=best){closest=m;best=gap;}
  }
  return closest;
}

// Success commits cost and cooldown once, after all targeting checks.
export function useTechnique(game,id,target) {
  const player=game.player;
  const spec=lessonById(id);
  const reject=text=>{ notify(game,text); return false; };
  if(game.fallen || game.revival)return false;
  if(!spec || !known(game,id))return reject('아직 배우지 않은 기술입니다.');
  if(remaining(player,id)>0)return reject('기술이 다시 준비되는 중입니다.');
  if(player.mana<spec.cost)return reject(resourceSubject(player)+' 부족합니다.');
  const valid=m=>m && m.kind!=='training' && isTargetable(game,m);
  const ranged=CLASSES[player.classId].range>=100;
  const reach=ranged?210:83;
  const unit=['opener','snare','cut','drain','sting','finish','ripple'].includes(id);
  if(id==='cut'){
    target=interruptTarget(game,target);
    if(!target)return reject('차단할 수 있는 시전자가 없습니다.');
  }
  if(unit) {
    if(!valid(target) || !game.monsters.includes(target))return reject('먼저 적을 조준하세요.');
    if(distance(player,target)>(id==='cut'?interruptReach:reach))return reject('대상에게 조금 더 가까이 가세요.');
    if(!clearSight(player,target))return reject('장애물이 가로막고 있습니다.');
    if(player.classId==='hunter' && id!=='cut' && !isEquipped(player,'weapon'))return reject('활을 장착하세요.');
  }
  const values=techniqueValues(player,id,attackPower(player),maxHealth(player),maxMana(player));
  const wasFighting=inCombat(game);
  const offensive=unit || id==='sweep';
  const victims = [];
  const hit=(m,amount)=>{
    victims.push(m);
    return strike(game,m,amount,'manual',true);
  };
  let fx=ranged?'skill-snare':'skill-ambush';
  const aim=unit?target:player;
  switch(id) {
    case 'opener':
      hit(target,values.damage);
      fx=FIRST_SKILL_SOUND[player.classId];
      break;
    case 'breath':
      if(player.health>=maxHealth(player))return reject('생명력이 가득 찼습니다.');
      applyHeal(game,'player',values.heal);
      fx='skill-grace';
      break;
    case 'sweep': {
      const targets=game.monsters.filter(m=>valid(m) && distance(m,player)<=100 && clearSight(player,m))
        .sort((a,b)=>distance(a,player)-distance(b,player)).slice(0,values.targets);
      if(!targets.length)return reject('가까운 적이 없습니다.');
      for(const m of targets)hit(m,values.damage);
      fx='skill-roar';
      break;
    }
    case 'snare':
      if(hit(target,values.damage) && target.health>0)target.slow=Math.max(target.slow??0,3);
      fx='skill-snare';
      break;
    case 'ward':
      if(game.guarding?.until>game.time && game.guarding.reduction>=values.percent/100)
        return reject('이미 더 강한 방어 효과가 있습니다.');
      game.guarding={reduction:values.percent/100,until:game.time+4};
      fx='skill-guard';
      break;
    case 'cut':
      if(!interruptSpell(target))return reject('적이 주문을 시전할 때 사용하세요.');
      showCombatText(game,target,0,'interrupt','interrupt');
      notify(game,target.name+' 시전 차단');
      fx='skill-guard';
      break;
    case 'drain': {
      const hp=target.health;
      hit(target,values.damage);
      applyHeal(game,'player',Math.round((hp-target.health)*.3));
      break;
    }
    case 'step':
      if(player.dodgeCooldown<=0)return reject('이미 회피가 준비됐습니다.');
      player.dodgeCooldown=0;
      fx='skill-salve';
      break;
    case 'sting':
      if(hit(target,values.damage) && target.health>0)game.bleeding.push({target,next:1,ticks:3,amount:values.tick});
      break;
    case 'spring':
      if(player.mana>=maxMana(player))return reject(resourceSubject(player)+' 가득 찼습니다.');
      game.refreshment={next:1,ticks:4,amount:values.restore};
      fx='skill-salve';
      break;
    case 'finish':
      hit(target,target.health<=target.hp*.35?values.execute:values.damage);
      break;
    case 'ripple': {
      const other=game.monsters.filter(m=>m!==target && valid(m) && distance(m,target)<=96 && clearSight(target,m))
        .sort((a,b)=>distance(a,target)-distance(b,target))[0];
      if(hit(target,values.damage) && other) {
        hit(other,values.bounce);
        effect(game,'projectile',target,other,.3);
      }
      break;
    }
    case 'sanctuary':
      if(player.health>=maxHealth(player))return reject('생명력이 가득 찼습니다.');
      game.healing.push({target:'player',next:2,interval:2,ticks:3,amount:values.tick});
      fx='skill-grace';
      break;
    default: return false;
  }
  player.mana-=spec.cost;
  player.techCooldowns[id]=spec.cooldown;
  player.techLock=.8;
  pose(player,unit?(ranged?'release':'slash'):'cast',aim,game.time,.4);
  followAttack(game, victims);
  effect(game,fx,player,aim,.55);
  game.soundEvents.push(fx);
  if(wasFighting || offensive)recordLesson(game,'skill');
  game.revision++;
  return true;
}

export function lootMaterial(kind) {
  return ({ wolf: 'wolf', boar: 'boar', elite: 'elite', moss: 'moss-fiber', briar: 'briar-scale', forestboss: 'dusk-shard' })[kind] ?? 'scrap';
}

function dropGear(player, drop) {
  return [drop.charm && 'charm', drop.gear].filter(key => ITEMS[key]?.gearSlot && !ownsGear(player, key));
}

export function canCollectDrop(player, drop) {
  return drop.echo || canAddMaterial(player, lootMaterial(drop.kind), dropGear(player, drop).length);
}

export function dropSpaceMessage(player, drop) {
  const stacks = materialStacks(player);
  const matched = stacks.some(stack => stack.kind === lootMaterial(drop.kind) && stack.count < STACK_LIMIT);
  const needed = Number(!matched) + dropGear(player,drop).length;
  const empty = Math.max(0, bagCapacity(player) - bagSlotsUsed(player));
  return '가방 빈칸 ' + needed + '개 필요 · 현재 ' + empty + '개 · 장비나 전리품을 정리하세요.';
}

export function collectDrop(game, drop) {
  if (!drop || distance(game.player, drop) > LOOT_RANGE || !canCollectDrop(game.player, drop)) return false;
  const index = game.drops.indexOf(drop);
  if (index < 0) return false;
  if (drop.echo) {
    if (!collectEchoSeed(game)) return false;
    logLoot(game,[['thread',1]]);
    game.drops.splice(index, 1);
    effect(game, 'loot', drop, drop, 0.36);
    return true;
  }
  game.drops.splice(index, 1);
  const gear = dropGear(game.player, drop).filter(key => grantGear(game.player, key));
  game.player.materials.push(lootMaterial(drop.kind));
  game.player.scraps = game.player.materials.length;
  game.player.coins += drop.coins;
  logLoot(game,[[lootMaterial(drop.kind),1],...gear.map(key=>[key,1]),['coin',drop.coins]]);
  const patrol = isPatrolDrop(game, drop);
  const supply = isProvisionDrop(game,drop);
  const provision = checkProvisionGoal(game, drop);
  const supplyText = supply && (clothNote(game) || (provision
    ? '보급 재료를 확보했습니다. 마을에서 의뢰를 보고하세요.'
    : '보급 재료 수집 · '+game.quests.provisionLoot+' / 8'));
  if (patrol) logLoot(game,[['stitch',++game.quests.huntLoot]]);
  const bonus=patrol && threadReward(game.quests.huntLoot);
  if(bonus)gainXp(game,bonus);
  const clue=patrol && threadClue(game.quests.huntLoot,game.quests.askedNaru);
  const reward=bonus?' · 경험치 +'+bonus:'';
  game.soundEvents.push('loot');
  effect(game, 'loot', drop, drop, 0.28);
  notify(game, supplyText || (patrol && huntReady(game) ? '순찰 완료 · 장작을 다 모았다. 모아에게 돌아가자.'+reward :
    patrol ? '장작 회수 ' + game.quests.huntLoot + ' / ' + HUNT_GOAL + ' · ' + (clue || '동전 ' + drop.coins + '개')+reward :
    gear.length ? gear.map(key => ITEMS[key].name).join(', ') + ' 획득 · 동전 ' + drop.coins + '개' : '시체 조사 · 동전 ' + drop.coins + '개'));
  game.revision++;
  return true;
}

export function defeat(game) {
  const player = game.player;
  if (game.fallen) return false;
  game.fallen = true;
  game.fallElapsed = 0;
  game.movementActive = false;
  game.deathWear = wearEquippedGear(player);
  player.health = 0;
  player.lastHit = 0;
  game.swing = null;
  game.attackIntent = null;
  game.dodge = null;
  player.pose = null;
  player.impact = null;
  game.selectedId = null;
  game.auto.state = 'off';
  game.auto.pause = '';
  for (const monster of game.monsters) {
    delete monster.threat.player;
    monster.target = null;
    monster.forced = 0;
    monster.windup = 0;
    monster.casting = null;
    monster.returning = monster.health > 0 && monster.kind !== 'training';
  }
  game.healing = [];
  game.guarding = null;
  game.refreshment = null;
  game.bleeding = [];
  game.revision++;
  return true;
}

export function beginRevival(game, reducedMotion = false) {
  if (!game.fallen || game.revival || (game.fallElapsed !== null && game.fallElapsed < REVIVAL.fallDuration)) return false;
  const timing = reducedMotion ? REVIVAL.reduced : REVIVAL.normal;
  game.revival = { ...timing, elapsed: 0, reducedMotion };
  game.soundEvents.push(reducedMotion ? 'revive-short' : 'revive');
  return true;
}

export function resurrect(game) {
  if (!game.fallen) return false;
  const player = game.player;
  Object.assign(player, SPAWN, { health: maxHealth(player), mana: maxMana(player), skillCooldown: 0, secondCooldown: 0, techCooldowns:{}, techLock:0, dodgeCooldown: 0 });
  game.fallen = false;
  game.fallElapsed = null;
  game.deathWear = {};
  notify(game, '우물가 마을에서 부활했습니다. 작업장 앞 대장간에서 내구도를 수리할 수 있습니다.');
  game.revision++;
  return true;
}

export function inCombat(game) {
  return game.player.lastHit > 0 ||
    game.monsters.some(monster => monster.kind !== 'training' && monster.health > 0 && monster.target === 'player');
}

function startReturn(game, monster) {
  monster.casting = null;
  monster.spellWait = 0;
  monster.threat = {};
  monster.target = null;
  monster.windup = 0;
  monster.cooldown = 0;
  monster.forced = 0;
  monster.slow = 0;
  monster.health = monster.hp;
  monster.returning = true;
  monster.blockedFor = 0;
  monster.roamTarget = null;
  if (game.selectedId === monster.id || game.attackIntent === monster.id) {
    notify(game, monster.name + ' 귀환 · 체력을 회복하고 원래 자리로 돌아갑니다.');
  }
  if (game.selectedId === monster.id) game.selectedId = null;
  if (game.attackIntent === monster.id) game.attackIntent = null;
}

function walkCreature(monster, target, speed, dt) {
  const remaining = distance(monster, target);
  if (remaining <= 2) return false;
  face(monster, target);
  const amount = Math.min(remaining, speed * dt);
  const { x, y } = monster;
  move(monster, monster.facing.x * amount, monster.facing.y * amount, isBoss(monster.kind) ? 15 : 10);
  monster.moving = x !== monster.x || y !== monster.y;
  return monster.moving;
}

function roam(monster, rule, dt) {
  if (monster.returning) {
    if (distance(monster, monster.home) > 2) {
      const moved = walkCreature(monster, monster.home, monster.speed, dt);
      monster.blockedFor = moved ? 0 : monster.blockedFor + dt;
      if (monster.blockedFor < 1.4) return;
    }
    Object.assign(monster, monster.home, { returning: false, blockedFor: 0, roamWait: rule.pause });
    return;
  }
  if (monster.roamWait > 0) {
    monster.roamWait -= dt;
    return;
  }
  if (!monster.roamTarget) {
    monster.roamStep++;
    const angle = monster.roamStep * 2.4;
    const strength = (monster.roamStep % 2 === 0 ? 0.69 : 1) * (monster.habitat ? .56 : 1);
    const point = {
      x: monster.home.x + Math.cos(angle) * rule.wander * strength,
      y: monster.home.y + Math.sin(angle) * rule.wander * strength,
    };
    if (blocks(point, 12) || roadDistance(point,67) < 67) {
      monster.roamWait = rule.pause;
      return;
    }
    monster.roamTarget = point;
  }
  if (!walkCreature(monster, monster.roamTarget, rule.roamSpeed, dt)) {
    monster.roamTarget = null;
    monster.roamWait = rule.pause + (monster.roamStep % 3) * 0.28;
  }
}

export function updateCombat(game, dt) {
  const player = game.player;
  player.skillCooldown = Math.max(0, player.skillCooldown - dt);
  player.techLock=Math.max(0,player.techLock-dt);
  for(const id in player.techCooldowns) {
    player.techCooldowns[id]-=dt;
    if(player.techCooldowns[id]<=0)delete player.techCooldowns[id];
  }
  const refresh=game.refreshment;
  if(refresh && (refresh.next-=dt)<=0) {
    player.mana=Math.min(maxMana(player),player.mana+refresh.amount);
    refresh.next+=1;
    if(--refresh.ticks<=0)game.refreshment=null;
  }
  player.secondCooldown = Math.max(0, player.secondCooldown - dt);
  player.dodgeCooldown = Math.max(0, player.dodgeCooldown - dt);
  player.lastHit = Math.max(0, player.lastHit - dt);
  if(game.quests.hornPeace>0)game.quests.hornPeace=Math.max(0,game.quests.hornPeace-dt);

  for (const recovery of game.healing) {
    recovery.next -= dt;
    if (recovery.next <= 0 && recovery.ticks > 0) {
      const extra=recovery.extra>0?1:0;
      if(extra)recovery.extra--;
      applyHeal(game, recovery.target, (recovery.amount ?? 7)+extra);
      recovery.ticks--;
      recovery.next += recovery.interval ?? 0.8;
    }
  }
  game.healing = game.healing.filter(recovery => recovery.ticks > 0);

  for (const bleed of game.bleeding) {
    bleed.next -= dt;
    if (bleed.next <= 0 && bleed.ticks > 0 && isTargetable(game, bleed.target)) {
      strike(game, bleed.target, bleed.amount, 'manual', true, true);
      bleed.next += 1;
      bleed.ticks--;
    }
  }
  game.bleeding = game.bleeding.filter(bleed => bleed.ticks > 0 && isTargetable(game, bleed.target));
  if (game.guarding?.until <= game.time) game.guarding = null;
  const damageScale = damageTakenScale(player) * (1 - (game.guarding?.reduction ?? 0));
  for (const monster of game.monsters) {
    if (monster.kind === 'training' || !expansionMonsterActive(game, monster)) continue;
    const rule = MONSTER_RULES[monster.kind];
    monster.moving = false;
    if (monster.health <= 0) {
      monster.respawn -= dt;
      if (monster.respawn <= 0) {
        Object.assign(monster, monster.home, {
          ...respawnCreatureStats(monster), respawn: 0, slow: 0, returning: false, blockedFor: 0, roamWait: rule.pause,
        });
        game.revision++;
      }
      continue;
    }

    if (!monster.target && !monster.returning && (Math.abs(player.x-monster.x)>1150||Math.abs(player.y-monster.y)>950)) continue;
    monster.spellWait = Math.max(0, (monster.spellWait||0)-dt);
    monster.cooldown = Math.max(0, monster.cooldown - dt);
    monster.forced = Math.max(0, monster.forced - dt);
    monster.slow = Math.max(0, monster.slow - dt);
    const range = distance(monster, player);
    const elite = isBoss(monster.kind);
    const overLeash = (isForestMonster(monster.kind) && player.y >= 0) || distance(monster.home, player) > rule.leash || distance(monster.home, monster) > rule.leash;
    if (overLeash && monster.target) startReturn(game, monster);
    if (!(monster.id===HORN_ID && (game.quests.hornPeace>0||['listen','answer'].includes(game.quests.horn))) && !monster.returning && !overLeash && range <= rule.notice && (range<32 || roadDistance(player,38)>37 || monster.target)) addThreat(monster, 'player', Math.max(0, 1 - (monster.threat.player ?? 0)));
    monster.target = threatTarget(monster);

    if (monster.target === 'player') {
      player.lastHit = Math.max(player.lastHit, 0.4);
      if(monster.spell && !monster.casting && beginSpell(game,monster,range)){
        face(monster,player);
        pose(monster,'brace',player,game.time,monster.casting.cast);
        notify(game, monster.casting.name+' · '+monster.casting.hint);
        continue;
      }
      if(monster.casting){
        const c=monster.casting;
        c.remaining-=dt;
        if(c.remaining>0)continue;
        monster.casting=null;
        monster.spellWait=c.recovery;
        monster.cooldown=1;
        game.soundEvents.push(c.sound);
        effect(game,c.key==='bloom'?'skill-salve':c.key==='crack'?'skill-roar':'skill-snare',c,c,.62);
        if(c.key==='bloom'){
          for(const ally of game.monsters){
            if(ally.pack!==monster.pack||ally.health<=0||ally.returning||!inSpell(c,ally))continue;
            const amount=Math.min(ally.hp-ally.health,Math.round(ally.hp*.28));
            if(amount>0){ally.health+=amount;showCombatText(game,ally,amount,'heal');}
          }
        }else if(inSpell(c,player)){
          const damage=Math.min(player.health, incomingSpell(monster.damage*c.power,
            combatStats(player), game.guarding?.reduction, game.combatRandom?.()));
          if (!damage) {
            showCombatText(game,player,0,'resist','resist');
            continue;
          }
          player.health-=damage;
          player.lastHit=3;
          impact(player,monster,game.time);
          registerImpact(game, 'spell');
          showCombatText(game,player,damage,'hurt');
          game.soundEvents.push('hurt');
          if(player.health<=0){defeat(game);return;}
        }else notify(game,c.name+' 회피');
        continue;
      }
      if (monster.windup > 0) {
        monster.windup -= dt;
        if (monster.windup > 0) continue;
        pose(monster, 'lunge', null, game.time, elite ? 0.43 : 0.32);
        const sound=enemySound(monster.kind);
        if(sound)game.soundEvents.push(sound);
        const forward = (player.x - monster.x) * monster.facing.x + (player.y - monster.y) * monster.facing.y;
        if (range <= (elite ? 82 : 53) && forward >= -8) {
          const hit = enemyStrike(monster.damage, elite, game.combatRandom?.());
          const received = Math.min(player.health, hit.damage * damageScale);
          player.health -= received;
          showCombatText(game, player, received, 'hurt', hit.outcome);
          player.lastHit = 3;
          impact(player, monster, game.time);
          if (received > 0 && (hit.outcome || elite)) registerImpact(game, hit.outcome || 'boss');
          effect(game, 'impact', monster, player);
          if (player.health <= 0) {
            defeat(game);
            return;
          }
          game.soundEvents.push('hurt');
        } else {
          showCombatText(game, player, 0, 'evade', 'evade');
        }
        monster.cooldown = elite ? 1.5 : 0.9;
        continue;
      }
      face(monster, player);
      if (range > (elite ? 52 : 34)) {
        const speed = monster.speed * (monster.slow > 0 ? 0.48 : 1);
        walkCreature(monster, player, speed, dt);
        const progress = range - distance(monster, player);
        monster.blockedFor = progress >= speed * dt * 0.2 ? 0 : monster.blockedFor + dt;
        if (monster.blockedFor >= 1) startReturn(game, monster);
      } else {
        monster.blockedFor = 0;
        if (monster.cooldown === 0) {
          monster.windup = elite ? 0.88 : 0.43;
          pose(monster, 'brace', player, game.time, monster.windup);
        }
      }
    } else {
      roam(monster, rule, dt);
    }
  }

  if (!inCombat(game)) {
    const rate = recoveryRates(player);
    player.health = Math.min(maxHealth(player), player.health + rate.health * dt);
    player.mana = Math.min(maxMana(player), player.mana + rate.mana * dt);
  }
}
