import { ITEMS, canAddGear, grantGear, ownsGear } from './items.js';
import { PLACES, distance, inRect } from './world.js';

const gateRoad = { x: 749, y: 437, width: 59, height: 62 };
export const provisionQuests = [
  {
    title: '수레의 빈 장부', giver: 'caretaker', target: 'workshop', report: 'caretaker', item: 'guard-gloves',
    story: '나루가 수레 덮개의 무늬를 작업장 장부에 베껴 뒀대요. 여덟 집의 바느질 순서가 거기 있을 거예요. 장부를 찾아 주세요.',
    inspect: '선반에서 장부를 펼치자 빈 장에 눌린 자국이 보인다. 손끝으로 더듬으니 동쪽 문 포석부터 선이 여덟 갈래로 뻗어 있다.',
    thanks: '장부가 맞아요. 모서리에 아이가 그린 지도가 남아 있네요. 종이에 손을 베지 않게 이 장갑을 끼세요.',
    goal: '작업장에서 수레 장부 찾기', action: '수레 장부 챙기기',
  },
  {
    title: '동쪽 문 발자국', giver: 'caretaker', gate: true, report: 'caretaker', item: 'guard-boots',
    story: '나루가 그린 선 하나가 동쪽 문 앞에서 끊겨요. 성문 바깥 돌길을 걸어 보고 어느 쪽이 안전한지 알려 주세요.',
    thanks: '바깥쪽 돌이 흔들렸군요. 수레꾼들에게 안쪽으로 붙으라고 전할게요. 단단한 장화를 한 켤레 챙겨 뒀어요.',
    goal: '동쪽 성문 바로 밖 포석길 답사',
  },
  {
    title: '헤진 수레 끈', giver: 'caretaker', loot: 'ordinary', report: 'trainer', item: 'guard-belt',
    story: '울퉁불퉁한 돌길에 수레 끈이 다 헤졌어요. 들짐승을 사냥하고 시체를 조사해 끈 재료 여덟 개를 챙겨 훈련관 단에게 가져가 주세요.',
    thanks: '이 정도면 고삐를 다시 엮겠군요. 남은 가죽으로 허리띠도 만들어 봤습니다. 길이에 맞춰 조여 보세요.',
    goal: '들짐승 또는 멧돼지를 사냥하고 시체 8회 조사',
  },
  {
    title: '광장의 물동이', giver: 'trainer', target: 'well', report: 'caretaker', item: 'guard-cap',
    story: '큰물 때 모아 어르신은 물이 어디까지 찼는지 물동이에 새겼습니다. 우물가의 표시를 서쪽 장터 기둥과 맞추고, 창고 장부에서 누가 물을 길었는지 찾아보세요.',
    inspect: '물동이 옆면에 물결 세 줄과 작은 사과 하나가 새겨져 있다. 나뭇가지에 높이를 옮겨 표시했다.',
    thanks: '솔과 제 손도장이 아직 남았군요. 그날 문이 잠긴 여섯 집엔 지붕으로 물을 날랐어요. 그때 솔이 제게 씌워 준 모자예요. 이제 당신이 쓰세요.',
    goal: '광장 우물 옆 물동이 확인', action: '물동이에 새긴 높이 재기',
  },
  {
    title: '순찰대의 매듭', giver: 'caretaker', target:'windmill',
    inspect:'풍차 밧줄에 묶인 매듭을 거꾸로 감아 보니 바람이 불수록 더 단단히 조여진다.', action:'풍차 매듭 본뜨기', report: 'trainer', item: 'guard-pauldrons',
    story: '솔과 제가 물동이에 묶던 여덟 매듭이에요. 서쪽 풍차의 밧줄에서 견본을 떠 훈련관 단에게 건네 순찰대 어깨끈에 맞는지 확인받아 주세요.',
    thanks: '당겨도 풀리지 않는 매듭이군요. 어깨끈을 이렇게 고정하면 무거운 짐도 나를 수 있을 겁니다.',
    goal: '서쪽 풍차 밧줄에서 매듭 본뜨기',
  },
  {
    title: '오래된 작업대', giver: 'trainer', target: 'workshop', report: 'trainer', item: 'guard-bracers',
    story: '이 매듭을 보니 다친 제 손에 한이 감아 준 가죽이 떠오릅니다. 남쪽 초지에 쓰러진 수레에서 고삐를 찾아 작업대의 가죽과 맞춰 주세요.',
    inspect: '작업대 아래 고삐 모양으로 휜 가죽이 있다. 닳지 않은 부분은 부드럽고 튼튼하다.',
    thanks: '가죽의 부드러운 면을 안으로 댔습니다. 이제 고삐가 손목을 쓸지 않을 거예요.',
    goal: '작업장에서 가죽 조각 회수', action: '가죽 조각 챙기기',
  },
  {
    title: '덤불 아래 바느질', giver: 'trainer', loot: 'boar', report: 'trainer', item: 'guard-trousers',
    story: '가죽에 박힌 털을 보니 류의 천 자루를 가져간 건 멧돼지군요. 멧돼지를 잡아 시체를 조사하고 자루 조각 여덟 장을 찾아 주세요.',
    thanks: '자루가 찢어졌지만 길게 남은 천은 쓸 수 있겠어요. 가시덤불도 견디도록 바지 무릎에 덧댔습니다.',
    goal: '멧돼지를 사냥하고 시체 8회 조사',
  },
  {
    title: '한 조각씩 잇는 옷', giver: 'trainer', delivery: true, report: 'caretaker', item: 'guard-tunic',
    story: '되찾은 천에 여덟 집의 조각을 이었습니다. 한 올만 햇빛처럼 빛나요. 마지막 천을 모아에게 가져가면 순찰복이 완성될 거예요.',
    thanks: '마지막 조각까지 이어 붙였어요. 여분 천으로 만든 18칸짜리 주머니도 가방에 달았어요. 그런데 이 실 한 올만 빛나요. 나루가 동쪽 샘터에서 본 담비 꼬리와 똑같아요.',
    goal: '우물지기 모아에게 마지막 천 조각 전달',
  },
];

const stops = {
  3:[null,
    {target:'market',goal:'서쪽 장터의 물금 재기',action:'물동이 높이 표시하기',inspect:'나뭇가지를 세우니 물결 세 줄이 기둥의 물금과 딱 맞는다. 사과 무늬 아래에 남쪽 창고에 배급 장부를 뒀다고 쓰여 있다.'},
    {target:'press',goal:'사과즙 창고의 침수 장부 읽기',action:'마른 장부 펼치기',inspect:'여덟 집 가운데 두 집만 물을 길으러 나왔다. 여섯 집의 배달 칸에는 모아와 솔의 손도장이 나란히 찍혀 있다.'}],
  5:[{target:'cart',goal:'남쪽 수레 고삐 회수',action:'고삐 풀기',inspect:'부러진 바퀴 틈에서 가죽 고삐가 나온다. 옆판에 남쪽 제단 그림과 구조 신호 · · ━ 가 남았다. 고삐는 한의 작업대에 가져가자.'},null],
};
function stop(game,offset=0){
  return stops[game.quests.provisionIndex]?.[(game.quests.provisionStep||0)+offset];
}
function hasNext(game){
  return (game.quests.provisionStep||0)+1 < (stops[game.quests.provisionIndex]?.length||0);
}
export function currentProvision(game) {
  return game.quests.hunt === 'done' ? provisionQuests[game.quests.provisionIndex] : undefined;
}

export function provisionPlace(game) {
  const entry = currentProvision(game);
  if (!entry) return;
  if (game.quests.provisionStage === 'offer') return entry.giver;
  if (game.quests.provisionStage === 'report' || entry.delivery) return entry.report;
  return stop(game)?.target ?? entry.target;
}

export function provisionPoint(game) {
  const place = provisionPlace(game);
  if (place) return PLACES[place];
  const entry = currentProvision(game);
  if (!entry) return null;
  if (entry.gate) return { x: 777, y: 465 };
  const eligible = kind => entry.loot === 'ordinary' ? kind === 'wolf' || kind === 'boar' : kind === entry.loot;
  const drops = game.drops.filter(drop => isProvisionDrop(game, drop));
  const enemies = game.monsters.filter(enemy => eligible(enemy.kind));
  const monsters = enemies.filter(enemy => !enemy.returning && enemy.health > 0);
  const targets = drops.length ? drops : monsters.length ? monsters : enemies.map(enemy => ({ ...enemy.home, waiting: true }));
  return targets.sort((a, b) => distance(game.player, a) - distance(game.player, b))[0];
}

export function provisionDialogue(game, id) {
  const entry = currentProvision(game);
  if (!entry || provisionPlace(game) !== id) return null;
  const title = '보급 ' + (game.quests.provisionIndex + 1) + '/' + provisionQuests.length + ' · ' + entry.title;
  const reward = ITEMS[entry.item].name;
  if (game.quests.provisionStage === 'offer') {
    return { title, text: entry.story, action: { id: 'provision-accept', label: entry.title + ' 수락', detail: '보상 · ' + reward + ' · 경험치 6' } };
  }
  if (game.quests.provisionStage === 'report' || entry.delivery) {
    return { title, text: entry.thanks,
      action: { id: 'provision-complete', label: entry.title + ' 완료', gear: entry.item, detail: canAddGear(game.player, entry.item)
        ? '보상 · ' + reward + ' · 경험치 6' : '가방에 빈 칸을 만든 뒤 보상을 받을 수 있어요.' } };
  }
  const site = stop(game) ?? entry;
  return { title, text: site.inspect,
    action: { id: 'provision-inspect', label: site.action, detail: hasNext(game) ? (stop(game,1)??entry).goal : PLACES[entry.report].name + '에게 돌아가 보고' } };
}

export function advanceProvision(game, id, action) {
  const dialog = provisionDialogue(game, id);
  if (dialog?.action.id !== action) return false;
  const entry = currentProvision(game);
  if (action === 'provision-accept') {
    game.quests.provisionStage = 'active';
    game.quests.provisionLoot = game.quests.provisionStep = 0;
    game.pinnedQuest = 'provision';
    return { text: '보급 수락 · ' + (stop(game)??entry).goal };
  }
  if (action === 'provision-inspect') {
    if(hasNext(game)){
      game.quests.provisionStep++;
      return {text:'다음 조사 · '+(stop(game)??entry).goal};
    }
    game.quests.provisionStage = 'report';
    return { text: '보급 목표 완료 · ' + PLACES[entry.report].name + '에게 보고' };
  }
  if (!ownsGear(game.player, entry.item) && !grantGear(game.player, entry.item)) {
    return { text: '가방에 빈 칸을 만든 뒤 보상을 받으세요.', blocked: true };
  }
  if (game.pinnedQuest === 'provision') game.pinnedQuest = null;
  game.quests.provisionIndex++;
  if(game.quests.provisionIndex===provisionQuests.length)game.player.satchel=true;
  game.quests.provisionLoot = game.quests.provisionStep = 0;
  game.quests.provisionStage = 'offer';
  return { text: '보급 의뢰 완료 · ' + ITEMS[entry.item].name, xp: 6, reward: entry.item };
}

export function tagProvisionDrop(game, kind) {
  const { provisionStage, provisionIndex } = game.quests;
  const loot = currentProvision(game)?.loot;
  if (provisionStage === 'active' && (loot === kind || (loot === 'ordinary' && ['wolf', 'boar'].includes(kind)))) return provisionIndex;
}

export function isProvisionDrop(game, drop) {
  return Boolean(drop && currentProvision(game)?.loot && game.quests.provisionStage === 'active' &&
    drop.provision === game.quests.provisionIndex);
}

export function checkProvisionGoal(game, drop) {
  if (game.quests.provisionStage !== 'active') return false;
  const entry = currentProvision(game);
  if (!entry) return false;
  const reached = drop ? isProvisionDrop(game, drop)
    : Boolean(entry.gate && inRect(game.player, gateRoad));
  if (!reached) return false;
  if(drop && ++game.quests.provisionLoot<8){game.revision++;return false;}
  game.quests.provisionStage = 'report';
  game.revision++;
  return true;
}

export function provisionObjective(game) {
  const entry = currentProvision(game);
  if (!entry) {
    if (game.quests.hunt !== 'done') return null;
    return { id: 'provision', title: '순찰대 보급', text: '기초 장비 8부위 지급 완료', stage: '완료', done: true };
  }
  const count = game.quests.provisionIndex;
  const stage = game.quests.provisionStage;
  const report = stage === 'report' || (stage === 'active' && entry.delivery);
  return {
    id: 'provision', title: '순찰대 보급 ' + (count + 1) + '/' + provisionQuests.length,
    text: stage === 'offer' ? PLACES[entry.giver].name + '에게 ' + entry.title + ' 의뢰 받기'
      : report ? PLACES[entry.report].name + '에게 보고' : entry.loot ? (entry.loot==='boar'?'멧돼지 시체에서 자루 조각 ':'들짐승·멧돼지 시체에서 끈 재료 ')+game.quests.provisionLoot+' / 8' : (stop(game)??entry).goal,
    next: '보상 · ' + ITEMS[entry.item].name,
    stage: stage === 'offer' ? '수락 가능' : report ? '보고 가능' : '진행 중',
    done: false,
  };
}
