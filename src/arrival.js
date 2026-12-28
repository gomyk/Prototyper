import {PLACES} from './world.js';

export const arrivalLines=[
  ['caretaker','저기요! 동쪽 문으로 들어오신 분! 잠깐만요. 소매에 그거, 떼지 말고 이리 좀 와 봐요.'],
  ['player','이 실밥 말씀이세요? 문밖에 수레가 한 대 넘어져 있던데, 옆을 지나다 걸렸나 봐요.'],
  ['caretaker','아이고, 역시 그 수레구나. 여기 끝에 매듭 두 개 보이죠? 우리 나루가 묶은 거예요. 한 번만 묶으면 꼭 풀린다고.'],
  ['player','수레를 몰던 아이가 나루인가요? 주위에 아무도 없어서 걱정했는데요.'],
  ['caretaker','제 손자예요. 다행히 발목만 좀 삐었어요. 그런데 집에 와서도 자꾸 길을 잘못 그린 탓이냐고 묻네요.'],
  ['player','길을 그렸다니요?'],
  ['caretaker','길 잃은 사람들 보라고 수레 덮개에 물길을 수놓았거든요. 어젯밤엔 그걸 장부에 옮겨 그렸다는데… 오늘 아침 온 마을에서 색이 사라졌지 뭐예요.'],
  ['player','그런 일이 자기 탓이라고 생각하는군요. 제가 덮개를 찾아오면 아이와 함께 살펴볼 수 있겠어요?'],
  ['caretaker','그럼요. 동문 밖 짐승들이 천을 물어뜯어 달아났어요. 들판에서 열여섯 마리를 막고, 한 마리씩 살펴서 걸려 있는 실을 가져다주실래요?'],
  ['player','제가 다녀올게요. 나루에겐 매듭이 아주 튼튼하더라고 전해 주세요. 여기까지 하나도 안 풀렸잖아요.'],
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
