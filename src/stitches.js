import {HUNT_GOAL} from './rules.js';

const discoveries=[
  '집 앞에서 길이 오른쪽으로 꺾인다.',
  '실을 맞대니 길이 한 뼘 돌아간다.',
  '개울 위 널빤지 네 장이 이어졌다.',
  '짧은 실은 장갑 안에 챙겼다.',
];
const interval=HUNT_GOAL/discoveries.length;
export const THREAD_XP=4;
export function threadReward(count){
  return count>0 && count<=HUNT_GOAL && count%interval===0 ? THREAD_XP : 0;
}
function clueAt(found,asked){
  if(asked && found===2)return '비워 둔 한 뼘… 한쪽 귀를 든다던 그 자리일까?';
  return discoveries[found-1];
}
export function threadNote(count,asked=false){
  const found=Math.floor(count/interval);
  const clue=found?clueAt(found,asked):'실 끝의 두 매듭이 나루의 집이다.';
  const next=count<HUNT_GOAL?' · '+(interval-count%interval)+'땀 뒤 경험치 +'+THREAD_XP:'';
  return '나루의 배달길 '+found+'/'+discoveries.length+' · '+clue+next;
}

export function threadClue(count,asked=false){
  if(count===1)return '끝에 매듭이 두 개다.';
  return threadReward(count)?clueAt(count/interval,asked):'';
}

// Two loops and a loose end, like the double knots on Naru’s cart cover.
export function paintKnot(canvas){
  canvas.width=canvas.height=64;
  const ctx=canvas.getContext('2d');
  ctx.lineCap='round';
  ctx.strokeStyle='#edcf98';
  ctx.lineWidth=5;
  ctx.beginPath();
  ctx.moveTo(7,53);
  ctx.bezierCurveTo(3,30,38,45,25,30);
  ctx.bezierCurveTo(7,14,15,59,39,30);
  ctx.bezierCurveTo(56,9,22,10,33,30);
  ctx.bezierCurveTo(42,43,58,19,56,9);
  ctx.stroke();
}

// An optional exchange while the well still has its own quest.
export function patrolVisit({hunt,huntLoot,huntKills,askedNaru}){
  if(hunt!=='hunt' || huntLoot>=HUNT_GOAL)return '';
  const reminder=huntKills>huntLoot
    ? '나루　털을 결 반대로 살짝 빗어 보세요. 빗살에 실이 걸릴 거예요.'
    : '모아　동문 나설 때 돌길로 가세요. 수레바퀴가 빠진 데는 아직 진창이에요.';
  const visit=huntLoot===0
    ? '나루　제가 어떻게 실을 찾는지 보여 드릴게요. 할머니 빗 좀 보세요.\n나　빗살 사이에 뭐가 끼었네. 이거랑 같은 실을 찾으면 되니?\n나루　네. 끝에 매듭이 두 개면 제 거예요.'
    : huntLoot<HUNT_GOAL/2
    ? '나루　아, 여기 두 번 묶인 데 좀 보세요. 이 집 다음에 개울이 나와요.\n나　네가 길을 잘 외웠네. 그럼 왜 지도를 그렸어?\n나루　다음에 배달 갈 사람은 모르잖아요. 제가 아는 길을 다 넣어 주려고요.'
    : askedNaru
    ? '나　길이 여길 빙 돌아가네. 한쪽 귀만 쫑긋 세운다는 애가 여기 있니?\n나루　목소리 좀 낮춰요. 자다가 깨면 또 제 수레를 쫓아온단 말이에요.'
    : '나루　이리 좀 줘 보세요. 실 끝을 여기다 대면…\n나　여기서 바로 건너가면 되는데 왜 길을 휘어 놨어?\n나루　그 자리는 비워 둬야 해요. 짧은 실까지 찾아오시면 제가 보여 드릴게요.';
  return visit+'\n'+reminder;
}

export function keptThread({hunt,huntLoot,huntKills}){
  if(hunt!=='hunt' || !huntLoot)return '';
  const count=huntLoot+'/'+HUNT_GOAL;
  if(huntLoot>=HUNT_GOAL && huntKills>=HUNT_GOAL)return '실밥 '+count+' · 이제 모아에게 돌아가자.';
  return '나루에게 줄 실밥은 무사하다 · '+count;
}
