import {PLACES} from './world.js';
import {gainXp,notify} from './state.js';

export const HORN_STAGES=['quiet','listen','answer','report','done'];
export const HORN_ID='low-horn';
export function hornStage(game){
  const q=game.quests;
  if(q.hunt!=='done'||q.horn==='done')return null;
  if(q.horn!=='quiet')return q.horn;
  return q.provisionIndex>5||q.provisionIndex===5&&q.provisionStep>=1?'offer':null;
}
export function hornSite(game){
  return {offer:'hornWest',listen:'hornEast',answer:'hornEast',report:'cart'}[hornStage(game)];
}
export function hornObjective(game){
  const stage=hornStage(game);
  if(!stage)return;
  const text={
    offer:'남쪽 제단 서쪽 뿔의 매듭 읽기',
    listen:'제단 동쪽 뿔에 끈 걸기',
    answer:'동쪽 뿔로 응답하거나 낮은뿔 처치',
    report:'쓰러진 수레에서 답장 확인',
  }[stage];
  return {id:'horn',title:'나루의 구조 신호',text,stage:stage==='offer'?'발견':stage==='report'?'보상 가능':'진행 중',
    next:stage==='answer'?'수레에 새긴 신호 · 짧게 두 번, 길게 한 번':'선택 · 동전 18개와 경험치 26',done:false};
}
export const NARU_REPLY='할머니, 내가 늦으면 이렇게 불러 줘. 나도 똑같이 대답할게. 짧게 두 번, 길게 한 번.';
const topics={
  offer:['서쪽 뿔에 묶인 줄이 손가락 사이에서 두 번 짧게 떨린다. 바람은 잠잠하다.\n나　수레에 나루가 그린 게 이거구나. 줄을 따라가면…\n건너편 동쪽 기둥 아래에 줄 한쪽이 풀려 있다. 돌 틈에는 두 뿔을 잇는 그림이 새겨져 있다.',
    [['horn-accept','구조 신호 조사하기','선택 의뢰 · 동쪽 기둥으로 가기']]],
  listen:['나　풍차에서 본 것처럼 짧은 끝을 빼고 걸면 되겠다.\n풀숲에서 낮은뿔이 고개를 든다. 뿔에는 같은 줄이 감겨 있다.\n나　저 녀석도 줄을 당기고 있었구나. 먼저 건드리지 말자.',
    [['horn-listen','기둥에 끈 걸기','동쪽 뿔에 남아 신호를 맞추세요.']]],
  answer:['나　수레 옆판에 작은 발자국 둘, 긴 꼬리 하나였지.\n짧게 두 번, 길게 한 번. 손끝에 느껴진 떨림이 지나간 뒤 낮은뿔이 이쪽을 본다.\n나　답을 보내 볼까? 싸워야 한다면 줄을 놓고 제단 안으로 들어가야겠어.',
    [['horn-wrong','길게 한 번, 짧게 두 번','━ · ·'],['horn-right','짧게 두 번, 길게 한 번','· · ━']]],
  report:['옆판 안에서 동전이 달그락거린다. 주머니를 꺼내니 접힌 쪽지 한 장이 무릎에 떨어진다.\n나루의 글씨　'+NARU_REPLY+'\n나　이건 물동이를 받았던 여섯 집의 도장이네. 누가 답하러 오는 사람 몫까지 챙겨 뒀나 봐.\n수레 밑에서 톡, 톡. 옆판에 손바닥을 대고 한참을 기다린다. 마지막 긴 소리가 오지 않는다.',
    [['horn-finish','나루의 답장 간직하기','동전 18개 · 경험치 26']]],
};
export function hornDialogue(game,id){
  if(hornSite(game)!==id)return;
  const [text,actions]=topics[hornStage(game)];
  return {text,actions:actions.map(([id,label,detail])=>({id,label,detail,topic:'선택 · 나루의 구조 신호'}))};
}
export function hornDefeated(game,monster){
  if(monster.id!==HORN_ID||game.quests.horn!=='answer')return '';
  game.quests.horn='report';
  return '뿔이 잠잠해졌습니다. 수레의 옆판을 살펴보세요.';
}
export function performHorn(game,action){
  const q=game.quests;
  if(action==='horn-accept'){q.horn='listen';game.pinnedQuest='horn';}
  else if(action==='horn-listen')q.horn='answer';
  else if(action==='horn-wrong'){
    notify(game,'메아리가 돌아오지 않습니다. 수레의 표시를 떠올려 보세요. · · ━');
    game.message.signal=action;
    return true;
  }else if(action==='horn-right'){
    q.horn='report';
    q.hornPeace=60;
    const guardian=game.monsters.find(m=>m.id===HORN_ID);
    if(guardian?.health>0){
      Object.assign(guardian,{target:null,threat:{},casting:null,windup:0,forced:0,returning:true});
      if(game.attackIntent===HORN_ID)game.attackIntent=null;
    }
    game.effects.push({type:'restore',x:PLACES.hornEast.x,y:PLACES.hornEast.y,life:1.2,duration:1.2});
  }else if(action==='horn-finish'){
    q.horn='done';game.player.coins+=18;gainXp(game,26);
    if(game.pinnedQuest==='horn')game.pinnedQuest=null;
  }else return false;
  notify(game,action==='horn-right'?'낮은뿔이 60초간 진정됩니다. 수레 옆판에 답장이 왔습니다.':(hornObjective(game)?.text??'나루의 답장을 마을 기록에 넣었습니다. · 동전 18개 · 경험치 26'));
  if(action==='horn-right')game.message.signal=action;
  game.revision++;
  return true;
}
