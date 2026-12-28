import { huntingGround } from './habitats.js';
import { ITEMS, canAddGear, grantGear, ownsGear } from './items.js';
import { PLACES, distance, inRect } from './world.js';

const gateRoad = { x: 749, y: 437, width: 59, height: 62 };
export const provisionQuests = [
  {
    title: '수레의 빈 장부', giver: 'caretaker', target: 'workshop', report: 'caretaker', item: 'guard-gloves',
    story: '모아　나루가 장부를 빌리러 왔을 때 왜 개 발자국을 몇 개 그려도 되느냐고 묻나 했어요.\n나　빵집 앞에 누워 있다던 그 개 말이죠? 저도 보고 싶네요.\n모아　작업장 선반에 장부가 있어요. 수레 덮개의 물길을 따라가면 여덟 집이 천을 이은 순서도 알 수 있을 거예요.',
    inspect: '장부 끝에 빵 부스러기가 낀다. 털어 내니 발바닥 모양이 보인다.\n나　앞발 두 개, 뒷발 두 개. 그런데 옆에 한 쌍이 더 있네?\n종이를 비스듬히 세우자 눌린 선들이 드러난다. 동쪽 문에서 시작한 길이 여덟 갈래로 갈라진다.',
    thanks: '나　발자국이 여섯 개예요. 이 둘은 누구 거죠?\n모아　빵집 개가 새끼를 낳았어요. 나루가 그 조그만 발까지 그려 뒀네요.\n나　하마터면 못 보고 넘길 뻔했어요. 앗, 종이 모서리가 꽤 날카롭네요.\n모아　장부를 넘길 땐 이 장갑을 껴요. 류가 동전 셀 때만 쓰던 건데, 손끝이 아주 얇아요.',
    goal: '작업장에서 수레 장부 찾기', action: '수레 장부 챙기기',
  },
  {
    title: '동쪽 문 발자국', giver: 'caretaker', gate: true, report: 'caretaker', item: 'guard-boots',
    story: '모아　이제 동쪽 문 쪽을 봐요. 바퀴 자국이 이 돌 앞에서 뚝 끊겼죠?\n나　도랑에 빠진 자리예요. 집에 돌아올 때마다 이 길로 다녔나요?\n모아　네. 아이는 자기가 고삐를 잘못 쥐었다고 해요. 문 밖 포석을 한번 밟아 봐 줄래요? 수레가 지날 수 있는 쪽을 알아야겠어요.',
    thanks: '나　바깥 돌을 밟자 맞은편이 들썩였어요. 고삐를 제대로 잡아도 수레가 기울었을 겁니다.\n모아　그 말, 꼭 나루한테 해 줘요. 오늘 내내 이불 속에서 고삐 쥐는 연습만 하더라고요.\n나　안쪽으로 붙여 가면 돼요. 발로 두드려 봐도 그쪽은 단단했어요.\n모아　내일은 나루랑 같이 걸어 봐요. 둘 다 발목 삐면 큰일이니 이 장화도 신어요.',
    goal: '동쪽 성문 바로 밖 포석길 답사',
  },
  {
    title: '헤진 수레 끈', giver: 'caretaker', loot: 'ordinary', report: 'trainer', item: 'guard-belt',
    story: '모아　이 끈 좀 잡아 줄래요? 살짝만 당겨 봐요.\n나　어, 끊어졌어요! 힘도 거의 안 줬는데…\n모아　돌길에 쓸려 속까지 다 헤졌나 봐요. 단이 여덟 가닥이면 새로 엮을 수 있대요. 들짐승을 사냥하고 시체를 조사해 끈 재료 여덟 개를 훈련관 단에게 가져가 주세요.',
    thanks: '단　일곱, 여덟. 자, 이쪽 끝을 잡고 몸을 뒤로 기울여 보세요.\n나　이번엔 제 몸무게를 다 실어도 끄떡없네요.\n단　이제 고삐 걱정은 덜었습니다. 남은 가죽으로 허리띠도 만들었어요. 허리에 맞춰 조여 보세요.',
    goal: '들짐승 또는 멧돼지를 사냥하고 시체 8회 조사',
  },
  {
    title: '광장의 물동이', giver: 'trainer', target: 'well', report: 'caretaker', item: 'guard-cap',
    story: '단　이렇게 끈을 엮다 보면 큰물 때 지붕으로 물동이를 끌어 올리던 생각이 납니다.\n나　온 마을이 물에 잠겼는데 물을 날랐다고요?\n단　마실 물이 귀했거든요. 우물가 물동이에 그날의 높이가 남아 있습니다. 서쪽 장터 기둥과 맞춰 보고 창고 장부에서 누가 물을 길었는지 찾아보세요.',
    inspect: '물동이 옆면에 물결 세 줄과 작은 사과 하나가 새겨져 있다. 나뭇가지에 높이를 옮겨 표시했다.',
    thanks: '나　장부에 두 사람 손도장이 있어요. 물동이에 새긴 작은 사과도 보이시죠?\n모아　솔과 제 손도장이에요. 그날 문이 잠긴 여섯 집엔 지붕으로 물을 날랐어요.\n나　그 높은 데까지 두 분이요?\n모아　솔은 제 머리가 탈까 걱정할 여유도 있었는걸요. 그때 씌워 준 모자예요. 이제 당신이 쓰세요.',
    goal: '광장 우물 옆 물동이 확인', action: '물동이에 새긴 높이 재기',
  },
  {
    title: '순찰대의 매듭', giver: 'caretaker', target:'windmill',
    inspect:'풍차 밧줄에 묶인 매듭을 거꾸로 감아 보니 바람이 불수록 더 단단히 조여진다.', action:'풍차 매듭 본뜨기', report: 'trainer', item: 'guard-pauldrons',
    story: '모아　지붕까지 물동이를 올리는데 한 방울도 안 쏟았어요. 비결을 알려 드릴까요?\n나　아까 단이 엮던 끈에 비밀이 있나요?\n모아　솔과 제가 묶던 여덟 매듭이에요. 서쪽 풍차 밧줄에 아직 남아 있어요. 본을 떠서 단에게 건네면 순찰대 어깨끈에도 쓸 수 있을 거예요.',
    thanks: '나　반대쪽으로 한 바퀴 감고 당겨 보세요. 바람이 불수록 더 조여지더라고요.\n단　잠깐, 한 손만 써 볼게요. …되는군요. 이러면 다른 손으로 짐을 받칠 수 있습니다.\n나　어깨에 맬 때도요?\n단　예. 여기 어깨끈에 묶어 놨으니 한번 걸쳐 보세요.',
    goal: '서쪽 풍차 밧줄에서 매듭 본뜨기',
  },
  {
    title: '오래된 작업대', giver: 'trainer', target: 'workshop', report: 'trainer', item: 'guard-bracers',
    story: '단　잠깐만요. 어깨끈은 괜찮은데 손목이 벌써 빨개졌군요.\n나　짐을 내릴 때마다 끈이 좀 쓸려요.\n단　제가 손을 다쳤을 때 한이 감아 준 가죽이 꼭 좋겠습니다. 남쪽 초지에 쓰러진 수레에서 고삐를 찾아 작업대의 가죽과 맞춰 주세요.',
    inspect: '작업대 아래 고삐 모양으로 휜 가죽이 있다. 닳지 않은 부분은 부드럽고 튼튼하다.',
    thanks: '단　여기, 손목을 내밀어 보세요. 가죽의 부드러운 면을 안으로 댔습니다.\n나　훨씬 낫네요. 그런데 이 뻣뻣한 건 실밥인가요?\n단　가만있어 보세요. 이건 가죽에 박힌 털인데… 어디서 많이 봤습니다.',
    goal: '작업장에서 가죽 조각 회수', action: '가죽 조각 챙기기',
  },
  {
    title: '덤불 아래 바느질', giver: 'trainer', loot: 'boar', report: 'trainer', item: 'guard-trousers',
    story: '단　생각났습니다. 류가 빈 자루 끈을 들고 왔을 때도 이 털이 붙어 있었어요.\n나　천 자루를 끌고 간 게 멧돼지였군요. 천은 아직 쓸 수 있을까요?\n단　가시에 걸려 찢어졌어도 괜찮습니다. 멧돼지를 잡아 시체를 조사하고 자루 조각 여덟 장을 찾아 주세요.',
    thanks: '나　온전한 데가 거의 없어요. 이걸로 옷을 지을 수 있을까요?\n단　이렇게 포개 보세요. 가시에 가장 많이 걸리는 자리가 어디죠?\n나　무릎이요. 방금도 꿇고 앉았다가 한참을 뜯어냈어요.\n단　그래서 바지 무릎에 두 겹을 덧댔습니다. 남은 천은 이리 주시죠.',
    goal: '멧돼지를 사냥하고 시체 8회 조사',
  },
  {
    title: '한 조각씩 잇는 옷', giver: 'trainer', delivery: true, report: 'caretaker', item: 'guard-tunic',
    story: '단　여덟 집에서 내놓은 조각을 다 이었습니다. 그런데 창을 닫아도 이상하군요.\n나　저 한 올만 햇빛이 든 것처럼 빛나네요. 어디서 난 실이죠?\n단　저도 처음 봅니다. 마지막 천을 모아에게 가져가 주세요. 순찰복을 마저 지으면서 물어보시겠어요?',
    thanks: '모아　자, 소매 끝을 봐요. 나루가 꼭 제 손으로 마무리하겠다고 고집을 피웠어요.\n나　매듭이 두 개네요. 그런데 여기 빛나는 실도 나루가 달았나요?\n모아　아뇨. 이 빛은… 나루가 동쪽 샘터에서 봤다는 담비 꼬리와 똑같아요.\n나　직접 가 봐야겠어요.\n모아　그럼 가방도 가져가요. 여분 천으로 만든 18칸짜리 주머니를 달아 뒀어요.',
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
  return drops.sort((a,b)=>distance(game.player,a)-distance(game.player,b))[0] ??
    huntingGround(game,m=>eligible(m.kind));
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
