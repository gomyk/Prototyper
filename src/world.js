import {meadowSites} from './meadow.js';
import {indexBounds} from './spatial-index.js';
import { populate, assignHabitats } from './habitats.js';
import { at, district, LAND_WALLS, insideLand, WIDE, HORN_RING, SUN_COURT } from './lands.js';
export const STARTER_MAP = { x: 0, y: 0, width: 1536, height: 900 };
export const EAST_MEADOW = { x: 1536, y: 0, width: 704, height: 900 };
export const FOREST = { x: 0, y: -680, width: 600, height: 680 };
export const WORLD = { ...WIDE, top: WIDE.y };
export const FOREST_PASS = { x: 292, y: 40 };
export const FOREST_BOSS_AREA = { x: 408, y: -653, width: 168, height: 215 };
export const ECHO_TRAIL = { x: 1840, y: 420 };
export const SPAWN = { x: 458, y: 566 };
export const PLAYER_RADIUS = 12;
export const PLAYER_SPEED = 184;
export const INTERACTION_RANGE = 75;
export const FIELD = { x: 797, y: 242, width: 1408, height: 565 };
export const ELITE_AREA = { x: 1287, y: 602, width: 200, height: 207 };

export const CLASSES = {
  knight: { name: '기사', role: '탱커', description: '방패로 한 적을 붙잡습니다.', weapon: 'watch-sword', skill: '방패 도발', skillDescription: '적 하나를 도발해 자신을 보게 합니다.', hp: 120, mana: 58, recovery: 15, spirit: 8, manaCost: 12, damage: 12, range: 64, armor: 0.77, cooldown: 5 },
  beast: { name: '야수', role: '탱커', description: '주변의 적을 모아 길목을 지킵니다.', weapon: 'claw-wraps', skill: '위협의 포효', skillDescription: '주변 적 여러 마리의 위협도를 올립니다.', hp: 112, mana: 55, recovery: 17, spirit: 7, manaCost: 15, damage: 13, range: 69, armor: 0.84, cooldown: 6 },
  priest: { name: '사제', role: '힐러', description: '큰 피해를 입은 아군을 빠르게 회복시킵니다.', weapon: 'acolyte-staff', skill: '응급 치유', skillDescription: '자신 또는 바로 옆의 훈련 교관을 즉시 치유합니다.', hp: 93, mana: 100, recovery: 9, spirit: 16, manaCost: 19, damage: 12, range: 165, armor: 1, cooldown: 6 },
  herbalist: { name: '약초술사', role: '힐러', description: '지속 치유로 교전을 안정시킵니다.', weapon: 'thorn-sling', skill: '회복 연고', skillDescription: '자신 또는 바로 옆의 훈련 교관을 잠시 치유합니다.', hp: 96, mana: 90, recovery: 11, spirit: 14, manaCost: 14, damage: 12, range: 142, armor: 1, cooldown: 7 },
  rogue: { name: '도적', role: '딜러', description: '가까이에서 적의 측후면을 노립니다.', weapon: 'trail-daggers', skill: '기습', skillDescription: '측면이나 등 뒤에서 더 큰 피해를 줍니다.', hp: 99, mana: 62, recovery: 11, spirit: 9, manaCost: 12, damage: 15, range: 62, armor: 1, cooldown: 5 },
  hunter: { name: '사냥꾼', role: '딜러', description: '원거리에서 적의 접근을 늦춥니다.', weapon: 'ash-bow', skill: '발목 사격', skillDescription: '원거리에서 피해를 주고 대상의 발을 묶습니다.', hp: 98, mana: 74, recovery: 10, spirit: 11, manaCost: 11, damage: 13, range: 205, armor: 1, cooldown: 5 },
};

export const PLACES = {
  ...meadowSites,
  hornWest:{name:'서쪽 바람뿔',kind:'site',...at('south',563,1128)},
  hornEast:{name:'동쪽 바람뿔',kind:'site',...at('south',873,1118)},
  market:{name:'장터의 물금',kind:'site',...at('west',667,345)},
  press:{name:'사과즙 창고',kind:'site',...at('west',769,918)},
  windmill:{name:'풍차의 밧줄',kind:'site',...at('west',225,955)},
  cart:{name:'쓰러진 수레',kind:'site',...at('south',314,358)},
  mill:{name:'물레방아 홈',kind:'site',...at('east',886,394)},
  skiff:{name:'얕은 물의 난파선',kind:'site',...at('east',328,988)},
  spring:{name:'흰꽃나무의 샘',kind:'site',...at('east',981,941)},
  tower:{name:'무너진 시계탑',kind:'site',...at('north',300,669)},
  bell:{name:'해시계 뒤의 종문',kind:'site',...at('north',626,204)},
  caretaker: { name: '우물지기 모아', x: 402, y: 550, kind: 'person' },
  well: { name: '광장 우물', x: 292, y: 517, kind: 'well', focus:{left:94,right:83,top:165,bottom:32} },
  workshop: { name: '작업장', x: 404, y: 350, kind: 'door' },
  trainer: { name: '훈련관 단', x: 349, y: 683, kind: 'person' },
  merchant: { name: '상인 류', x: 550, y: 385, kind: 'person' },
  smith: { name: '대장장이 한', x: 478, y: 399, kind: 'person' },
  ranger: { name: '숲지기 솔', x: 341, y: -118, kind: 'person' },
  graytree: { name: '빛이 멎은 나무', x: 123, y: -488, kind: 'shrine' },
};

export const HOUSES = [
  { x: 46, y: 119, width: 216, height: 122, kind: 'home' },
  { x: 324, y: 190, width: 356, height: 166, kind: 'workshop' },
  { x: 4, y: 666, width: 174, height: 163, kind: 'home' },
  { x: 447, y: 717, width: 249, height: 145, kind: 'home' },
];

export const WALLS = [
  { x: 694, y: 44, width: 37, height: 390 },
  { x: 694, y: 510, width: 38, height: 390 },
  { x: 649, y: 491, width: 40, height: 22 },
  { x: 746, y: 491, width: 39, height: 23 },
];

export const BLOCKERS = [
  ...HOUSES,
  ...WALLS,
  { x: 229, y: 463, width: 138, height: 80 },
  { x: 202, y: 500, width: 35, height: 36 },
  { x: 13, y: 268, width: 161, height: 118 },
  { x: 93, y: 265, width: 112, height: 58 },
  { x: 214, y: 758, width: 82, height: 93 },
  { x: 694, y: 0, width: 842, height: 151 },
  { x: 732, y: 751, width: 124, height: 149 },
  { x: 986, y: 751, width: 267, height: 149 },
  { x: 1230, y: 713, width: 306, height: 187 },
  { x: 1468, y: 359, width: 68, height: 171 },
  { x: 1536, y: 0, width: 704, height: 125 },
  { x: 1536, y: 765, width: 704, height: 135 },
  { x: 2130, y: 0, width: 110, height: 365 },
  { x: 2130, y: 476, width: 110, height: 424 },
  ...LAND_WALLS,
  {x:344,y:-679,width:217,height:100},
  {x:82,y:-679,width:175,height:59},
  { x: 2058, y: 561, width: 112, height: 54 },
  // Riverbanks, stone retaining walls and rooftops flank the stair.
  { x: 0, y: -92, width: 249, height: 214 },
  { x: 335, y: -92, width: 359, height: 284 },
  { x: 0, y: 119, width: 46, height: 125 },
  { x: 0, y: -680, width: 82, height: 680 },
  { x: 563, y: -680, width: 37, height: 680 },
  { x: 600, y: -680, width: 1640, height: 680 },
  { x: 78, y: -378, width: 77, height: 110 },
  { x: 466, y: -192, width: 96, height: 64 },
  { x: 161, y: -596, width: 110, height: 72 },
];

// Static obstacles, expanded for the largest normal probe. A wider query
// falls back to the full list, with the same rounded-corner collision test.
const obstaclesNear=indexBounds(BLOCKERS,b=>({
  left:b.x,top:b.y,right:b.x+b.width,bottom:b.y+b.height
}),32);

export const CREATURES = [
  { id: 'wolf-west', name: '잿빛 들짐승', kind: 'wolf', x: 836, y: 351, hp: 37, damage: 6, speed: PLAYER_SPEED + 22 },
  { id: 'wolf-north', name: '잿빛 들짐승', kind: 'wolf', x: 927, y: 307, hp: 37, damage: 6, speed: PLAYER_SPEED + 22 },
  { id: 'boar-path', name: '검은 멧돼지', kind: 'boar', x: 1071, y: 621, hp: 50, damage: 8, speed: PLAYER_SPEED + 10 },
  { id: 'wolf-south', name: '잿빛 들짐승', kind: 'wolf', x: 819, y: 607, hp: 37, damage: 6, speed: PLAYER_SPEED + 22 },
  { id: 'boar-east', name: '검은 멧돼지', kind: 'boar', x: 1170, y: 628, hp: 50, damage: 8, speed: PLAYER_SPEED + 10 },
  { id: 'wolf-east', name: '잿빛 들짐승', kind: 'wolf', x: 819, y: 710, hp: 37, damage: 6, speed: PLAYER_SPEED + 22 },
  { id: 'elite', name: '회색뿔 우두머리', kind: 'elite', x: 1380, y: 685, hp: 175, damage: 29, speed: PLAYER_SPEED + 14 },
  { id: 'spring-wolf', name: '잿빛 들짐승', kind: 'wolf', x: 1635, y: 454, hp: 37, damage: 6, speed: PLAYER_SPEED + 22 },
  { id: 'spring-boar', name: '검은 멧돼지', kind: 'boar', x: 1991, y: 194, hp: 50, damage: 8, speed: PLAYER_SPEED + 10 },
  { id: 'basin-wolf', name: '잿빛 들짐승', kind: 'wolf', x: 1716, y: 386, hp: 37, damage: 6, speed: PLAYER_SPEED + 22 },
  { id: 'basin-boar', name: '검은 멧돼지', kind: 'boar', x: 2096, y: 239, hp: 50, damage: 8, speed: PLAYER_SPEED + 10 },
  { id: 'echo', name: '빛실 담비', kind: 'echo', x: 1934, y: 527, hp: 89, damage: 11, speed: PLAYER_SPEED + 12 },
  { id: 'forest-hare', name: '이끼뿔 토끼', kind: 'moss', x: 166, y: -195, hp: 78, damage: 12, speed: PLAYER_SPEED + 16, levels: [5, 6] },
  { id: 'forest-briar', name: '가시등 멧돼지', kind: 'briar', x: 413, y: -201, hp: 91, damage: 15, speed: PLAYER_SPEED + 12, levels: [5, 6] },
  { id: 'grove-hare', name: '이끼뿔 토끼', kind: 'moss', x: 140, y: -250, hp: 87, damage: 14, speed: PLAYER_SPEED + 16, levels: [7, 8] },
  { id: 'grove-briar', name: '가시등 멧돼지', kind: 'briar', x: 478, y: -284, hp: 105, damage: 17, speed: PLAYER_SPEED + 12, levels: [7, 8] },
  { id: 'ridge-hare', name: '이끼뿔 토끼', kind: 'moss', x: 400, y: -548, hp: 99, damage: 17, speed: PLAYER_SPEED + 16, levels: [9, 10] },
  { id: 'ridge-keeper', name: '그늘뿔 수호수', kind: 'forestboss', x: 511, y: -551, hp: 238, spell: 'crack', damage: 24, speed: PLAYER_SPEED + 8 },
  { id: 'practice', name: '훈련용 골렘', kind: 'training', x: 406, y: 676, hp: 125, damage: 0, speed: 0 },
];

CREATURES.push({...CREATURES.find(c=>c.id==='ridge-hare'),id:'ridge-mate',x:400,y:-488});
CREATURES.push(...populate(CREATURES,blocks));
CREATURES.push({...CREATURES.find(c=>c.kind==='elite'),...at('south',718,1110),
  name:'제단의 낮은뿔',id:'low-horn',spell:'crack',damage:17,hp:162});
// The real marten remains at the original spring. Only one reflection is awake.
const marten=CREATURES.find(c=>c.kind==='echo');
marten.thread=7;
for(const [thread,[x,y]] of [[926,860],[510,825],[425,794],[256,702],[334,550],[614,395],[407,233]].entries())
  CREATURES.push({...marten,...at('east',x,y),id:'thread-'+thread,thread,name:'빛실 담비의 잔상',hp:50,damage:7});
for(const [seal,[x,y]] of [[382,585],[520,447],[412,365],[484,226],[699,243],[804,374],[837,529]].entries())
  CREATURES.push({...CREATURES.find(c=>c.kind==='briar'),...at('north',x,y),id:'seal-'+seal,seal,
    name:'그늘뿔의 파수꾼',levels:[8,9],hp:98,damage:13,spell:seal%2?'frost':'crack'});

// Assign groups after cloning so seal keepers never inherit the entrance herd.
assignHabitats(CREATURES);

export function inRect(point, rectangle) {
  return point.x >= rectangle.x && point.x <= rectangle.x + rectangle.width &&
    point.y >= rectangle.y && point.y <= rectangle.y + rectangle.height;
}

export function regionAt(point) {
  const land = district(point);
  if (land==='meadow') return '들꽃 고개';
  if (land==='north') return '해시계 회랑';
  if (land==='west') return '사과향 마을';
  if (land==='south') return inRect(point,HORN_RING) ? '정예 구역' : '바람목 초지';
  if (land==='east') return '갈대 물길';
  if (point.y < 0 && point.x < FOREST.width) return '겹빛 숲';
  if (inRect(point, EAST_MEADOW)) return '동쪽 샘터';
  if (inRect(point, ELITE_AREA)) return '정예 구역';
  if (point.x >= 748) return '회색 들판';
  return '우물가 마을';
}

export function distance(first, second) {
  return Math.hypot(first.x - second.x, first.y - second.y);
}

export function blocks(point, radius = PLAYER_RADIUS, forestOpen = true) {
  if(!insideLand(point, radius, forestOpen)) return true;
  return obstaclesNear(point,radius).some(box => {
    if (point.x <= box.x-radius || point.x >= box.x+box.width+radius ||
        point.y <= box.y-radius || point.y >= box.y+box.height+radius) return false;
    const x = Math.max(box.x, Math.min(point.x, box.x + box.width));
    const y = Math.max(box.y, Math.min(point.y, box.y + box.height));
    return Math.hypot(point.x - x, point.y - y) < radius;
  });
}

export function move(entity, dx, dy, radius = PLAYER_RADIUS, forestOpen = true) {
  if (!blocks({ x: entity.x + dx, y: entity.y }, radius, forestOpen)) entity.x += dx;
  if (!blocks({ x: entity.x, y: entity.y + dy }, radius, forestOpen)) entity.y += dy;
}

export function clearSight(from, to) {
  const sections = Math.ceil(distance(from, to) / 10);
  for (let index = 1; index < sections; index++) {
    const part = index / sections;
    if (blocks({ x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part }, 4)) return false;
  }
  return true;
}
