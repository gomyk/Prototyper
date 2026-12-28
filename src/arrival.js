import {PLACES} from './world.js';

export const arrivalLines=[
  ['caretaker','저기요! 방금 동문으로 들어오셨죠? 길에 장작 수레 한 대 못 보셨어요?'],
  ['player','바퀴가 도랑에 빠진 수레요? 장작이 물에 잠길 것 같아서 옮겨 뒀어요. 주인은 안 보이던데요.'],
  ['caretaker','우리 손자 나루가 아침에 첫 배달을 나갔다가 발을 접질렸어요. 겨우 혼자 돌아왔지 뭐예요.'],
  ['child','할머니, 제가 물어볼게요. 저기… 장작이 젖었어요? 오늘 저녁 빵집 화덕에 넣어야 하는데.'],
  ['player','마른 돌 위에 쌓아 뒀어. 너야말로 발목은 괜찮니?'],
  ['child','조금만 디디면 돼요. 혹시 수레 덮개도 보셨어요? 제가 빵집 가는 길을 거기다 꿰맸거든요.'],
  ['player','짐승들이 물고 가 버렸어. 내 소매에 걸린 이 실도 네 거니? 끝에 매듭이 둘이네.'],
  ['child','네! 두 번 묶은 데가 집이에요. 혹시 아주 짧은 실이 나와도 버리지 마세요. 거기에도 누가 살아요.'],
  ['caretaker','나루야, 발부터 좀 보자. 동문 밖 짐승 열여섯 마리를 몰아내 주실래요? 털에 걸린 실도 한 마리씩 살펴 주시고요.'],
  ['player','다녀올게. 나루야, 돌아오면 그 짧은 실에 누가 사는지 알려 줄래?'],
];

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
