import {district} from './lands.js';
import {gainXp,notify} from './state.js';

export const APIARY_STAGES=['offer','water','report','done'];
const title='벌들의 물그릇';
const steps={
  offer:{
    place:'apiary',stage:'발견',goal:'길가 꿀 가판대에서 쪽지 읽기',
    text:'꿀단지에 쪽지가 붙어 있다.\n“장에 다녀올게요. 아래 꽃밭 벌통 좀 봐 주실 분 계세요? 바람만 불면 물그릇이 뒤집혀서요. 옆에 물 한 병 놔뒀어요.”\n“다녀오시면 여기 종지에 든 동전은 가져가세요. 고맙습니다!”',
    action:'apiary-accept',label:'벌통에 다녀오기',detail:'남동쪽 꽃밭 · 동전 12개와 경험치 20',
  },
  water:{
    place:'hive',stage:'진행 중',goal:'꽃밭 벌통 옆 물그릇 살펴보기',
    text:'물그릇이 또 엎어졌다. 들어 보니 손바닥만 한데 꽤 가볍다.\n나　어디 보자. 이 납작한 돌을 넣어 두면 바람이 불어도 괜찮겠지?',
    action:'apiary-water',label:'돌을 놓고 물 붓기',detail:'물은 돌 윗면이 보일 만큼만',
  },
  report:{
    place:'apiary',stage:'보상 가능',goal:'길가 꿀 가판대에 답장 남기기',
    text:'종지 밑에 연필이 있다. 쪽지를 뒤집어 짧게 적었다.\n“물 채워 놨어요. 그릇에 든 돌은 빼지 마세요. 벌들이 거기 앉아서 물을 마시더라고요.”',
    action:'apiary-finish',label:'쪽지를 붙이고 동전 챙기기',detail:'동전 12개 · 경험치 20',
  },
};
export function apiaryObjective(game){
  const stage=game.quests.apiary;
  if(stage==='offer'&&district(game.player)!=='meadow')return;
  const step=steps[stage];
  if(step)return {id:'apiary',title,text:step.goal,stage:step.stage,next:stage==='water'?null:'동전 12개 · 경험치 20',done:false};
}
export function apiarySite(game){return steps[game.quests.apiary]?.place}
export function apiaryDialogue(game,id){
  if(id!=='apiary'&&id!=='hive')return;
  const step=steps[game.quests.apiary];
  if(step?.place===id){
    const {text,action,label,detail}=step;
    return {text,actions:[{id:action,label,detail,topic:'선택 · '+title}]};
  }
  const text=id==='hive'?(game.quests.apiary==='offer'?'벌통 옆에 물병이 놓여 있다. 병에 길가 꿀 가판대 이름이 적혀 있다.':'한 마리는 돌에 앉아 물을 마시고, 한 마리는 그릇 위를 맴돈다.')
    :step?'“꽃밭은 여기서 오른쪽으로 가다가 갈림길에서 아래로 내려가세요.”':'바람에 쪽지가 날아가지 않게 빈 종지로 눌러 뒀다.';
  return {text,actions:[]};
}
export function performApiary(game,action){
  const q=game.quests;
  if(steps[q.apiary]?.action!==action)return false;
  if(q.apiary==='report'){
    q.apiary='done';
    if(game.pinnedQuest==='apiary')game.pinnedQuest=null;
    game.player.coins+=12;gainXp(game,20);
    notify(game,'답장을 남겼습니다. · 동전 12개 · 경험치 20');
  }else{
    q.apiary=q.apiary==='offer'?'water':'report';
    game.pinnedQuest='apiary';
    game.autoSupplyPin=false;
    if(q.apiary==='report')game.wateredAt=game.time;
    notify(game,steps[q.apiary].goal);
  }
  game.revision++;
  return true;
}
