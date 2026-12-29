import {ledgerEntry} from './ledger.js';
import { clothGround, patrolGround } from './habitats.js';
import { ITEMS, canAddGear, grantGear, ownsGear } from './items.js';
import { PLACES, distance, inRect } from './world.js';

const gateRoad = { x: 749, y: 437, width: 59, height: 62 };
export const provisionQuests = [
  {
    title: '장부에 찍힌 발자국', giver: 'caretaker', target: 'workshop', report: 'caretaker', item: 'guard-gloves',
    reportNote: '나루가 그린 빵집 옆에 발자국이 네 개. 빵 부스러기를 털어 내니 작은 발자국 두 개가 더 나왔다.',
    story: '모아　어느 집에 옷감을 맡겼는지 적어 놨는데, 장부가 안 보이네.\n나루　아, 그거 작업장에 있어요. 어제 그림 그리다 놓고 왔어요.\n모아　나루야, 그거 류 아저씨가 매일 쓰는 거잖아.\n나루　맨 뒷장에만 그렸어요. 진짜예요. 빵 부스러기도 다 털었고요.\n나　그럼 작업장에 가서 찾아볼게요. 어디에 뒀어?\n나루　문 열면 바로 앞에 선반 있죠? 맨 아래 칸이요.',
    inspect: ledgerEntry,
    thanks: '나　나루야, 여기 발자국이 여섯 개인데? 둘은 무척 작고.\n나루　그거 제가 그린 거 아니에요! 요만한 애가 빵 부스러기 먹으러 장부 위에 올라왔어요.\n모아　그 집 개가 새끼를 낳았거든요. 어디 보자. 옷감은 아직 류한테 있네.\n나　이쪽에 흙 묻은 건 제 손자국이에요. 아까 수레를 밀다가 그만…\n모아　손바닥 좀 봐요. 장갑부터 드렸어야 했는데. 자, 이거 끼세요.',
    goal: '작업장에서 수레 장부 찾기', action: '수레 장부 챙기기',
  },
  {
    title: '동문 밖 흔들리는 돌', giver: 'caretaker', gate: true, report: 'caretaker', item: 'guard-boots',
    reportNote: '동문 밖 돌 한쪽을 밟으니 반대쪽이 들썩였다. 나루가 수레를 잘못 민 게 아니었다.',
    story: '나루　저, 수레가 왜 자꾸 오른쪽으로 갈까요? 양손으로 똑같이 밀었는데.\n나　처음부터 그랬어?\n나루　아뇨. 동문만 나가면 덜컹하고요, 오늘은 아예 도랑에 빠졌어요.\n모아　어쩐지 빈 수레도 소리가 나더라. 문 밖에 깔아 둔 돌 좀 봐 주실래요?',
    thanks: '나　나루야, 네 잘못 아니야. 돌 한쪽을 밟으니까 반대쪽이 이만큼이나 올라오더라.\n나루　그럼 저 내일도 배달해도 돼요?\n모아　내일은 네가 일어나서 신발부터 신어 보고.\n나　고치기 전엔 성벽에 바짝 붙어서 가세요. 안쪽은 괜찮았어요.\n모아　신발에 흙탕물이 다 들었네요. 마를 때까지 이 장화 신어요.',
    goal: '동쪽 성문 바로 밖 포석길 답사',
  },
  {
    title: '헤진 수레 끈', giver: 'caretaker', loot: 'ordinary', report: 'trainer', item: 'guard-belt',
    reportNote: '가죽 여덟 장을 다 모았다. 짐 묶는 끈은 지난번에도 단이 만들어 줬다고 한다.',
    story: '모아　수레는 한이 손보고 있어요. 근데 짐 묶는 끈이 이 꼴이네.\n나　여기 좀 보세요. 돌에 쓸린 데가 손만 대도 끊어져요.\n모아　전에 단이 가죽으로 튼튼하게 만들어 줬는데. 한 번 더 부탁해야겠어요.\n나　그럼 전 뭘 구해 오면 돼요?\n모아　들짐승이나 멧돼지 가죽 여덟 장이요. 다 모으면 훈련장에 있는 단한테 전해 주세요.',
    thanks: '단　여덟 장 다 있네요. 자, 그쪽 끝 좀 잡아 줘요.\n나　이거 저번처럼 툭 끊어지는 거 아니죠?\n단　당겨 봐요. 이번엔 두 겹으로 댔어요.\n나　제 몸이 다 딸려 오는데요? 그 옆에 작은 건 어디에 써요?\n단　그건 허리띠예요. 해 주고 보니 좀 길다. 구멍 하나 더 뚫어 드릴까요?',
    goal: '들짐승 또는 멧돼지를 잡고 가죽 8장 모으기',
  },
  {
    title: '물동이에 새긴 사과', giver: 'trainer', target: 'well', report: 'caretaker', item: 'guard-cap',
    reportNote: '큰물 난 날, 우물에 온 집은 두 집뿐이다. 나머지 여섯 집 배달 칸에는 나란히 찍은 손도장이 있다.',
    story: '단　저기 물동이 하나만 이쪽으로 옮겨 주실래요? 끈이 무게를 얼마나 버티나 보게요.\n나　우물 옆에 있는 거요? 저 큰 걸 혼자요?\n단　빈 거예요. 밑에 금이 가서 못 쓴 지 한참 됐어요.\n나　그럼 왜 아직도 거기 뒀대요?\n단　모아 어르신이 못 버리게 하세요. 옆에 뭐가 새겨져 있는데, 그걸 한번 보세요.',
    inspect: '빈 물동이를 기울여 보니 손잡이 아래에 사과 그림이 있고 그 옆에 세 줄이 그어져 있다.\n나　이 사과, 서쪽 장터 간판에 그려진 거랑 똑같네. 줄 간격이 이렇게 좁았나?\n나뭇가지에 흠을 세 개 낸다. 장터 기둥에 대 보면 알겠다.',
    thanks: '나　모아 씨, 창고에 있던 장부 봤어요. 이 물동이로 여섯 집에 물을 나르셨어요?\n모아　저 혼자 어떻게 해요. 솔이 저쪽 손잡이를 잡고 둘이 낑낑대며 다녔죠.\n나　손도장에 엄지 끝만 비어 있던데, 다치셨어요?\n모아　그날 줄에 쓸려서요. 솔이 저한테 손도장 말고 발도장 찍으랬는데 그럴 걸 그랬나 봐요.\n나　아, 그래서 단이 이걸 버리자고 해도 안 버리시는구나.\n모아　그 양반, 또 그 소리예요? 자, 이 모자 좀 써 봐요. 눈에 해가 다 들어가겠네.',
    goal: '광장 우물 옆 물동이 확인', action: '사과 옆에 그어진 선 재기',
  },
  {
    title: '한 손으로 드는 짐', giver: 'caretaker', target:'windmill',
    reportNote: '풍차에서 포대 끈을 풀어 봤다. 나무 조각을 옆으로 눕히면 된다. 신발에 묻은 밀가루부터 털고 가야지.',
    inspect: '밀가루 포대 위에 납작한 나무 조각이 달려 있다. 구멍 두 개에 끈 하나가 지나간다.\n나　이쪽으로 세우니까 딱 걸리네. 그럼 옆으로 눕히면…\n포대가 툭 내려앉는다. 신발에 밀가루가 하얗게 묻었다.\n나　아이고. 선을 하나 그어 놓고 해야겠다. 이만큼만 내리게.', action: '밀가루 포대 들어 보기', report: 'trainer', item: 'guard-pauldrons',
    story: '모아　모자끈이 헐겁죠? 옆에 나무 조각을 턱 밑까지 밀어 올려 봐요.\n나　아, 이렇게요? 손을 놔도 안 내려오네요.\n모아　서쪽 풍차에서 밀가루 포대 나를 때도 저걸 써요. 훨씬 큰 걸로요.\n나　단이 어깨끈 길이를 혼자 못 맞춰서 늘 옆 사람을 부르던데요.\n모아　맞다, 그 손목. 풍차에 가서 어떻게 달았는지 보고 단한테도 좀 알려 줘요.',
    thanks: '나　한번 메 보세요. 어깨 쪽에 나무 조각 보이죠? 그걸 쭉 당겨 보세요.\n단　어, 잠깐만요. 너무 올라갔다. 어떻게 풀어요?\n나　옆으로 살짝 눕히면 내려와요. 풍차에서 밀가루 포대로 해 봤어요.\n단　이거 좋네요. 저도 팔 안 아프고요. 이쪽 어깨받이에도 달아 드릴게요.',
    goal: '서쪽 풍차에서 포대 끈 살펴보기',
  },
  {
    title: '손목에 댈 가죽', giver: 'trainer', target: 'workshop', report: 'trainer', item: 'guard-bracers',
    reportNote: '낡은 고삐를 본떠 새 가죽을 잘랐다. 작업대 밑에서 나온 까만 털도 단에게 보여 줘야겠다.',
    story: '단　손목이 벌써 벌게졌네요. 포대를 몇 번이나 들어 본 거예요?\n나　두 번이요. 세 번인가? 끈이 살에 닿아서 좀 따가워요.\n단　남쪽 초지에 바퀴 부러진 수레 있죠? 거기 말 고삐에 덧댄 가죽이 딱 좋은데.\n나　그걸 떼어다 써도 돼요?\n단　오래돼서 못 써요. 그걸 본으로 삼아 작업대 밑에 있는 새 가죽을 잘라 와요.',
    inspect: '나　낡은 고삐를 여기다 대고… 이만큼이면 양쪽 손목에 다 두르겠다.\n가죽을 자르다 손끝이 따끔해진다. 작업대 밑에서 검고 뻣뻣한 털이 한 움큼 나온다.',
    thanks: '단　자, 손을 한번 쥐었다 펴 봐요. 어디 걸리는 데 없어요?\n나　편해요. 근데 이 까만 털은 뭘까요? 아까 작업대 밑에서 나온 건데.\n단　어디 봐요. 끝이 이렇게 갈라졌네. 류가 자루를 잃어버렸다며 딱 이런 걸 보여 줬어요.',
    goal: '작업장에서 가죽 조각 회수', action: '가죽 조각 챙기기',
  },
  {
    title: '멧돼지가 끌고 간 자루', giver: 'trainer', loot: 'boar', report: 'trainer', item: 'guard-trousers',
    reportNote: '자루 조각 여덟 장을 찾았다. 죄다 구멍이 났는데 성한 데만 골라 쓰면 될까?',
    story: '단　어제 류가 작업장 문을 열어 놨다가 멧돼지한테 자루를 통째로 뺏겼대요.\n나　먹을 게 들었어요?\n단　그랬으면 류가 이렇게까지 속상해하진 않았죠. 순찰복 지으려고 여덟 집에서 모아 둔 천이에요.\n나　아, 모아 씨가 찾던 게 그거구나. 지금쯤 다 찢어졌을 텐데요.\n단　귀퉁이에 그림이 하나씩 있어요. 멧돼지를 잡고 털에 걸린 것까지 찾아봐요. 여덟 장이면 돼요.',
    thanks: '나　여덟 장은 다 찾았는데 구멍이 숭숭 났어요. 이걸로 옷을 지을 수 있겠어요?\n단　여기 성한 데를 접어서 무릎에 대 볼까요? 바지엔 이만하면 돼요.\n나　잠깐만요. 거기 바늘 안 빼셨어요? 자꾸 반짝이는데.\n단　바늘은 제 손에 있는데요. 어디 봐요.',
    goal: '멧돼지를 잡고 자루 조각 8장 모으기',
  },
  {
    title: '소매 끝의 강아지', giver: 'trainer', delivery: true, report: 'caretaker', item: 'guard-tunic',
    reportNote: '덧문을 다 닫아도 천 한쪽이 반짝였다. 모아 씨한테 가져가서 뭘로 꿰맨 건지 물어봐야겠다.',
    story: '단　창문 좀 닫아 주실래요? 저쪽 덧문까지요.\n나　이제 아무것도 안 보여요. 어? 거기 조그만 게 아직 반짝이네요.\n단　저도 보여요. 해가 비쳐서 그런 줄 알았는데.\n나　강아지가 그려진 조각이죠? 그건 제가 모아 씨한테 갖다드릴게요.',
    thanks: '모아　그 조각 찾았어요? 소매만 달면 다 되는데. 팔 이리 줘 봐요.\n나루　강아지 코도 보이죠? 실이 모자라서 그건 제가 다른 걸로 달았어요.\n나　나루야, 이거 어디서 났어? 불을 꺼도 반짝이더라.\n나루　동쪽 물레방아에서요. 담비 꼬리에 감겨 있길래 풀어 줬어요.\n나　그 담비 또 걸리면 어쩌지? 물레방아에 뭐가 걸려 있나 가 봐야겠다.\n모아　그럼 이 가방도 가져가요. 옆에 주머니를 하나 더 달았어요.',
    goal: '우물지기 모아에게 마지막 천 조각 전달',
  },
];

const stops = {
  3:[null,
    {target:'market',goal:'서쪽 장터 기둥의 사과 표시 확인',action:'기둥에 나뭇가지 대기',inspect:'기둥에 새겨진 사과 옆에 나뭇가지를 대 보니 세 줄이 꼭 맞는다.\n나　세 줄 옆에 글씨가 있었네. 흙 좀 닦아 보자.\n기둥의 글씨　큰물 때 나눠 쓴 물동이. 누가 가져갔는지는 남쪽 사과즙 창고 장부에 적어 뒀음.'},
    {target:'press',goal:'사과즙 창고의 침수 장부 읽기',action:'마른 장부 펼치기',inspect:'큰물로 샘이 흙탕물이 된 날, 여덟 집 중 두 집만 우물에 왔다. 배달 칸에는 여섯 쌍의 손도장이 찍혀 있다.\n나　한쪽은 엄지가 살짝 비었네. 마지막 장에도 같은 자국이 있어.\n장부 아래에 두 이름이 적혀 있다. 우물지기 모아, 숲지기 솔.'}],
  5:[{target:'cart',goal:'남쪽 수레 고삐 회수',action:'고삐 풀기',inspect:'부러진 바퀴에 낀 고삐를 빼자 옆판에서 아이 손바닥만 한 그림이 드러난다.\n나　왼쪽 뿔에서 오른쪽 뿔까지 줄을 잇고… 이건 나루가 그린 발자국인데?\n나루의 글씨　남쪽 제단에서 길을 잃으면 짧게 둘, 길게 하나. · · ━\n고삐를 둥글게 말아 챙긴다. 작업대 밑에 있는 새 가죽을 이만큼만 잘라 가자.'},null],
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
  '마지막 집 자리가 비었다. 그 옆에 작은 발 하나가 보인다.',
  '강아지 옆에 나루네 집이 있다. 단에게 보여 주자.',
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
      : report ? PLACES[entry.report].name + '에게 보고' : entry.loot ? (entry.loot==='boar'?'멧돼지에게서 자루 조각 ':'들짐승·멧돼지 가죽 ')+game.quests.provisionLoot+' / 8' : (stop(game)??entry).goal,
    next: '보상 · ' + ITEMS[entry.item].name,
    stage: stage === 'offer' ? '수락 가능' : report ? '보고 가능' : '진행 중',
    done: false,
  };
}
