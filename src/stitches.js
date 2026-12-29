import {HUNT_GOAL} from './rules.js';

const discoveries=[
  '젖은 건 따로 세워 뒀다.',
  '벌써 두 묶음이다. 빵집까지 나를 만하겠다.',
  '나뭇잎을 털어 내니 송진이 손에 묻었다.',
  '장작을 다 모았다. 모아에게 돌아가자.',
];
const interval=HUNT_GOAL/discoveries.length;
export const THREAD_XP=4;
export function threadReward(count){
  return count>0 && count<=HUNT_GOAL && count%interval===0 ? THREAD_XP : 0;
}
function clueAt(found,asked){
  if(asked && found===2)return '밤빵 한 개에 이렇게 손이 많이 가는구나.';
  return discoveries[found-1];
}
export function threadNote(count,asked=false){
  if(count>=HUNT_GOAL)return '장작 묶음 '+discoveries.length+'/'+discoveries.length;
  const found=Math.floor(count/interval);
  const clue=found?clueAt(found,asked):'풀밭에 굴러간 장작을 챙기자.';
  const next=count<HUNT_GOAL?' · '+(interval-count%interval)+'개 더 주우면 경험치 +'+THREAD_XP:'';
  return '장작 묶음 '+found+'/'+discoveries.length+' · '+clue+next;
}

export function threadClue(count,asked=false){
  if(count===1)return '풀밭에서 마른 장작을 주웠다.';
  return threadReward(count)?clueAt(count/interval,asked):'';
}

// Retain the loot icon entry point for older clients.
export function paintKnot(canvas){
  canvas.width=canvas.height=64;
  const ctx=canvas.getContext('2d');
  ctx.lineWidth=3;
  ctx.strokeStyle='#3c2117';
  for(const [x,y] of [[12,38],[31,44],[20,26]]){
    ctx.fillStyle='#aa663b';
    ctx.beginPath();
    ctx.moveTo(x-8,y-5);ctx.lineTo(x+14,y-20);ctx.lineTo(x+23,y-18);
    ctx.lineTo(x+28,y-8);ctx.lineTo(x+6,y+8);ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.arc(x,y,10,0,Math.PI*2);
    ctx.fillStyle='#f6cf92';ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.arc(x,y,4,0,Math.PI*2);ctx.stroke();
  }
}

export function patrolVisit({hunt,huntLoot,huntKills,askedNaru}){
  if(hunt!=='hunt' || huntLoot>=HUNT_GOAL)return '';
  const reminder=huntKills>huntLoot
    ? '나루　풀숲도 좀 봐 주세요. 거기서 장작이 굴러가는 소리가 났거든요.'
    : '모아　동문 나설 때 돌길로 가세요. 아까도 한 사람 미끄러졌어요.';
  const visit=huntLoot===0
    ? '나루　저도 같이 가면 안 돼요?\n나　한쪽 신발은 어쩌고?\n나루　아까는 들어갔는데, 지금은 발이 안 들어가요.'
    : huntLoot<HUNT_GOAL/2
    ? '나루　무겁죠? 제가 들면 두 번은 왔다 갔다 해야 돼요.\n나　그래서 수레를 끌고 간 거야?\n나루　네. 내리막에선 제가 수레보다 느리더라고요.'
    : askedNaru
    ? '나루　밤빵은 가운데가 제일 맛있어요. 밤이 거기 다 있거든요.\n나　그럼 반으로 어떻게 나눠?\n나루　할머니랑 저랑 한쪽씩 잡고 당겨요. 맨날 제가 이겨요.'
    : '나루　이만큼이면 불 피울 수 있죠?\n나　응. 근데 빵이 다 익을 때까진 모자라겠다.\n나루　저번에 안 익은 거 먹었다가 배 아팠어요. 좀 더 기다릴게요.';
  return visit+'\n'+reminder;
}

export function keptThread({hunt,huntLoot,huntKills}){
  if(hunt!=='hunt' || !huntLoot)return '';
  const count=huntLoot+'/'+HUNT_GOAL;
  if(huntLoot>=HUNT_GOAL && huntKills>=HUNT_GOAL)return '장작 '+count+' · 이제 모아에게 돌아가자.';
  return '모아 둔 장작은 그대로다 · '+count;
}
