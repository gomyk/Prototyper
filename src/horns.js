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
const topics={
  offer:['홍수 때 아이들은 두 뿔 사이로 줄을 걸어 구조를 청했다. 나루가 묶어 놓은 매듭이 아직도 떨린다. 줄 한쪽이 동쪽 기둥에서 풀렸다.',
    [['horn-accept','구조 신호 조사하기','선택 의뢰 · 동쪽 기둥으로 가기']]],
  listen:['수레에 새긴 대로 짧게 둘, 길게 하나. 흙투성이 손으로 그린 나루의 그림이 떠오른다. 낮은뿔이 귀를 기울인다. 먼저 공격하지 않으면 안전하다.',
    [['horn-listen','기둥에 끈 걸기','동쪽 뿔에 남아 신호를 맞추세요.']]],
  answer:['줄 끝에서 낮은뿔의 울음이 들린다. 제단 안으로 가서 쓰러뜨리거나, 수레에 그려진 구조 신호를 보내 싸우지 않고 조용히 만들 수 있다.',
    [['horn-wrong','길게 한 번, 짧게 두 번','━ · ·'],['horn-right','짧게 두 번, 길게 한 번','· · ━']]],
  report:['수레 옆판 뒤에서 돌돌 말린 천이 나온다. “내가 돌아오는 데 늦으면 이 소리로 찾아 줘. 나루.” 동전 주머니에는 그날 물을 받은 여섯 집의 도장이 있다.',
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
    notify(game,'메아리가 돌아오지 않습니다. 수레의 표시는 · · ━ 였습니다.');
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
  notify(game,action==='horn-right'?'낮은뿔이 60초간 진정됩니다. 수레 옆판에 답장이 왔습니다.':(hornObjective(game)?.text??'구조 신호 복구 · 동전 18개 · 경험치 26'));
  game.revision++;
  return true;
}
