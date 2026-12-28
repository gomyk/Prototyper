import {ledgerEntry} from './ledger.js';
import { clothGround, patrolGround } from './habitats.js';
import { ITEMS, canAddGear, grantGear, ownsGear } from './items.js';
import { PLACES, distance, inRect } from './world.js';

const gateRoad = { x: 749, y: 437, width: 59, height: 62 };
export const provisionQuests = [
  {
    title: '수레의 빈 장부', giver: 'caretaker', target: 'workshop', report: 'caretaker', item: 'guard-gloves',
    story: '모아　나루가 장부를 빌리러 왔을 때 왜 개 발자국을 몇 개 그려도 되느냐고 묻나 했어요.\n나　빵집 앞에 누워 있다던 그 개 말이죠? 저도 보고 싶네요.\n모아　작업장 선반에 장부가 있어요. 수레 덮개의 물길을 따라가면 여덟 집이 천을 이은 순서도 알 수 있을 거예요.',
    inspect: ledgerEntry,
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
    story: '모아　나루가 연습하던 고삐예요. 끝을 살짝 잡아당겨 볼래요?\n나　어라, 이렇게 쉽게 끊어진다고요? 겉은 멀쩡해 보였는데.\n모아　돌에 쓸린 쪽만 속이 다 헤졌어요. 단이 끈을 새로 꼬아 준대요.\n나　가죽을 얼마나 구해 오면 될까요?\n모아　여덟 가닥이요. 들짐승이나 멧돼지를 잡고 하나씩 살펴서 가죽을 훈련관 단에게 가져다주세요.',
    thanks: '단　일곱, 여덟. 저쪽 끝을 잡으세요. 제가 손을 놓으면 뒤로 기대 보는 겁니다.\n나　잠깐만요. 아까는 이렇게 하다 끊어졌거든요.\n단　이번엔 두 가닥씩 엇갈려 꼬았어요. 하나가 닳아도 다른 하나가 받쳐 줍니다.\n나　정말이네요. 제 몸무게를 다 실어도 끄떡없어요.\n단　남은 가죽으로 허리띠도 만들었습니다. 물동이를 나를 때도 이 매듭을 썼죠.',
    goal: '들짐승 또는 멧돼지를 사냥하고 시체 8회 조사',
  },
  {
    title: '광장의 물동이', giver: 'trainer', target: 'well', report: 'caretaker', item: 'guard-cap',
    story: '단　열두 해 전 큰물 때 지붕마다 물동이를 끌어 올렸습니다.\n나　마을이 잠길 만큼 물이 많은데 왜 물을 날랐죠?\n단　우물물만 마실 수 있었거든요. 물동이에 그날 물이 찬 높이를 새겨 놨습니다.\n나　서쪽 장터 기둥에도 물금이 있던데, 그때 생긴 건가요?\n단　우물 옆 물동이와 맞춰 보세요. 누가 물을 날랐는지는 사과즙 창고 장부에 적혀 있을 겁니다.',
    inspect: '물동이 옆면에 물결 세 줄, 그 밑에 작은 사과가 새겨져 있다.\n나　높이를 재려면… 이 나뭇가지면 되겠다. 위에서 세 번째 줄에 흠을 내자.',
    thanks: '나　모아 어르신, 엄지손가락에 흉터가 있으세요?\n모아　아, 장부를 봤군요. 이 손으로 밧줄을 너무 세게 쥐어서 살갗이 다 벗겨졌지 뭐예요.\n나　여섯 집이나 두 분이 다니신 거예요? 솔이라는 분이랑요?\n모아　네. 그 와중에 솔은 제가 햇볕에 탈까 봐 모자까지 씌워 줬어요. 당신도 쓰고 가요. 풍차 쪽엔 그늘 한 점 없거든요.',
    goal: '광장 우물 옆 물동이 확인', action: '물동이에 새긴 높이 재기',
  },
  {
    title: '순찰대의 매듭', giver: 'caretaker', target:'windmill',
    inspect:'풍차가 한 바퀴 돌 때마다 밧줄이 팽팽해진다. 매듭은 여덟 개다.\n나　일곱 개는 같은 방향인데 마지막 것만 반대네. 이걸 거꾸로 감고…\n바람이 세질수록 매듭이 조여진다. 짧은 끝을 당기니 한 손으로도 쉽게 풀린다.', action:'풍차 매듭 본뜨기', report: 'trainer', item: 'guard-pauldrons',
    story: '모아　모자 안쪽을 만져 봐요. 실이 툭 튀어나온 자리, 거기요.\n나　한 손으로 잡아당기니까 끈이 딱 조여지네요.\n모아　솔이 묶어 줬어요. 지붕 위에서 한 손은 아이를 안고 다른 손으로 물동이를 받아야 했으니까요.\n나　이 작은 매듭으로 물동이 무게를 버텼다고요?\n모아　큰 건 서쪽 풍차 밧줄에 남아 있어요. 본을 떠서 단에게 보여 줘요. 어깨끈으로 쓰기 좋을 거예요.',
    thanks: '나　제가 짐을 당길 테니 한쪽 손만 써 보세요. 끝의 고리는 반대로 감고요.\n단　어, 이거… 한 손으로 풀리네요. 예전엔 끈을 잘라야 했는데.\n나　이제 한쪽 팔로 아이를 안고도 물을 건넬 수 있겠죠?\n단　그렇겠군요. 어깨에 맞춰 묶어 드릴 테니 저쪽 끝을 잡아 주시죠.',
    goal: '서쪽 풍차 밧줄에서 매듭 본뜨기',
  },
  {
    title: '오래된 작업대', giver: 'trainer', target: 'workshop', report: 'trainer', item: 'guard-bracers',
    story: '단　잠깐. 손목에 끈이 파고들었어요. 아픈데 왜 말 안 했습니까?\n나　짐만 내려놓으면 괜찮을 것 같아서요.\n단　저도 그 소리 했다가 한한테 한 달 내내 잔소리를 들었죠. 손목에 댈 가죽을 구해 옵시다.\n나　어떤 가죽이어야 하죠?\n단　남쪽 초지에 쓰러진 옛 수레가 있어요. 고삐를 가져다 작업대 밑 가죽에 맞춰 보세요. 휘어진 결이 딱 맞을 겁니다.',
    inspect: '나　한쪽은 매끈매끈하고 반대쪽은 잔털이 남았네. 고삐를 대 보니 자른 선이 꼭 맞아.\n가죽을 털어 내자 안쪽 이음새에 박힌 뻣뻣한 털 한 올이 손끝에 걸린다.',
    thanks: '단　가죽의 부드러운 면을 안으로 댔습니다. 손을 쥐었다 펴 보세요.\n나　이젠 안 쓸려요. 그런데 이 검고 뻣뻣한 털은 뭘까요?\n단　잠깐, 버리지 마세요. 류가 어제 꼭 이런 걸 들고 왔어요. 자루가 없어졌다면서요.',
    goal: '작업장에서 가죽 조각 회수', action: '가죽 조각 챙기기',
  },
  {
    title: '덤불 아래 바느질', giver: 'trainer', loot: 'boar', report: 'trainer', item: 'guard-trousers',
    story: '단　류가 놓고 간 끈을 옆에 대 볼까요? 털 끝이 둘로 갈라진 데까지 똑같네요.\n나　검은 멧돼지가 자루를 끌고 갔나 봐요. 그 안에 뭐가 있었죠?\n단　여덟 집에서 모은 순찰복 천입니다. 멧돼지를 잡고 몸에 걸린 천을 한 장씩 찾아 주세요.\n나　찢어져도 괜찮을까요?\n단　모서리에 집마다 다른 수가 놓여 있어요. 여덟 장을 모아 오시면 남은 부분은 제가 꿰맬게요.',
    thanks: '나　빵집 앞 개, 물동이, 풍차… 여덟 집이 다 있어요. 그런데 천에 난 구멍이 너무 커요.\n단　무릎에 대고 두 겹으로 접으면 됩니다. 가시덤불에서 가장 먼저 닿는 곳이니까요.\n나　잠깐만요. 접은 안쪽에 바늘 하나 남은 거 아니에요? 자꾸 반짝이는데요.\n단　바늘은 여기 두 개 다 있는데… 바지는 입어 보세요. 저는 이 실을 좀 보겠습니다.',
    goal: '멧돼지를 사냥하고 시체 8회 조사',
  },
  {
    title: '한 조각씩 잇는 옷', giver: 'trainer', delivery: true, report: 'caretaker', item: 'guard-tunic',
    story: '단　창을 닫아 주시겠습니까? 아예 빛이 안 들어오게요.\n나　이제 손등도 안 보여요. 어, 그런데 저 실 한 올은 아직 보이네요.\n단　제 바느질 솜씨가 그 정도로 좋지는 않은데 말입니다. 모아 어르신이 혹시 아실까요?\n나　마지막 조각을 가져다드리면서 여쭤볼게요. 그 실은 그대로 두세요.',
    thanks: '모아　소매를 봐요. 나루가 밤새 매달려서 겨우 끝냈어요.\n나　빵집 개에 새끼까지 있네요! 이 반짝이는 실도 나루가 넣었나요?\n모아　그 실 말인데… 나루가 샘가에서 담비 꼬리에 걸린 걸 풀어 줬대요. 그날부터 바늘귀에서 안 빠지더라네요.\n나　실 끝이 바람도 없는데 자꾸 동쪽으로 들려요. 샘터까지 따라가 볼까요?\n모아　동쪽 물레방아부터 살펴봐요. 여분 천으로 가방에 18칸짜리 주머니도 달았으니 물 한 병 챙겨 가고요.',
    goal: '우물지기 모아에게 마지막 천 조각 전달',
  },
];

const stops = {
  3:[null,
    {target:'market',goal:'서쪽 장터의 물금 재기',action:'물동이 높이 표시하기',inspect:'기둥에 나뭇가지를 세운다. 세 번째 흠이 물금과 딱 맞는다.\n나　여기까지 물이 찼다면 창고도 잠겼을 텐데. 저 사과 밑에 뭐라고 쓴 거지?\n기둥의 글씨　배급 장부는 남쪽 사과즙 창고 다락으로 옮김.'},
    {target:'press',goal:'사과즙 창고의 침수 장부 읽기',action:'마른 장부 펼치기',inspect:'여덟 집 중 두 집만 직접 물을 받았다. 배달 칸에는 여섯 쌍의 손도장이 찍혀 있다.\n나　한쪽은 엄지가 살짝 비었네. 마지막 장에도 같은 자국이 있어.\n장부 아래에 두 이름이 적혀 있다. 우물지기 모아, 숲지기 솔.'}],
  5:[{target:'cart',goal:'남쪽 수레 고삐 회수',action:'고삐 풀기',inspect:'부러진 바퀴에 낀 고삐를 빼자 옆판에서 아이 손바닥만 한 그림이 드러난다.\n나　왼쪽 뿔에서 오른쪽 뿔까지 줄을 잇고… 이건 나루가 그린 발자국인데?\n나루의 글씨　남쪽 제단에서 길을 잃으면 짧게 둘, 길게 하나. · · ━\n고삐를 둥글게 말아 챙긴다. 작업대 아래 가죽과 대 볼 차례다.'},null],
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
  const drops = game.drops.filter(drop => isProvisionDrop(game, drop));
  return drops.sort((a,b)=>distance(game.player,a)-distance(game.player,b))[0] ??
    (entry.loot==='ordinary'?patrolGround(game):clothGround(game));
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
    if(game.pinnedQuest!=='provision')game.autoSupplyPin=true;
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
  game.autoSupplyPin=false;
  if (game.pinnedQuest === 'provision') game.pinnedQuest = null;
  game.quests.provisionIndex++;
  if(game.quests.provisionIndex===provisionQuests.length)game.player.satchel=true;
  game.quests.provisionLoot = game.quests.provisionStep = 0;
  game.quests.provisionStage = 'offer';
  return { text: '보급 의뢰 완료 · ' + ITEMS[entry.item].name, xp: 6, reward: entry.item };
}

const stitches=[
  '빵집 앞에서 조는 개다. 귀 한쪽이 접혔네.',
  '물동이 옆에 작은 발자국이 있다.',
  '바퀴 자국이 천 끝에서 끊겼다.',
  '두 장을 맞대니 수레가 한 대 된다.',
  '개울을 건너는 널빤지가 네 장이다.',
  '풍차까지 이어진 길… 나루의 배달길이다.',
  '마지막 집 자리만 비었다. 실 끝이 두 갈래다.',
  '매듭 두 개. 나루네 집이다! 단에게 보여 주자.',
];
export function clothNote(game){
  const {provisionLoot:count,provisionStage:stage}=game.quests;
  if(currentProvision(game)?.loot!=='boar'||(stage!=='active'&&stage!=='report')||!stitches[count-1])return '';
  return '자루 조각 '+count+'/8 · '+stitches[count-1];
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

export function escortSupply(game){
  return currentProvision(game)?.loot==='ordinary' && game.quests.provisionStage!=='offer' &&
    game.quests.lesson?.id==='opener';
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
