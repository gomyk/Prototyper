import {PLACES} from './world.js';

export const arrivalLines=[
  ['caretaker','저기요! 동쪽 문으로 들어오신 분! 혹시 길에 장작 수레 한 대 못 보셨어요?'],
  ['player','바퀴 하나가 도랑에 빠진 수레요? 주인이 안 보여서 장작만 길가에 모아 뒀는데요.'],
  ['caretaker','아이고, 거기까지 끌고 왔구나. 우리 손자 나루가 오늘 처음으로 혼자 배달을 나갔거든요.'],
  ['player','혼자요? 그 근처에 짐승이 꽤 많던데, 아이는 돌아왔어요?'],
  ['caretaker','네. 발목을 좀 삐었어요. 한참 울더니 이제는 저녁에 빵집 화덕을 뭘로 때냐고 걱정이에요.'],
  ['player','장작은 제가 쌓아 둔 데서 찾으면 돼요. 그런데 수레 덮개는 벌써 짐승들이 물고 갔던데요.'],
  ['caretaker','그걸 어쩌나. 나루가 길을 외운다고 덮개에 개울이며 다리를 한 땀씩 수놓았어요. 밤마다 제 무릎에 펼쳐 놓고요.'],
  ['player','아, 혹시 끝에 매듭을 두 번씩 묶었나요? 수레를 밀어 보다가 이게 소매에 걸렸어요.'],
  ['caretaker','맞아요! 동문 밖 들판에 있는 짐승 열여섯 마리만 몰아내 주실래요? 쓰러뜨린 짐승마다 털에 걸린 실도 좀 찾아 주세요.'],
  ['player','제가 길을 열고 올게요. 나루한테는 장작이 한 토막도 안 없어졌다고 꼭 전해 주세요.'],
];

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

// The dialogue occupies the lower part of portrait screens and the right of short landscapes.
export function conversationCamera(view,player,point,w,h,amount) {
  if(!point || !amount)return view;
  const side=h<=510 && w>=520;
  const width=side?w*.39:w, height=side?h:h*.36;
  const t=amount*amount*(3-2*amount);
  const site=point.kind!=='person';
  const fit=Math.min(width/(Math.max(site?0:52,Math.abs(player.x-point.x))+92),height/(Math.abs(player.y-point.y)+(site?150:94)),4);
  const zoom=view.zoom+(fit-view.zoom)*t;
  const centerX=(player.x+point.x)/2, centerY=(player.y+point.y)/2-(site?52:28);
  return {zoom,
    x:view.x+(centerX-width/(2*zoom)-view.x)*t,
    y:view.y+(centerY-height/(2*zoom)-view.y)*t};
}
