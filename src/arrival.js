import {HUNT_GOAL} from './rules.js';
import {PLACES} from './world.js';

const reassurance={
  knight:'응. 방패에 얹어 나르니까 금방이던데? 그나저나 발목 좀 봐. 많이 부었네.',
  beast:'젖었나 싶어서 냄새도 맡아 봤어. 솔 냄새만 나던걸. 발목 아프지? 내 어깨 잡아.',
  priest:'응, 아직 말라 있더라. 자, 발목 좀 볼까? 이쪽으로 돌리면 아파?',
  herbalist:'멀쩡해. 너야말로 발목이 퉁퉁 부었네. 마침 약초가 좀 있는데 발라 줄까?',
  rogue:'물에 빠지기 전에 건졌지. 그 발목으로 여기까지 혼자 걸어왔어?',
  hunter:'응. 수레 옆에 발자국이 한쪽만 깊길래 누가 다쳤나 했어. 발목은 좀 어때?',
};

export const arrivalLines=[
  ['caretaker','저기요! 동쪽 문으로 오셨죠? 혹시 길에 장작 수레 한 대 못 보셨어요?'],
  ['player','바퀴가 도랑에 빠진 거요? 물에 빠질 것 같아서 장작 몇 개는 돌 위에 올려놨어요.'],
  ['caretaker','아이고, 고마워라. 우리 나루가 아침에 혼자 배달 가겠다고 나서더니 발을 접질려서 돌아왔어요.'],
  ['child','할머니, 제가 물어볼게요. 저기요, 그 장작 아직 쓸 수 있어요?'],
  ['player',reassurance.knight],
  ['child','가만있으면 안 아파요. 근데 저 오늘 빵집에 장작 갖다주면 빵 하나 받기로 했거든요.'],
  ['player','그래서 장작 걱정부터 했구나. 풀밭에 굴러간 것도 꽤 있던데.'],
  ['child','그거 다 주워 가면 되죠? 제가 어디까지 굴러갔는지 봤어요.'],
  ['caretaker','나루야, 신발 도로 벗어. 아까 보니 짐승들이 길까지 나왔던데, 좀 쫓아 주시겠어요? 그래야 장작을 줍죠.'],
  ['player','제가 갈게요. 나루야, 넌 여기서 빵집 가는 길 좀 그려 놓을래?'],
];

export function arrivalLine(page,classId){
  if(page===5 && classId==='rogue')return ['child','네. 담벼락을 짚고 왔어요. 오늘 빵집에 장작 갖다주면 빵 하나 받기로 했는데…'];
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
    return ['child','밤빵이요. 할머니는 밤을 안 좋아하셔서 빵 속에 든 밤은 다 저한테 주세요.'];
  if(game.arrival===arrivalLines.length-1 && game.quests.askedNaru)
    return ['player','제가 다녀올게요. 나루야, 밤빵 받으러 가려면 빵집이 어딘지 알아야겠지? 길 좀 그려 줘.'];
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
export function conversationCamera(view,player,point,w,h,amount,trio=false,panel=null) {
  if(!point || !amount)return view;
  const side=h<=510 && w>=520;
  const width=side?w*.39:w, height=side?h:h*.36;
  const t=amount*amount*(3-2*amount);
  const site=point.kind!=='person';
  if (point.focus) {
    // Use the full painted silhouette, including the roof and the player's feet.
    const frame = point.focus;
    const left = Math.min(player.x-31, point.x-frame.left);
    const right = Math.max(player.x+31, point.x+frame.right);
    const top = Math.min(player.y-75, point.y-frame.top);
    const bottom = Math.max(player.y+6, point.y+frame.bottom);
    const safeW = side && panel ? panel.left : width;
    const safeH = !side && panel ? Math.min(h*.55,panel.top) : height;
    const fit = Math.min((safeW-20)/(right-left),(safeH-20)/(bottom-top),4);
    const zoom = view.zoom+(Math.max(.1,fit)-view.zoom)*t;
    return {zoom,
      x:view.x+((left+right)/2-safeW/(2*zoom)-view.x)*t,
      y:view.y+((top+bottom)/2-safeH/(2*zoom)-view.y)*t};
  }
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
      arrival===QUESTION_PAGE && arrivalReply?'나루의 밤빵':'나루의 첫 배달';
    return scene+' · '+(arrival+1)+'/'+arrivalLines.length;
  }
  if(q?.hunt==='hunt'){
    if(q.huntLoot>=HUNT_GOAL && q.huntKills>=HUNT_GOAL)return '모아에게 순찰 보고';
    return '주운 장작 · '+q.huntLoot+'/'+HUNT_GOAL;
  }
  if(q?.hunt==='done')return q.well==='restored'?'다시 물이 흐르는 우물':'첫 순찰을 마친 날';
  return '';
}
