import {apiaryObjective,apiarySite,apiaryDialogue,performApiary} from './apiary.js';
import {patrolVisit} from './stitches.js';
import { patrolGround, roadDistance } from './habitats.js';
import { acceptLesson, activeLesson, finishLesson, lessonAction, lessonObjective, lessonPoint, lessonTarget, nextLesson } from './lessons.js';
import { catalogue } from './techniques.js';
import { resourceName } from './resource.js';
import {hornStage,hornSite,hornObjective,hornDialogue,performHorn,HORN_ID} from './horns.js';
import { voices, wellStory, patrolReportFor } from './chronicle.js';
import { detour } from './trail.js';
import { CLASSES, EAST_MEADOW, FOREST_PASS, INTERACTION_RANGE, PLACES, distance } from './world.js';
import { activatePractice, basicRange, gainXp, maxHealth, maxMana, notify } from './state.js';
import { escortSupply, advanceProvision, currentProvision, provisionDialogue, provisionObjective, provisionPlace, provisionPoint, tagProvisionDrop } from './provisions.js';
import { HUNT_GOAL, HUNT_REWARD, LOOT_RANGE, QUEST_XP, TRAINING_RANGE } from './rules.js';

import { valleyRoute, WORKSHOP_STEP } from './valley-route.js';
import { traceSite, expansionObjective, expansionPlace, isForestMonster, performExpansion, revealRestoration } from './expansion.js';

const mainQuest = { type: 'main', label: '메인 퀘스트' };
const tutorialQuest = { type: 'tutorial', label: '튜토리얼' };

export function questCategory(id) {
  if(id==='lesson')return {type:'side',label:'기술 수련'};
  if(id==='apiary'||id==='horn')return {type:'side',label:'선택 의뢰'};
  if (['well', 'restore', 'forest'].includes(id)) return mainQuest;
  if (['hunt', 'training', 'provision', 'forge'].includes(id)) return tutorialQuest;
  return null;
}

const practiceReview = {
  knight:'방패를 한 번 두드리니까 저 녀석이 저한테는 눈길도 안 주네요.',
  beast:'어휴, 저까지 놀랐어요. 골렘이 고개를 홱 돌리는 거 봤죠?',
  priest:'손을 펴 보세요. 아까는 이 손가락이 계속 떨렸거든요. 이제 괜찮네요.',
  herbalist:'연고를 바르고 한 박자 기다린 게 좋았습니다. 약이 스며들 시간이 필요하거든요.',
  rogue:'저도 당신을 놓쳤습니다. 골렘이 돌아서기 전에 옆으로 파고드는 솜씨가 좋군요.',
  hunter:'발목을 맞히자 골렘의 보폭이 줄었어요. 달려오는 적의 다음 발을 겨냥한 거죠?',
};
const trainingTasks = {
  knight: '방패 도발로 골렘이 방패 쪽을 보게 해 보세요.',
  beast: '훈련용 골렘 쪽으로 다가가 위협의 포효를 사용하세요.',
  priest: '훈련관 옆에서 응급 치유를 사용하세요.',
  herbalist: '훈련관 옆에서 회복 연고를 바르고 회복을 확인하세요.',
  rogue: '훈련용 골렘의 등이나 측면으로 돌아가 기습하세요.',
  hunter: '골렘이 가까이 오면 발목 사격을 써 보세요.',
};

function practicingNearTrainer(game) {
  return game.quests.training === 'practice' && game.training.active &&
    distance(game.player, PLACES.trainer) < TRAINING_RANGE;
}

export function questPlace(game, id) {
  const { quests } = game;
  switch (id) {
    case 'hunt': return quests.hunt === 'available' || huntReady(game) ? 'caretaker' : null;
    case 'well': return { available: 'caretaker', inspect: 'well', workshop: 'workshop', repair: 'well' }[quests.well];
    case 'training': return practicingNearTrainer(game) && CLASSES[game.player.classId].role !== '힐러' ? null : 'trainer';
    case 'lesson': return activeLesson(game)?.ready ? 'trainer' : null;
    case 'forge': return 'smith';
    case 'provision': return provisionPlace(game);
    case 'apiary': return apiarySite(game);
    case 'horn': return hornSite(game);
    case 'restore': return quests.restore === 'seed' ? 'well' : quests.restore==='trace'?traceSite(game):null;
    case 'forest': return ['intro', 'report', 'final'].includes(quests.forest) ? 'ranger' : quests.forest === 'inspect' ? (quests.towerRead?'graytree':'tower') : null;
    default: return null;
  }
}

const siteNotes={
  hornWest:'기둥에 작은 수레가 그려져 있다. 남쪽 초지에서 본 것과 비슷하다.',
  hornEast:'바람이 서쪽에서 불 때마다 끈이 기둥에 부딪힌다. 건너편 기둥까지 줄이 이어진다.',
  market:'기둥 아래쪽에 사과 그림과 긁힌 자국 세 개가 있다.',
  press:'사과즙을 짠 날짜와 배달할 집이 장부에 적혀 있다.',
  windmill:'밀가루 포대가 한 줄로 늘어서 있다. 주위가 온통 하얗다.',
  cart:'부러진 바퀴에 낡은 고삐가 끼어 있다. 옆판에 누가 연필로 그림을 그렸다.',
  mill:'톱니 하나에 실이 감겼다. 물레가 느려질 때마다 물결이 사라진다.',
  skiff:'갈대밭에 작은 배가 처박혀 있다. 뱃머리가 반쯤 부서졌다.',
  spring:'샘 바닥에 접힌 나뭇잎이 있다. 작은 이빨 자국이 뚜렷하다.',
  tower:'시침이 항구 쪽을 가리킨 채 멈췄다.',
  bell:'종문 너머로 소금 냄새가 넘어온다. 문에는 여덟째 집의 이름을 적을 홈이 있다.',
};
export function nearbyPlace(game) {
  const tracked = questPlace(game, trackedQuest(game));
  if (tracked && distance(game.player, PLACES[tracked]) <= INTERACTION_RANGE) return tracked;
  return Object.keys(PLACES).filter(id => distance(game.player, PLACES[id]) <= INTERACTION_RANGE)
    .sort((a, b) => distance(game.player, PLACES[a]) - distance(game.player, PLACES[b]))[0];
}

export function startAdventure(game) {
  notify(game, '광장의 모아가 불러요. 가까이에서 말을 걸어 첫 순찰을 받아보세요.');
}

export function huntReady(game) {
  return game.quests.huntKills >= HUNT_GOAL && game.quests.huntLoot >= HUNT_GOAL;
}

export function isPatrolDrop(game, drop) {
  return drop?.questHunt && game.quests.hunt === 'hunt' && game.quests.huntLoot < HUNT_GOAL;
}

const completedStage = { hunt: 'done', training: 'learned', well: 'restored', forge: 'done' };

export function canTrackQuest(game, id) {
  if(id==='lesson')return Boolean(activeLesson(game));
  if(id==='apiary')return Boolean(apiaryObjective(game));
  if(id==='horn')return Boolean(hornStage(game));
  if (id === 'provision') return Boolean(currentProvision(game));
  if (id === 'restore' || id === 'forest') return Boolean(expansionObjective(game, id));
  return Object.hasOwn(completedStage, id) && game.quests[id] !== completedStage[id];
}

export function trackedQuest(game) {
  const { quests, pinnedQuest } = game;
  if (canTrackQuest(game, pinnedQuest)) return pinnedQuest;
  if (activeLesson(game)) return 'lesson';
  if (canTrackQuest(game, 'restore')) return 'restore';
  if (canTrackQuest(game, 'forest')) return 'forest';
  if (quests.training === 'practice' || quests.training === 'report') return 'training';
  if (quests.forge !== 'available' && quests.forge !== 'done') return 'forge';
  if (quests.hunt === 'hunt') return 'hunt';
  if (currentProvision(game) && quests.provisionStage !== 'offer') return 'provision';
  if (quests.well !== 'available' && quests.well !== 'restored') return 'well';
  if(quests.apiary!=='offer'&&apiaryObjective(game))return 'apiary';
  if(hornStage(game)&&hornStage(game)!=='offer')return 'horn';
  return ['hunt', 'provision', 'well', 'training', 'forge'].find(id => canTrackQuest(game, id)) ?? null;
}

const gateLane = 465;
const gateTownX = 620;
const gateFieldX = 808;

function gateRoute(player, returning) {
  if (player.x<385 && player.y<455) {
    return { point:{x:406,y:404},hint:'우물 북쪽에서 대장간 앞으로 이동' };
  }
  if (player.x < 400 || (player.y < 360 && player.x < 690)) {
    return { point: { x: 410, y: gateLane }, hint: '우물 동쪽 포석길로 이동' };
  }
  const aligned = Math.abs(player.y - gateLane) <= 13;
  if (aligned) {
    return { point: { x: returning ? gateTownX : gateFieldX, y: gateLane },
      hint: returning ? '포석길을 따라 서쪽으로 마을 진입' : '포석길을 따라 동쪽으로 성문 통과' };
  }
  const eastOfWall = player.x >= 732;
  const edge = eastOfWall ? gateFieldX : gateTownX;
  const clearOfWall = eastOfWall ? player.x >= gateFieldX - 8 : player.x <= gateTownX + 8;
  if (!clearOfWall) {
    return { point: { x: edge, y: player.y },
      hint: eastOfWall ? '성벽에서 동쪽 들판 쪽으로 조금 물러나기' : '성벽에서 서쪽 광장 쪽으로 조금 물러나기' };
  }
  return { point: { x: player.x, y: gateLane },
    hint: player.y > gateLane ? '북쪽 포석길에 올라서기' : '남쪽 포석길에 올라서기' };
}

function huntDestination(game) {
  const corpses = game.drops.filter(drop => isPatrolDrop(game, drop));
  return corpses.sort((a,b)=>distance(game.player,a)-distance(game.player,b))[0] ??
    patrolGround(game);
}

function questDestination(game, id) {
  if (id==='lesson')return lessonPoint(game);
  const place = questPlace(game, id);
  let point = PLACES[place] ?? expansionObjective(game, id)?.point;
  if (!point && id === 'hunt') point = huntDestination(game);
  if (!point && id === 'training') point = game.monsters.find(monster => monster.kind === 'training') ?? PLACES.trainer;
  if (!point && id === 'provision') point = provisionPoint(game);
  return point;
}

function questMapAction(game, id) {
  if(id==='lesson')return activeLesson(game)?.ready?'interact':'kill';
  const { quests } = game;
  if (id === 'hunt' && quests.hunt === 'hunt' && !huntReady(game)) {
    return quests.huntLoot < HUNT_GOAL ? 'loot' : 'kill';
  }
  if(id==='horn')return hornStage(game)==='offer'?'search':'interact';
  if (id === 'well' && (quests.well === 'inspect' || quests.well === 'workshop')) return 'search';
  if (id === 'provision' && quests.provisionStage === 'active') {
    const entry = currentProvision(game);
    if (entry?.loot) return 'loot';
    if (entry?.target || entry?.gate) return 'search';
  }
  return expansionObjective(game, id)?.action ?? 'interact';
}

function herdWait(game,place){
  let seconds=Infinity;
  for(const m of game.monsters){
    if(m.habitat?.habitatId!==place.habitatId)continue;
    if(m.health>0 && m.returning)return place.name+' · 복귀 중';
    if(m.health<=0 && m.respawn>0)seconds=Math.min(seconds,m.respawn);
  }
  const label=place.name+' · 재등장 대기';
  if(!Number.isFinite(seconds))return label;
  const unit=seconds>5?5:1;
  return label+' '+(Math.ceil(seconds/unit)*unit)+'초\u00a0이내';
}

export function questNavigation(game, id = trackedQuest(game)) {
  const route = routeStep(game,id);
  if (!route) return null;
  const player = game.player;
  // Once Sol can be reached, a detour toward the post behind her is misleading.
  if (route.point===PLACES.ranger && distance(player,PLACES.ranger)<=INTERACTION_RANGE)
    return {point:PLACES.ranger,hint:'다리 오른쪽 숲지기 솔과 대화'};
  if(route.path)return route;
  // The workshop marker sits in the wall. Route to the doorstep so the
  // well still obstructs the approach, then keep the actual interaction.
  const next = detour(player,route.point===PLACES.workshop ? WORKSHOP_STEP : route.point);
  // The short waypoint at the far end keeps diagonal movement clear of
  // the rail. Walking straight across is not an obstacle detour.
  if (route.point===PLACES.ranger && Math.abs(player.x-FOREST_PASS.x)<=36 &&
      player.y<0 && player.y>=-90) {
    return {...route, point:next ?? route.point,
      hint:'방울다리 끝까지 올라가 오른쪽의 솔 찾기'};
  }
  if (!next) {
    if (!route.point.habitatId) return route;
    if (id==='hunt' && !route.point.waiting && (game.auto.state!=='off' || game.selectedId))
      return route;
    const place=route.point, gap=distance(player,place);
    const hint=gap>75 ? place.name+' 중심까지 '+Math.ceil(gap/10)+'m'
      : place.waiting ? herdWait(game,place) : place.name+' 도착 · 주변에서 사냥';
    return {...route,hint};
  }
  const dx = next.x-player.x, dy = next.y-player.y;
  const direction = (Math.abs(dy) > Math.abs(dx)*.4 ? dy < 0 ? '북' : '남' : '') +
    (Math.abs(dx) > Math.abs(dy)*.4 ? dx < 0 ? '서' : '동' : '');
  return { point: next, destination: route.destination ?? route.point,
    hint: direction + '쪽 화살표를 따라 장애물 돌아가기' };
}

function routeStep(game, id) {
  if (!canTrackQuest(game, id)) return null;
  const point = questDestination(game, id);
  if (!point) return null;
  const player = game.player;
  const valley=valleyRoute(game,point);
  if(valley)return valley;
  if (player.y < 0 && point === FOREST_PASS) {
    return { point: PLACES.ranger, destination: point, hint: '그대로 북쪽 숲지기 솔까지 올라가기' };
  }
  if (point.y > 0 && player.y < 0) {
    const aligned = Math.abs(player.x - FOREST_PASS.x) <= 18;
    const pass = aligned ? FOREST_PASS : { x: FOREST_PASS.x, y: Math.min(player.y, -84) };
    return { point: pass, destination: point, hint: '숲 남쪽 방울다리를 건너 마을로 돌아가기' };
  }
  const meadowGate = { x: 1520, y: 271 };
  if (point.x >= EAST_MEADOW.x && player.x >= 748 && player.x <= meadowGate.x + 40) {
    const step = player.y > 290 ? { x: Math.min(1432, player.x), y: meadowGate.y } : { x: 1570, y: meadowGate.y };
    return { point: step, destination: point, hint: '흰꽃나무 북동쪽 윗길을 따라 동쪽 샘터로 이동' };
  }
  if (point.x < 1240 && player.x >= 1240 && player.y>=550)
    return {point:{x:1220,y:578},destination:point,hint:'흰꽃나무 아랫길을 따라 서쪽으로 돌아가기'};
  if (point.x < EAST_MEADOW.x && player.x >= 1448) {
    const step = player.y > 290 && player.x >= 1548
      ? { x: player.x, y: meadowGate.y } : { x: 1430, y: meadowGate.y };
    return { point: step, destination: point, hint: '흰꽃나무 윗길을 따라 서쪽 들판으로 돌아가기' };
  }
  const approachingTown = player.x >= 732 || (player.x >= 649 && Math.abs(player.y - gateLane) <= 13);
  if (point.x <= gateTownX && approachingTown) return { ...gateRoute(player, true), destination: point };
  if (point.x >= 748 && player.x < 748) return { ...gateRoute(player, false), destination: point };
  if ((point.y < 0 || point === FOREST_PASS) && player.y >= 0) {
    if (player.y > 500 && player.x < 379 && player.y < 557) {
      return { point: { x: player.x, y: 565 }, destination: point, hint: '우물 남쪽을 돌아 넓은 포석길로 나오기' };
    }
    if (player.y > 424 && Math.abs(player.x - 401) > 13) {
      return { point: { x: 401, y: player.y }, destination: point, hint: '광장의 포석길 따라 작업장 오른쪽으로 이동' };
    }
    if (player.y > 424) return { point: { x: 401, y: 404 }, destination: point, hint: '광장 북쪽 포석길까지 올라가기' };
    if (Math.abs(player.x - FOREST_PASS.x) > 17 && player.y > 300) {
      return { point: { x: FOREST_PASS.x, y: 404 }, destination: point, hint: '작업장 앞에서 왼쪽 돌계단으로 이동' };
    }
    return { point: { x: FOREST_PASS.x, y: -72 }, destination: point, hint: '두 집 사이 돌계단을 올라 방울다리 건너기' };
  }
  if (point === PLACES.well && player.x < 450 && distance(player, point) > INTERACTION_RANGE) {
    const north = player.y < 450;
    return { point: { x: point.x, y: north ? 448 : 576 }, destination: point,
      hint: north ? '우물 북쪽 돌턱에 다가가기' : '우물 남쪽 물동이 쪽으로 다가가기' };
  }
  return point.waiting ? { point, hint: '표시된 서식지에서 적이 다시 나타나기를 기다리세요.' } : { point };
}

export function questWaypoint(game) {
  return questNavigation(game)?.point ?? null;
}

export function questMapMarkers(game) {
  const tracked = trackedQuest(game);
  const { quests } = game;
  const inProgress = [
    activeLesson(game) && 'lesson',
    quests.hunt === 'hunt' && 'hunt',
    ['inspect', 'workshop', 'repair'].includes(quests.well) && 'well',
    ['practice', 'report'].includes(quests.training) && 'training',
    ['repair', 'upgrade', 'report'].includes(quests.forge) && 'forge',
    quests.provisionStage !== 'offer' && currentProvision(game) && 'provision',
    apiaryObjective(game) && 'apiary',
    hornStage(game) && (hornStage(game)!=='offer'||tracked==='horn') && 'horn',
    canTrackQuest(game, 'restore') && 'restore',
    canTrackQuest(game, 'forest') && 'forest',
  ].filter(Boolean);
  const markers = [];
  const route = questNavigation(game, tracked);
  if (route?.destination) markers.push({ id: tracked, point: route.point, path:route.path, action: 'travel', tracked: true, active: inProgress.includes(tracked) });
  for (const id of new Set([tracked, ...inProgress])) {
    if (!id) continue;
    const point = id === tracked ? route?.destination ?? route?.point : questDestination(game, id);
    if(point===FOREST_PASS && id===tracked && route?.destination) continue;
    if (point) markers.push({ id, point, action: point===FOREST_PASS ? 'travel' : questMapAction(game, id), tracked: id === tracked, active: inProgress.includes(id) });
  }
  return markers;
}

export function questMonsterAction(game, monster) {
  if (monster.returning || monster.health <= 0) return null;
  if (game.pinnedQuest==='lesson' && lessonTarget(game,monster))return 'kill';
  if(monster.id===HORN_ID && game.quests.horn==='answer')return 'kill';
  if (monster.kind === 'echo' && game.quests.restore === 'hunt') return 'loot';
  if (isForestMonster(monster.kind) && game.quests.forest === 'scout' && monster.kind !== 'forestboss') return 'kill';
  if ((monster.kind === 'forestboss'||monster.seal!==undefined) && game.quests.forest === 'boss') return 'kill';
  const patrol = game.quests.hunt === 'hunt' && !huntReady(game) && ['wolf', 'boar'].includes(monster.kind);
  const supply = tagProvisionDrop(game, monster.kind) !== undefined;
  if (patrol && (!supply || trackedQuest(game) === 'hunt')) return questMapAction(game, 'hunt');
  return supply ? 'loot' : null;
}

export function questMarkers(game, id) {
  const existing = originalQuestMarkers(game, id);
  if (id==='trainer' && !existing.length) {
    if(activeLesson(game))return [activeLesson(game).ready?'ready':'pending'];
    if(nextLesson(game))return ['offer'];
  }
  if (id === 'ranger') {
    const stage = game.quests.forest;
    if (['enter', 'intro'].includes(stage)) return ['offer'];
    if (['report', 'final'].includes(stage)) return ['ready'];
  }
  const provision = provisionDialogue(game, id);
  if (!provision) return existing;
  const mark = { 'provision-accept': 'offer', 'provision-complete': 'ready', 'provision-inspect': 'pending' }[provision.action.id];
  return existing.includes(mark) ? existing : [...existing, mark];
}

function originalQuestMarkers(game, id) {
  const { well, hunt, training } = game.quests;
  if (id === 'caretaker') {
    const marks = [];
    if (well === 'available' || hunt === 'available') marks.push('offer');
    if (game.quests.restore === 'restored' && !game.quests.mantleClaimed) marks.push('ready');
    if (hunt === 'hunt') marks.push(huntReady(game) ? 'ready' : 'pending');
    return marks;
  }
  if (id === 'smith') return { available: ['offer'], repair: ['pending'], upgrade: ['pending'], report: ['ready'], done: [] }[game.quests.forge];
  if (id !== 'trainer') return [];
  if (training === 'available') return ['offer'];
  if (training === 'practice') return ['pending'];
  if (training === 'report') return ['ready'];
  return [];
}

// A selected monster may be across the road and still out of range.
// Only an actual pursuer keeps the player in combat after the last hit.
function patrolBreather(game){
  const {player,quests}=game;
  if(game.fallen || quests.hunt!=='hunt' || !quests.huntLoot || huntReady(game) ||
    game.auto.state!=='off' || game.attackIntent || player.x<748 || player.x>1450 ||
    player.health>=maxHealth(player))return;
  if(game.monsters.some(m=>m.kind!=='training' && m.health>0 && m.target==='player'))
    return {next:'추격하는 적부터 따돌리기',hint:'길 위에서도 적이 따라오면 체력이 차지 않아요'};
  if(roadDistance(player,38)>37)
    return {next:'잠시 숨 고르기',hint:'들짐승 무리에서 벗어나 포석길로 나가세요'};
  return player.lastHit>0
    ? {next:'잠시 숨 고르기',hint:'전투가 끝나면 체력이 차기 시작해요'}
    : {next:'포석길에서 체력 회복 중',hint:'체력을 채우고 다음 무리로 가세요'};
}

export function patrolCombatCue(game, target, woodInReach) {
  if (game.auto.state === 'paused') return '집중 정지 · ' + game.auto.pause;
  if (game.auto.state === 'hunting') return '장작 자동 줍기';
  if (woodInReach) return '장작 표식 누르기';
  if (!target || distance(game.player,target) > basicRange(game.player)) return '적에게 더 가까이';
  if (!game.attackIntent) return '기본 공격 누르기';
  return game.movementActive ? '멈추면 공격 재개' : '연속 공격 중';
}

function patrolAttackStep(game, waiting) {
  if (game.auto.state === 'paused') return '집중 사냥 일시 정지';
  const focused = game.auto.state === 'hunting';
  if (!focused && !game.attackIntent) return waiting ? '들짐승이 돌아올 때까지 대기' : '적 가까이에서 기본 공격 시작';
  const target = game.monsters.find(m => m.id === game.selectedId && m.health > 0);
  if (!target) return waiting ? '들짐승이 돌아올 때까지 대기' : '사냥감 찾는 중';
  if (distance(game.player, target) > basicRange(game.player)) return '공격 거리 밖';
  if (focused) return '가까운 장작은 자동으로 주워요';
  return game.movementActive ? '멈추면 공격을 이어 가요' : '연속 공격 중';
}

function firstAttackGuide(game) {
  const player=game.player;
  if(game.auto.state==='paused')return {};
  if(player.health<maxHealth(player)*.43 && !game.selectedId)
    return {hint:'길에서 쉬면 전투 종료 후 체력이 회복돼요'};
  if((game.auto.state==='hunting'||game.quests.huntKills>0||game.selectedId) && player.x>740){
    const nearest=huntDestination(game);
    if(!game.selectedId && nearest&&!nearest.waiting && distance(player,nearest)>75){
      const gap=distance(player,nearest);
      if(gap>1){
        const angle=Math.round(Math.atan2(nearest.y-player.y,nearest.x-player.x)*4/Math.PI);
        const side=['동','남동','남','남서','서','북서','북','북동'][(angle+8)%8];
        return {hint:side+'쪽 '+(nearest.kind==='boar'?'멧돼지':'들짐승')+' 무리 · '+Math.ceil(gap/10)+'m 더 접근'+(game.auto.state==='hunting'?' 또는 재등장 대기':'')};
      }
    }
  }
  if (game.auto.state !== 'off') return {
    hint: '이동하면 집중 사냥이 풀려요',
  };
  const enemy = game.monsters.find(monster => monster.id === game.selectedId && monster.health > 0);
  if (!enemy || distance(game.player, enemy) > basicRange(game.player)) return {
    hint: '적에게 접근하면 자동으로 조준해요',
  };
  if (game.attackIntent) return {
    hint: '공격 막대가 차면 정지 중 타격 · Esc로 중단',
    touchHint: '공격 막대가 차면 정지 중 타격 · 취소 버튼으로 중단',
  };
  return {
    hint: 'F로 첫 타격 · 멈추면 연속 공격',
    touchHint: '기본 공격 탭 · 멈추면 연속 공격',
  };
}

function caretakerStory(game, topic) {
  const { hunt, well } = game.quests;
  const patrol = hunt === 'done' ? '짐수레가 다시 동쪽 문을 오가요. 도와줘서 고마워요.'
    : hunt === 'available'
      ? voices.patrol
      : '나루가 창가에서 동쪽 문만 보고 있어요. 빵집에서 오늘은 몇 시에 불을 때냐고 벌써 두 번이나 물어봤어요.';
  const water = {
    available: wellStory(game.quests),
    inspect: '우물 손잡이를 천천히 돌려봐요. 안쪽에서 헛도는 소리가 날 거예요.',
    workshop: '빠진 고정쇠라면 작업장 상자에 같은 것이 있어요. 상자가 둘이니까 앞에 붙은 종이를 꼭 보세요.',
    repair: '고정쇠를 찾았군요. 우물에 끼워 보고 물통을 내려봐요.',
    restored: '우물에서 다시 물을 길어요. 이제 장갑 벗어도 되겠네요.',
  };
  if (topic === 'accept-hunt') return patrol;
  if (topic === 'accept-well') return water[well];
  return patrol + '\n' + water[well];
}

export function describePlace(game, id, preferred) {
  const original = apiaryDialogue(game,id) ?? hornDialogue(game,id) ?? expansionPlace(game, id) ?? originalPlace(game, id);
  const provision = provisionDialogue(game, id);
  const actions = original.actions.map(action => ({
    ...action,
    story: ['accept-hunt','accept-well'].includes(action.id) ? caretakerStory(game, action.id) : original.text,
  }));
  if(id==='trainer'){
    const lesson=lessonAction(game);
    if(lesson)actions.push(lesson);
  }
  if (provision) actions.push({ ...provision.action, story: provision.text, topic: provision.title });
  if(provision?.action.id==='provision-accept' && currentProvision(game)?.loot==='ordinary' &&
    !activeLesson(game) && nextLesson(game)?.id==='opener' && !game.fallen && !game.revival){
    const skill=catalogue(game.player.classId).find(s=>s.id==='opener');
    const left=skill.goal-(game.quests.pausedLessons.opener??0);
    if(left>0)actions.push({id:'provision-escort',label:'끈 + 첫 호위 수락',tab:'첫 호위',
      topic:'헤진 수레 끈 · 첫 호위',detail:'적 '+left+'마리 · '+skill.name,
      story:'모아　단이 호위 연습을 부탁했어요. 나루는 아직 발이 아프니 오늘 수레는 쉬고요.\n나　수레가 없는데 어떻게 연습하죠?\n모아　길에 바퀴 자국이 남아 있잖아요. 거기 수레가 있다 생각하고 짐승을 막아 보세요.\n나　가죽도 챙겨서 단에게 보여 줄게요.'});
  }
  if (!actions.length) return original;
  const tracked = trackedQuest(game);
  const desired = preferred ?? (tracked === 'provision' ? provision?.action.id :
    tracked === 'well' ? 'accept-well' : tracked === 'training' ? 'begin-training' : null);
  const priority = action => {
    if (action.id === 'finish-hunt' || action.id === 'lesson-report') return 0;
    if (action.id === 'provision-complete' || action.id === 'learn-skill') return 1;
    if (action.id === desired) return 2;
    return 3;
  };
  actions.sort((a,b) => priority(a) - priority(b));
  return { ...original, text: actions[0].story, actions };
}

function originalPlace(game, id) {
  if(PLACES[id]?.kind==='site'){
    const q=game.quests;
    const passed=['hunt','loot','seed','restored'].includes(q.restore);
    const visited={
      mill:(passed||q.traceStep>0)&&'실이 풀린 톱니 사이로 난파선의 뱃머리가 비친다.',
      skiff:(passed||q.traceStep>1)&&'판자 틈에 흰 꽃잎이 조금 남았다. 샘에 핀 꽃과 똑같다.',
      spring:passed&&'여덟 겹의 파문이 물레방아를 따라 서쪽으로 번진다.',
      tower:q.towerRead&&'탁본을 뜬 자리에서 방울 끈 자국이 선명하게 드러난다.',
      cart:q.horn==='done'?'낮은뿔이 잠잠하다. 옆판에는 구조 신호가 남았다.':(q.provisionIndex>5||q.provisionIndex===5&&q.provisionStep>0)&&'옆판의 표시 · · ━ 옆에 남쪽 제단 서쪽 뿔이 그려져 있다.',
      hornWest:q.horn!=='quiet'&&'서쪽에서 묶은 줄이 동쪽 기둥까지 팽팽하게 뻗어 있다.',
      hornEast:['report','done'].includes(q.horn)&&'줄이 잠잠하다. 답장은 수레 옆판에 남았다.',
      bell:q.forest==='done'&&'해무 속에서 푸른 등대 불빛이 두 번 깜박인다. 일지의 도감에서 유리물결 항구 지도를 펼쳐 보자. 아직 종문은 닫혀 있다.',
    };
    return {text:visited[id]||siteNotes[id],actions:[]};
  }
  const quests = game.quests;
  const kit = CLASSES[game.player.classId];
  const skill = kit.skill;
  switch (id) {
    case 'caretaker': {
      if(quests.restore==='restored' && quests.well==='restored')return {
        text:'모아　빵집에서 저녁 빵을 보내왔어요. 나루가 한쪽을 벌써 뜯어 먹었지만요.\n나　개울 건너에서도 빵집 지붕이 보이더군요. 저렇게 따뜻한 빛이었나요?\n모아　글쎄요. 분명 어제도 거기서 빵을 샀는데… 그게 잘 생각이 안 나네요.',
        actions:[],
      };
      const actions = [];
      if (quests.hunt === 'available') actions.push({ id: 'accept-hunt', label: '들판 순찰 의뢰 받기', emphasis: 'primary', detail: '동쪽 성문 밖 · 사냥 16마리 · 장작 16개 · 동전 12 · 경험치 20' });
      if (quests.hunt === 'hunt' && huntReady(game)) {
        actions.unshift({ id: 'finish-hunt', label: '순찰 보고하고 보상 받기', emphasis: 'primary',
          detail: '동전 ' + HUNT_REWARD.coins + '개 · 경험치 ' + HUNT_REWARD.xp });
        return { text: patrolReportFor(quests) +
          (quests.well === 'restored' ? '\n모아　이제 우물도 고쳤으니 집에 가서 따뜻한 차 한 잔 하세요.' : ''), actions };
      }
      if (quests.well === 'available') actions.push({ id: 'accept-well', label: '우물 수리 의뢰 받기', detail: '메인 퀘스트 · 손잡이 수리 · 경험치 12' });
      const visit=patrolVisit(quests);
      const text=caretakerStory(game);
      if(!visit)return {text,actions};
      const record='아참, 우물 말인데요. ';
      const story=visit+'\n모아　'+record+caretakerStory(game,'accept-well');
      return actions.length ? {text,actions,visit} : {text:story,actions};
    }
    case 'well':
      if (quests.well === 'inspect') return {
        text: '손잡이를 돌리자 달칵, 달칵. 한 바퀴에 두 번씩 쇳소리가 난다.\n나　손잡이만 돌고 축은 가만있네. 여기 고정쇠가 빠졌구나.\n옆에 꽂힌 고정쇠와 같은 크기다. 작업장 상자부터 찾아보자.',
        actions: [{ id: 'inspect-well', label: '고장 난 손잡이 살펴보기' }],
      };
      if (quests.well === 'repair') return {
        text: '나　둥근 쪽이 위로. 잘못 끼우면 한이 또 와야 한댔지.\n손잡이와 축의 구멍을 맞추자 고정쇠가 쏙 들어간다.\n나　됐다. 모아 씨, 이제 줄 놓으셔도 돼요. 제가 돌려 볼게요.',
        actions: [{ id: 'repair-well', label: '고정쇠를 끼워 우물 수리하기', detail: '우물 수리 · 경험치 ' + QUEST_XP.well }],
      };
      return { text: quests.well === 'restored' ? '두레박에서 떨어진 물방울이 돌 틈의 이끼에 맺혔다.' : '손잡이가 헛돈다. 우물지기 모아에게 물어볼 수 있다.', actions: [] };
    case 'workshop':
      return quests.well === 'workshop'
        ? { text: voices.pin, actions: [{ id: 'take-pin', label: '고정쇠 받기' }] }
        : { text: '우물과 농기구를 손보는 마을 작업장이다.', actions: [] };
    case 'trainer':
      if (quests.training === 'available' || (quests.training === 'practice' && !game.training.active)) return {
        text: voices.drill + ' ' + skill + '입니다.\n단　' + trainingTasks[game.player.classId],
        actions: [{ id: 'begin-training', label: quests.training === 'practice' ? '실습 이어하기' : '직업 훈련 시작', detail: skill + ' · ' + resourceName(game.player) + ' ' + kit.manaCost + ' · 재사용 ' + kit.cooldown + '초' }],
      };
      if (quests.training === 'report') return {
        text: '단　' + practiceReview[game.player.classId] + '\n나　한 번 더 해 봐도 될까요? 이번엔 제가 먼저 해 볼게요.\n단　그럼요. 다음엔 제가 말하기 전에 '+skill+'부터 한번 써 보세요.',
        actions: [{ id: 'learn-skill', label: skill + ' 배우기', detail: '경험치 ' + QUEST_XP.training + ' · 습득 후 1 또는 첫 기술 슬롯' }],
      };
      return { text: quests.training === 'learned' ? '기술은 사냥터에서 연습할수록 손에 익을 겁니다.' : trainingTasks[game.player.classId], actions: [] };
    default:
      return { text: '', actions: [] };
  }
}

export function performInteraction(game, place, action) {
  if (!Object.hasOwn(PLACES, place) || distance(game.player, PLACES[place]) > INTERACTION_RANGE ||
      !describePlace(game, place).actions.some(option => option.id === action)) return false;
  const quests = game.quests;
  if (action==='lesson-start') {
    if(!acceptLesson(game,nextLesson(game)?.id))return false;
    notify(game,lessonObjective(game).text);
    return true;
  }
  if (action==='lesson-report') {
    const id=activeLesson(game)?.id;
    if(game.fallen || !finishLesson(game))return false;
    const index=game.player.slots.indexOf(id);
    const skill=catalogue(game.player.classId).find(s=>s.id===id);
    notify(game,skill.name+' 습득 · '+(index<0?'기술서에서 등록':(index+1)+'번 칸 등록'));
    return true;
  }
  if(action.startsWith('apiary-'))return performApiary(game,action);
  if(action.startsWith('horn-'))return performHorn(game,action);
  if (action.startsWith('exp-')) return performExpansion(game, action);
  const escort=action==='provision-escort';
  const pinned=game.pinnedQuest;
  if(escort){
    // The action list above validates the same offer and its location.
    if(!acceptLesson(game,'opener'))return false;
    action='provision-accept';
  }
  if (action.startsWith('provision-')) {
    const result = advanceProvision(game, place, action);
    if (!result) return false;
    if(escort && pinned){
      game.pinnedQuest=pinned;
      game.autoSupplyPin=false;
    }
    notify(game, escort?'첫 호위 수련 시작 · 가죽 8개도 함께 모으세요.':result.text);
    if (result.blocked) return false;
    if (result.xp) gainXp(game, result.xp);
    revealRestoration(game);
    game.revision++;
    return true;
  }
  switch (action) {
    case 'accept-well':
      quests.well = 'inspect';
      notify(game, '우물 수리 의뢰를 받았습니다. 광장 우물의 손잡이를 조사하세요.');
      break;
    case 'inspect-well':
      quests.well = 'workshop';
      notify(game, '고정쇠가 빠졌다. 북쪽 작업장을 찾아보자.');
      game.message.crank=action;
      break;
    case 'take-pin':
      quests.well = 'repair';
      notify(game, '우물 고정쇠를 챙겼습니다.');
      break;
    case 'repair-well':
      quests.well = 'restored';
      game.effects.push({ type: 'restore', x: PLACES.well.x, y: PLACES.well.y, life: 2.3, duration: 2.3 });
      gainXp(game, QUEST_XP.well);
      game.storyBeat = {
        title: '두레박이 올라온다', text: '모아가 장갑을 벗고 손바닥에 물을 받는다.', until: game.time + 5,
      };
      notify(game, '우물 수리 보상 · 경험치 +' + QUEST_XP.well);
      game.message.crank=action;
      break;
    case 'accept-hunt':
      quests.hunt = 'hunt';
      if(game.arrival!==undefined){
        notify(game,quests.askedNaru?'나루　밤빵 남겨 둘게요!':'나루　동문 쪽이에요!');
        game.message.farewell = true;
      }else notify(game, '동문 밖에서 짐승을 잡고 노란 표식 옆에서 장작을 주우세요.');
      break;
    case 'finish-hunt':
      quests.hunt = 'done';
      game.player.coins += HUNT_REWARD.coins;
      gainXp(game, HUNT_REWARD.xp);
      notify(game, '순찰 보상 · 동전 12개 · 경험치 20');
      break;
    case 'begin-training': {
      if(game.pinnedQuest==='provision' && game.autoSupplyPin){
        game.pinnedQuest='training';
        game.autoSupplyPin=false;
      }
      quests.training = 'practice';
      game.player.skillPage = 0;
      game.training.health = 34;
      game.player.skillCooldown = 0;
      game.player.mana = maxMana(game.player);
      activatePractice(game);
      notify(game, trainingTasks[game.player.classId] + ' 1 또는 첫 기술 버튼을 사용하세요.');
      break;
    }
    case 'learn-skill':
      quests.training = 'learned';
      game.player.skillCooldown = 0;
      gainXp(game, QUEST_XP.training);
      notify(game, CLASSES[game.player.classId].skill + ' 습득 · 경험치 +' + QUEST_XP.training);
      break;
  }
  if (!canTrackQuest(game, game.pinnedQuest)) game.pinnedQuest = null;
  game.revision++;
  return true;
}

export function completePractice(game) {
  if (game.quests.training !== 'practice') return;
  game.quests.training = 'report';
  game.training.active = false;
  game.revision++;
  notify(game, game.player.classId === 'knight'
    ? '도발 성공 · 골렘이 나를 주시합니다. 훈련관에게 보고하세요.'
    : '실습 완료. 훈련관에게 돌아가 기술을 배우세요.');
}

export function objectives(game) {
  const quests = game.quests;
  const well = {
    available: '광장의 우물지기 모아에게 말 걸기',
    inspect: '광장 우물의 손잡이 조사',
    workshop: '작업장에서 우물 고정쇠 받기',
    repair: '광장 우물에 고정쇠 끼우기',
    restored: '우물 수리 완료',
  };
  const hunt = quests.hunt === 'done' ? '들판 순찰 완료' : huntReady(game)
    ? '우물지기 모아에게 순찰 보고'
    : '사냥 ' + quests.huntKills + ' / ' + HUNT_GOAL + ' · 장작 ' + quests.huntLoot + ' / ' + HUNT_GOAL;
  const ready = huntReady(game);
  const navigation = questNavigation(game, 'hunt');
  const patrolCorpses = game.drops.filter(drop => isPatrolDrop(game, drop));
  const readyToLoot = patrolCorpses.some(drop => distance(game.player, drop) <= LOOT_RANGE);
  // Only live quest drops can be followed. A despawned corpse needs a new kill,
  // even if the kill counter is already at its cap.
  const missed=quests.huntLoot<quests.huntKills && !patrolCorpses.length;
  const rest=!missed && !patrolCorpses.length && !navigation?.hint && patrolBreather(game);
  const huntNext = rest ? rest.next : game.player.x < 748 ? '동쪽 성문 밖으로 이동' : patrolCorpses.length
    ? '가까이에서 장작 줍기'
    : missed ? '다른 들짐승을 잡고 장작 찾기' : patrolAttackStep(game, navigation?.point.waiting);
  const huntGuide = rest ? {hint:rest.hint} : navigation?.hint ? { hint: navigation.hint }
    : quests.hunt === 'available' ? { hint: 'E로 모아와 대화', touchHint: '모아 이름을 탭해 대화' }
    : quests.hunt !== 'hunt' || ready ? {}
    : !patrolCorpses.length ? firstAttackGuide(game)
    : readyToLoot ? { hint: 'E로 노란 표식의 장작 줍기', touchHint: '노란 표식을 탭해 줍기' }
    : { hint: '미니맵을 따라 노란 표식의 시체에 접근' };
  const training = {
    available: '훈련관 단에게 첫 기술 의뢰 받기',
    practice: practicingNearTrainer(game)
      ? trainingTasks[game.player.classId] : '훈련관 단에게 돌아가 실습 이어하기',
    report: '훈련관 단에게 실습 보고',
    learned: CLASSES[game.player.classId].skill + ' 습득 완료',
  };
  const forge = {
    available: '작업장 앞 대장장이 한에게 말 걸기',
    repair: '대장간에서 연습용 장비 수리',
    upgrade: '대장간에서 연습용 장비 +1 강화',
    report: '대장장이 한에게 정비 실습 보고',
    done: '대장간 정비 실습 완료',
  };
  const supply = provisionObjective(game);
  if(supply && escortSupply(game)){
    const lesson=activeLesson(game);
    supply.text=quests.provisionStage==='report' && lesson.ready
      ? '단에게 첫 호위와 가죽 함께 보고'
      : '가죽 조사 '+quests.provisionLoot+'/8 · 첫 호위 '+lesson.progress+'/'+lesson.goal;
  }
  const entries = [
    { id: 'hunt', title: '들판 순찰', text: quests.hunt === 'available' ? '우물지기 모아에게 순찰 의뢰 받기' : hunt,
      stage: quests.hunt === 'done' ? '완료' : quests.hunt === 'available' ? '수락 가능' : huntReady(game) ? '보고 가능' : '진행 중',
      next: quests.hunt === 'hunt' ? ready ? navigation?.hint ? '동쪽 성문으로 돌아가기' : '' : huntNext : '',
      ...(quests.hunt==='hunt' && !ready ? {searchable:patrolCorpses.length} : {}),
      ...huntGuide,
      done: quests.hunt === 'done' },
    { id: 'training', title: '직업 기술', text: training[quests.training],
      hint: quests.training === 'report' ? '단에게 대화해 기술 습득' :
        practicingNearTrainer(game) ? '1로 실습 기술 사용' : '',
      touchHint: practicingNearTrainer(game) ? '첫 기술 슬롯을 탭해 실습' : '',
      stage: { available: '수락 가능', practice: '실습 중', report: '보고 가능', learned: '완료' }[quests.training],
      done: quests.training === 'learned' },
    { id: 'well', title: '헛도는 손잡이', text: well[quests.well],
      stage: { available: '수락 가능', inspect: '진행 중', workshop: '진행 중', repair: '수리 가능', restored: '완료' }[quests.well],
      done: quests.well === 'restored' },
    { id: 'forge', title: '순찰대의 장비 손질', text: forge[quests.forge],
      stage: { available: '수락 가능', repair: '수리 실습', upgrade: '강화 실습', report: '보고 가능', done: '완료' }[quests.forge],
      done: quests.forge === 'done' },
    ...(activeLesson(game) ? [lessonObjective(game)] : []),
    ...(supply ? [supply] : []),
    ...(apiaryObjective(game)?[apiaryObjective(game)]:[]),
    ...(hornStage(game)?[hornObjective(game)]:[]),
    ...['restore', 'forest'].map(id => expansionObjective(game, id)).filter(Boolean).map(({ point, ...entry }) => entry),
  ];
  const tracked = entries.find(entry => entry.id === trackedQuest(game));
  const route = tracked?.id === 'hunt' ? navigation : questNavigation(game, tracked?.id);
  if (tracked && route?.hint) {
    tracked.hint = route.hint;
    tracked.touchHint = route.distanceHint && tracked.text.includes(route.destination.name) ? route.distanceHint : '';
  }
  return entries;
}
