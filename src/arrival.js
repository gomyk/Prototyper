import {HUNT_GOAL} from './rules.js';
import {PLACES} from './world.js';

const reassurance={
  knight:'방패에 받쳐서 마른 돌 위로 옮겼어. 한 토막도 안 젖었어. 발목은 좀 어떠니?',
  beast:'냄새를 맡아 봤어. 마른 솔 냄새가 나더라. 발목이 아픈 거야? 이리 기대.',
  priest:'다 말라 있어. 자, 이쪽에 앉을래? 발목이 얼마나 부었는지 좀 보자.',
  herbalist:'마른 돌 위에 잘 뒀어. 챙겨 온 약초가 있는데, 발목에 좀 대 줄까?',
  rogue:'물에 닿기 직전에 쏙 빼냈지. 발목이 아픈데도 혼자 여기까지 온 거야?',
  hunter:'잘 말랐어. 수레 옆에 네 발자국이 한쪽만 깊더라. 발목은 괜찮니?',
};

export const arrivalLines=[
  ['caretaker','저기요! 방금 동쪽 문으로 들어오셨죠? 길에 장작 수레 한 대 못 보셨어요?'],
  ['player','바퀴가 도랑에 빠진 수레요? 장작이 물에 잠길 것 같아서 옮겨 뒀어요. 주인은 안 보이던데요.'],
  ['caretaker','우리 손자 나루가 아침에 첫 배달을 나갔다가 발을 접질렸어요. 겨우 혼자 돌아왔지 뭐예요.'],
  ['child','할머니, 제가 물어볼게요. 저기… 장작이 젖었어요? 오늘 저녁 빵집 화덕에 넣어야 하는데.'],
  ['player',reassurance.knight],
  ['child','조금 쉬면 괜찮아요. 그런데 수레 덮개는요? 빵집 가는 길을 제가 거기다 꿰맸어요.'],
  ['player','짐승들이 덮개를 물고 달아나더라. 가시덤불을 헤치다가 이 실이 소매에 걸렸어. 네 거니?'],
  ['child','네! 두 번 묶은 데가 집이에요. 혹시 아주 짧은 실이 나와도 버리지 마세요. 거기에도 누가 살아요.'],
  ['caretaker','나루야, 발부터 좀 보자. 동문 밖 짐승 열여섯 마리를 몰아내 주실래요? 털에 걸린 실도 한 마리씩 살펴 주시고요.'],
  ['player','다녀올게. 나루야, 돌아오면 그 짧은 실에 누가 사는지 알려 줄래?'],
];

export function arrivalLine(page,classId){
  if(page===5 && classId==='rogue')return ['child','네. 담벼락을 짚고 왔어요. 그런데 수레 덮개는요? 빵집 가는 길을 제가 거기다 꿰맸어요.'];
  if(page===4 && Object.hasOwn(reassurance,classId))return ['player',reassurance[classId]];
  return arrivalLines[page];
}

export const QUESTION_PAGE=7;
export function askNaru(game){
  if(game.arrival!==QUESTION_PAGE || game.arrivalReply)return false;
  game.arrivalReply=true;
  game.quests.askedNaru=true;
  game.revision++;
  return true;
}

export function openingLine(game){
  if(game.arrival===QUESTION_PAGE && game.arrivalReply)
    return ['child','쉿, 지금은 한창 잘 때예요. 빵 냄새가 나면 한쪽 귀만 살짝 들어요. 이따 제가 보여 드릴게요.'];
  if(game.arrival===arrivalLines.length-1 && game.quests.askedNaru)
    return ['player','그럼 돌아올 땐 살금살금 걸어야겠네. 누가 자고 있는지 같이 보자. 짧은 실도 꼭 챙겨 올게.'];
  return arrivalLine(game.arrival,game.player.classId);
}

export function arrivalScene(page){
  if(page===0)return {key:'square',caption:'그날 오후　·　우물가 마을'};
  if(page===1)return {key:'cart',caption:'조금 전　·　동문 밖'};
  return {key:'talk',caption:''};
}

// Compose in world coordinates so actors and foreground retain their depth.
export function arrivalCamera(view,player,width,height,amount) {
  if(!amount)return view;
  const a=amount*amount*(3-2*amount);
  const zoom=view.zoom+(Math.max(view.zoom*1.65,Math.min(width/155,height/151,3.9))-view.zoom)*a;
  const centerX=(PLACES.caretaker.x+player.x)/2;
  const centerY=(PLACES.caretaker.y+player.y)/2-28;
  const originX=view.x+width/(2*view.zoom);
  const originY=view.y+height/(2*view.zoom);
  return {
    zoom,
    x:originX+(centerX-originX)*a-width/(2*zoom),
    y:originY+(centerY-originY)*a-height*(.5-.145*a)/zoom,
  };
}

const trioWidth=player=>player.classId==='beast'?94:86;
const trioDepth=16;

// Mirror the two adults around Naru, without moving their saved positions.
export function trioShift(player,point,amount){
  const dx=player.x-point.x,dy=player.y-point.y;
  return {
    x:(dx<0?-1:1)*Math.max(0,trioWidth(player)-Math.abs(dx))*amount/2,
    y:-Math.sign(dy)*Math.max(0,Math.abs(dy)-trioDepth)*amount/2
  };
}

// The dialogue occupies the lower part of portrait screens and the right of short landscapes.
export function conversationCamera(view,player,point,w,h,amount,trio=false) {
  if(!point || !amount)return view;
  const side=h<=510 && w>=520;
  const width=side?w*.39:w, height=side?h:h*.36;
  const t=amount*amount*(3-2*amount);
  const site=point.kind!=='person';
  const fit=trio ? Math.min(width/(Math.max(trioWidth(player),Math.abs(player.x-point.x))+78),
    height/(trioDepth+94),4) : Math.min(width/(Math.max(site?0:52,Math.abs(player.x-point.x))+92),height/(Math.abs(player.y-point.y)+(site?150:94)),4);
  const zoom=view.zoom+(fit-view.zoom)*t;
  const centerX=(player.x+point.x)/2, centerY=(player.y+point.y)/2-(site?52:28);
  return {zoom,
    x:view.x+(centerX-width/(2*zoom)-view.x)*t,
    y:view.y+(centerY-height/(2*zoom)-view.y)*t};
}

// Only crossing a new story beat by hand can play the cue. Restoring a
// page, resizing the display and rereading an earlier page are silent.
export function newOpeningCues(startPage){
  let furthest=startPage;
  return page=>{
    if(page<=furthest)return;
    furthest=page;
    if(page===1)return 'cart-wood';
    if(page===5)return 'map-cloth';
  };
}

export function storyBookmark({arrival,arrivalReply,quests:q}){
  if(Number.isInteger(arrival) && arrival>=0 && arrival<arrivalLines.length){
    const scene=arrival===0?'모아의 부름':arrival===1?'동문 밖 수레':
      arrival===QUESTION_PAGE && arrivalReply?'나루의 귓속말':'나루의 첫 배달';
    return scene+' · '+(arrival+1)+'/'+arrivalLines.length;
  }
  if(q?.hunt==='hunt'){
    if(q.huntLoot>=HUNT_GOAL && q.huntKills>=HUNT_GOAL)return '모아에게 순찰 보고';
    return '나루의 실밥 · '+q.huntLoot+'/'+HUNT_GOAL;
  }
  if(q?.hunt==='done')return q.well==='restored'?'다시 물이 흐르는 우물':'첫 순찰을 마친 날';
  return '';
}
