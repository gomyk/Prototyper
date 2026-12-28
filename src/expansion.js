import { slotLearned } from './techniques.js';
import { huntingGround } from './habitats.js';
import { voices } from './chronicle.js';
import { FIELD_SKILLS } from './field-skills.js';
import { FOREST_PASS, PLACES, INTERACTION_RANGE, distance } from './world.js';
import { ITEMS, grantGear, ownsGear } from './items.js';
import { provisionQuests } from './provisions.js';
import { gainXp, notify, xpToLevel } from './state.js';

export const RESTORATION_STEPS = ['locked', 'trace', 'hunt', 'loot', 'seed', 'restored'];
export const FOREST_STEPS = ['enter', 'intro', 'scout', 'inspect', 'report', 'boss', 'final', 'done'];
export const ECHO_RADIUS = 212;
const trace=[
  ['mill','물레방아에 걸린 실 풀기','톱니가 맞물릴 때마다 소매가 조금씩 당겨진다. 물레방아에 실 한 올이 감겨 있다.\n나　여기였구나. 날개가 물 밖으로 올라올 때 풀어야겠어.\n깨진 날개 끝에서 물방울 하나가 떨어진다. 물 위에는 배 한 척이 비친다.\n나　강 위에는 아무것도 없는데… 저 뱃머리, 갈대밭에 처박힌 배랑 똑같아.','실을 풀자 물 아래 작은 배가 비쳤다.'],
  ['skiff','난파선의 매듭 맞추기','갈대에 묻힌 난파선은 뱃머리가 반쯤 잘려 있다. 물에 비쳤던 배는 멀쩡했다.\n나　밧줄은 성하네. 여덟 번째 고리가 풀렸어. 풍차에서처럼 반대로 감으면…\n매듭 사이에서 꽃잎이 한 장 떨어진다. 마른 갑판에 닿자 물결이 번진다.\n나　여기서 흰 꽃이 피는 곳은 저 샘가뿐이야.','매듭을 묶자 흰꽃나무에 방울이 맺혔다.'],
  ['spring','흰꽃나무 샘에 귀 기울이기','젖은 발자국 한 줄이 샘에서 끝난다. 물 아래 작은 담비 한 마리가 고개를 든다.\n나　가만있어 봐. 한 마리인 줄 알았는데…\n꼬리 하나가 움직이자 조금씩 늦게 따라 움직이는 꼬리가 일곱 개 더 보인다.\n나　나루가 풀어 줬다는 실이 아직 걸려 있어. 먼저 저 잔상부터 하나씩 걷어 내자.','여덟 겹의 발소리! 일곱 잔상과 담비에서 빛실을 거두자.']
];
export function traceSite(game){return trace[game.quests.traceStep][0];}
function currentEcho(game){return game.monsters.find(m=>m.thread===game.quests.echoCount && m.kind==='echo');}
const mantle = 'well-mantle';
const boots = 'grove-boots';

export function forestOpen(game) {
  return game.quests.restore === 'restored' && game.player.level >= 5;
}

export function isForestMonster(kind) {
  return kind === 'moss' || kind === 'briar' || kind === 'forestboss';
}

export function isBoss(kind) {
  return kind === 'elite' || kind === 'forestboss';
}

export function expansionMonsterActive(game, monster) {
  if (monster.kind === 'echo') return game.quests.restore === 'hunt' && monster.thread===game.quests.echoCount;
  if (monster.seal!==undefined) return forestOpen(game) && game.quests.forest==='boss' && monster.seal===game.quests.seals;
  if (monster.kind==='forestboss' && game.quests.forest==='boss' && game.quests.seals<7)return false;
  return !isForestMonster(monster.kind) || forestOpen(game);
}

export function revealRestoration(game) {
  if (game.quests.restore !== 'locked' || game.quests.provisionIndex < provisionQuests.length || game.quests.hunt !== 'done') return false;
  game.quests.restore = 'trace';
  if (game.pinnedQuest === 'provision') game.pinnedQuest = null;
  game.revision++;
  return true;
}

export function stepExpansion(game) {
  const { player, quests } = game;
  
  if (forestOpen(game) && quests.forest === 'enter' && player.y < -50) {
    quests.forest = 'intro';
    notify(game, '겹빛 숲에 들어섰습니다. 숲지기 솔에게서 회색 수풀의 이야기를 들어보세요.');
    game.revision++;
  }
}

export function onExpansionKill(game, monster) {
  const { quests } = game;
  if(monster.seal!==undefined && quests.forest==='boss' && monster.seal===quests.seals){
    quests.seals++;
    return quests.seals===7?'일곱 봉인이 풀렸습니다. 숲 입구 북동쪽 그늘뿔에게 돌아가세요.':'파수꾼의 봉인 해제 · '+quests.seals+' / 7';
  }
  if (monster.kind === 'echo' && quests.restore === 'hunt') {
    quests.restore = 'loot';
    return '쓰러진 자리에서 빛실을 거두세요.';
  }
  if (quests.forest === 'scout' && (monster.kind === 'moss' || monster.kind === 'briar')) {
    quests.forestKills = Math.min(16, quests.forestKills + 1);
    if (quests.forestKills === 16) {
      quests.forest = 'inspect';
      return '숲의 짐승을 살폈습니다. 북쪽 해시계 회랑의 시계탑을 조사하세요.';
    }
    return '숲의 짐승 조사 · ' + quests.forestKills + ' / 16';
  }
  if (quests.forest === 'boss' && quests.seals===7 && monster.kind === 'forestboss') {
    quests.forest = 'final';
    return '그늘뿔이 놓아준 빛이 수풀로 돌아갑니다. 숲지기 솔에게 보고하세요.';
  }
  return '';
}

export function collectEchoSeed(game) {
  if (game.quests.restore !== 'loot') return false;
  if(game.quests.echoCount<7){
    game.quests.echoCount++;
    game.quests.restore='hunt';
    game.soundEvents.push('loot');
    notify(game,'빛실 회수 · '+game.quests.echoCount+' / 8 · 다음 발자국을 따라가세요.');
    game.revision++;
    return true;
  }
  game.quests.restore = 'seed';
  game.soundEvents.push('loot');
  notify(game, '빛실 씨앗 획득 · 광장 우물의 물길에 심을 수 있습니다.');
  game.revision++;
  return true;
}

function storyReward(game, base, minimumLevel) {
  let needed = -game.player.xp;
  for (let level = game.player.level; level < minimumLevel; level++) needed += xpToLevel(level);
  return Math.max(base, needed);
}

function storyExperience(game, base, minimumLevel) {
  const amount = storyReward(game, base, minimumLevel);
  gainXp(game, amount);
  return amount;
}

function claimMantle(game) {
  if (game.quests.mantleClaimed) return false;
  if (!ownsGear(game.player, mantle) && !grantGear(game.player, mantle)) return false;
  game.quests.mantleClaimed = true;
  game.revision++;
  return true;
}

export function canPlantEchoSeed(game) {
  return game.quests.restore === 'seed' && distance(game.player, PLACES.well) <= INTERACTION_RANGE;
}

export function plantEchoSeed(game) {
  if (!canPlantEchoSeed(game)) return false;
  const { quests } = game;
  quests.restore = 'restored';
  quests.well = 'restored';
  quests.forest = 'enter';
  game.pinnedQuest = 'forest';
  const amount = storyExperience(game, 110, 5);
  const claimed = claimMantle(game);
  game.effects.push({ type: 'restore', x: PLACES.well.x, y: PLACES.well.y, life: 2.8, duration: 2.8, restoresWorld: true });
  game.storyBeat = { title: '우물가에 돌아온 빛',
    text: voices.planting,
    until: game.time + 5 };
  notify(game, '우물가 복원 · 경험치 +' + amount + (claimed ? ' · 우물빛 어깨덮개 획득' : ' · 모아에게 어깨덮개 보상 보관'));
  game.soundEvents.push('quest-complete');
  game.revision++;
  return true;
}

const restoreText = {
  trace: ['장부의 마지막 기록', '동쪽 샘터에서 실의 흔적 찾기', 'search'],
  hunt: ['빛실 담비', '빛실 담비 처치 후 시체 조사', 'loot'],
  loot: ['빛실 담비', '빛실 담비의 시체에서 씨앗 얻기', 'loot'],
  seed: ['빛실 씨앗', '광장 우물에 빛실 씨앗 심기', 'interact'],
};

export function expansionObjective(game, id) {
  const { quests } = game;
  if (id === 'restore') {
    const step = restoreText[quests.restore];
    if (!step) return null;
    let [title, text, action] = step;
    if(quests.restore==='trace')text=trace[quests.traceStep][1]+' · '+(quests.traceStep+1)+'/3';
    if(['hunt','loot'].includes(quests.restore))text=(quests.restore==='loot'?'시체에서 빛실 회수':quests.echoCount===7?'마지막 담비 처치 후 조사':'담비 잔상 처치 후 조사')+' · '+quests.echoCount+'/8';
    const echo = currentEcho(game);
    const point = quests.restore === 'trace' ? PLACES[traceSite(game)] : quests.restore === 'seed' ? PLACES.well
      : quests.restore === 'loot' ? game.drops.find(drop => drop.echo) ?? echo?.home : echo;
    return { id, title, text, action, point, stage: quests.restore === 'seed' ? '사용 가능' : '진행 중', done: false };
  }
  if (id !== 'forest' || !forestOpen(game) || quests.forest === 'done') return null;
  const { forest, forestKills } = quests;
  let title = '겹빛 숲의 첫 걸음';
  let text = '겹빛 숲 초입에서 숲지기 솔 만나기';
  let point = PLACES.ranger;
  let action = 'interact';
  if (forest === 'enter') {
    text = '마을 북쪽 방울다리를 건너 겹빛 숲에 들어가기';
    point = FOREST_PASS;
    action = 'travel';
  } else if (forest === 'scout') {
    text = '숲의 짐승 처치 ' + forestKills + ' / 16';
    point = huntingGround(game,m=>isForestMonster(m.kind));
    action = 'kill';
  } else if (forest === 'inspect') {
    title = '멎어버린 빛';
    text = '회색 수풀에서 빛이 멎은 나무 조사';
    if(!quests.towerRead)text='해시계 회랑의 무너진 시계탑 조사';
    point = quests.towerRead?PLACES.graytree:PLACES.tower;
    action = 'search';
  } else if (forest === 'report') {
    title = '멎어버린 빛';
    text = '나무에서 발견한 흔적을 숲지기 솔에게 보고';
  } else if (forest === 'boss') {
    title = '그늘뿔이 품은 빛';
    text = '숲 입구 북동쪽 그늘뿔 수호수 처치';
    if(quests.seals<7)text='해시계 파수꾼의 봉인 해제 · '+quests.seals+'/7';
    const boss = game.monsters.find(monster => quests.seals<7 ? monster.seal===quests.seals : monster.kind === 'forestboss');
    point = boss?.health > 0 ? boss : boss?.home;
    action = 'kill';
  } else if (forest === 'final') {
    title = '그늘뿔이 품은 빛';
    text = '그늘뿔의 사연을 숲지기 솔에게 보고';
  }
  return { id, title, text, point, action, stage: ['report', 'final'].includes(forest) ? '보고 가능' : '진행 중', done: false };
}

export function expansionPlace(game, id) {
  const { quests } = game;
  if(quests.restore==='trace' && id===traceSite(game)){
    const [,label,text]=trace[quests.traceStep];
    return {text,actions:[{id:'exp-trace',label,emphasis:'primary',detail:'물길 조사 '+(quests.traceStep+1)+' / 3'}]};
  }
  if(id==='tower' && quests.forest==='inspect' && !quests.towerRead)
    return {text:'해시계 곁에 바늘이 부러져 있다. 뒷면에 나무 한 그루와 여덟 매듭이 새겨져 있다.\n나　종이를 대고 문지르면… 나무 한쪽에 패인 자국까지 나오네.\n처음 뜬 자국 옆으로 똑같은 선이 두 겹 더 드러난다.\n나　종이는 움직이지 않았는데. 이대로 가져가서 숲 서쪽 나무에 맞춰 보자.',actions:[{id:'exp-tower',label:'바늘의 탁본 뜨기',emphasis:'primary',detail:'회색 나무와 대조'}]};
  if (id === 'well' && quests.restore === 'seed') return {
    text: voices.seed,
    actions: [{ id: 'exp-plant', label: '우물에 빛실 씨앗 심기', emphasis: 'primary', detail: '우물가에서 방울 소리 확인' }],
  };
  if (id === 'caretaker' && quests.restore === 'restored' && !quests.mantleClaimed) return {
    text: '모아　잠깐만요. 저 지붕 좀 봐요. 빵집이랑 작업장이랑, 늘 같은 기와를 쓴 줄 알았는데…\n나　저도 그래요. 그런데 멀리서도 어느 집인지 금방 알겠어요.\n모아　아차, 이웃들이 당신 몫으로 어깨덮개를 지었어요. 가방 한 칸만 비워 줘요.',
    actions: [{ id: 'exp-mantle', label: '우물빛 어깨덮개 받기', gear: mantle, detail: '모아가 맡아 둔 복원 보상' }],
  };
  if (!forestOpen(game)) return null;
  if(id==='caretaker' && quests.forest==='done')return {text:voices.homecoming,actions:[]};
  if (id === 'graytree') {
    const ready = quests.forest === 'inspect' && quests.towerRead;
    if(!ready && !quests.towerRead)return {
      text:'나무껍질 사이로 낡은 끈이 늘어져 있다.\n나　덜컥 당겼다간 끊어지겠어. 매듭이 어떻게 묶였는지부터 확인하자.',actions:[],
    };
    return { text: voices.tree,
      actions: ready ? [{ id: 'exp-tree', label: '빛이 멎은 나무 살펴보기', detail: '경험치 +' + storyReward(game,64,7) + ' · 숲지기 솔에게 보고', emphasis: 'primary' }] : [] };
  }
  if (id !== 'ranger') return null;
  const script = {
    enter: ['솔　우물에서 오셨어요? 다리 한가운데에서 뭘 들었는지 말해 봐요.\n나　이쪽에서 방울이 한 번 울렸어요.\n솔　그럴 리가… 쇠구슬을 빼 놨는데. 숲에서 소리가 끊기는 곳을 찾아야겠어요. 짐승 열여섯 마리를 상대할 기술부터 알려 드릴게요.', '솔의 이야기 듣기', 'exp-intro'],
    intro: [voices.ranger, '숲의 의뢰 받고 두 번째 기술 배우기', 'exp-intro'],
    scout: ['솔　큰물 뒤로 모아와 전 방울로 안부를 물었어요. 모아가 한 번 울리면 저는 두 번 답했죠.\n나　그런데 오늘은 한 번만 돌아왔어요.\n솔　그래서 마음에 걸려요. 이끼뿔 토끼와 가시등 멧돼지를 합쳐 열여섯 마리예요. 쓰러진 자리에 빛이 남는지 봐 주세요.'],
    inspect: ['솔　북서쪽에 껍질이 갈라진 나무가 있어요. 그 옆을 지나면 늘 방울이 잠잠해지죠.\n나　나무를 어떻게 알아보죠?\n솔　해시계 회랑의 시계탑에 그 나무를 새긴 바늘이 남아 있어요. 탁본을 떠서 나무에 맞춰 보세요.'],
    report: [voices.boots, '보고하고 길잡이 장화 받기', 'exp-boots'],
    boss: ['솔　그늘뿔은 큰물 때 물에 쓸려 가던 씨앗을 뿔에 걸어 건져 냈어요.\n나　지금도 지키려고 그러는 거라면요?\n솔　그럴지도 모르죠. 하지만 끈이 뿔에 감긴 채로 계속 조여들고 있어요. 먼저 해시계의 파수꾼 일곱을 막아 주세요.\n나　봉인이 풀리면 북동쪽 둔덕으로 갈게요.\n솔　뿔을 낮추면 옆으로 피하세요. 정면에서 힘으로 버티긴 어려워요.'],
    final: [voices.ending, '그늘뿔 조사 보고하기', 'exp-finish'],
    done: ['솔　저기요. 방금 들었죠? 이번엔 우물에서 두 번 울렸어요.\n나　모아 어르신도 우리가 여기 있다는 걸 아시겠네요.\n솔　다녀오세요. 전 여기 남아서 이름을 적을게요. 혹시라도 제가 잊어버린 사람이 있으면, 돌아와서 꼭 말해 줘요.'],
  }[quests.forest];
  if (!script) return null;
  const [text, label, action] = script;
  const skill = FIELD_SKILLS[game.player.classId];
  const detail = {
    'exp-intro': skill.name + ' · ' + skill.description + ' · 경험치 +' + storyReward(game,50,6),
    'exp-boots': '희귀 · 겹빛 길잡이 장화 · 경험치 +' + storyReward(game,75,8) + ' · 다음 목표는 해시계의 일곱 파수꾼',
    'exp-finish': '겹빛 숲의 서장 완료 · 경험치 +' + storyReward(game,120,10),
  }[action];
  return { text, actions: action ? [{ id: action, label, emphasis: 'primary', detail,
    gear: action === 'exp-boots' ? boots : undefined }] : [] };
}

export function performExpansion(game, action) {
  const { quests } = game;
  if (action === 'exp-plant') return plantEchoSeed(game);
  if(action==='exp-trace' && quests.restore==='trace'){
    const result=trace[quests.traceStep][3];
    if(quests.traceStep===2)quests.restore='hunt';
    else quests.traceStep++;
    notify(game,result+' · '+expansionObjective(game,'restore').text);
    game.soundEvents.push('quest-next');
  } else if(action==='exp-tower' && quests.forest==='inspect'){
    quests.towerRead=true;
    notify(game,'회색 수풀의 나무에 탁본을 대 보세요.');
    game.soundEvents.push('quest-next');
  } else if (action === 'exp-mantle') {
    if (!claimMantle(game)) {
      notify(game, '가방 한 칸을 비운 뒤 모아에게 다시 말을 걸어 주세요.');
      return false;
    }
    notify(game, ITEMS[mantle].name + ' 획득');
    game.soundEvents.push('quest-complete');
  } else if (action === 'exp-intro') {
    quests.forest = 'scout';
    quests.secondSkill = true;
    const slot=slotLearned(game.player,'field');
    const xp = storyExperience(game, 50, 6);
    notify(game, FIELD_SKILLS[game.player.classId].name + ' 습득 · '+(slot<0?'기술서에서 등록':(slot+1)+'번 칸 등록')+' · 경험치 +' + xp);
    game.soundEvents.push('quest-accept');
  } else if (action === 'exp-tree') {
    quests.forest = 'report';
    const xp = storyExperience(game, 64, 7);
    notify(game, '나무의 틈을 조사했습니다 · 경험치 +' + xp);
    game.soundEvents.push('quest-next');
  } else if (action === 'exp-boots') {
    if (!ownsGear(game.player, boots) && !grantGear(game.player, boots)) {
      notify(game, '가방 한 칸을 비운 뒤 길잡이 장화를 받으세요.');
      return false;
    }
    quests.forest = 'boss';
    const xp = storyExperience(game, 75, 8);
    notify(game, ITEMS[boots].name + ' 획득 · 경험치 +' + xp);
    game.soundEvents.push('quest-complete');
  } else if (action === 'exp-finish') {
    quests.forest = 'done';
    if (game.pinnedQuest === 'forest') game.pinnedQuest = null;
    const xp = storyExperience(game, 120, 10);
    notify(game, '1장 완료 · 경험치 +' + xp + ' · 우물가에서 나루에게 지도를 보여 주세요.');
    game.soundEvents.push('quest-complete');
  } else return false;
  game.revision++;
  return true;
}
