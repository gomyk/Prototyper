import {escortSupply} from './provisions.js';
import { huntingGround } from './habitats.js';
import {LESSONS, slotLearned, catalogue, known, lessonById} from './techniques.js';
import {PLACES} from './world.js';

const objectives = {
  kill:'적 처치', wolf:'잿빛 들짐승 처치', boar:'검은 멧돼지 처치',
  dodge:'전투 중 회피 사용', skill:'직접 전투 기술 성공',
};

export function nextLesson(game) {
  return LESSONS.find(e=>e.level<=game.player.level && !known(game,e.id));
}

export function activeLesson(game) {
  const state=game.quests.lesson;
  const lesson=lessonById(state?.id);
  if (!lesson) return null;
  return {...lesson, progress:state.progress, ready:state.progress>=lesson.goal};
}

export function acceptLesson(game,id,switching=false) {
  const lesson=lessonById(id);
  const current=game.quests.lesson;
  if (game.fallen || game.revival || !lesson || (current && (!switching || current.id===id)) ||
      game.player.level<lesson.level || known(game,id)) return false;
  const paused=game.quests.pausedLessons;
  if(current)paused[current.id]=current.progress;
  game.quests.lesson={id,progress:paused[id]??0};
  delete paused[id];
  game.lessonNotice=null;
  game.pinnedQuest='lesson';
  game.revision++;
  return true;
}

export function restoreLesson(game,saved,paused) {
  for(const lesson of LESSONS) {
    const value=paused?.[lesson.id];
    if(lesson.id===saved?.id || known(game,lesson.id) || game.player.level<lesson.level || !Number.isFinite(value))continue;
    game.quests.pausedLessons[lesson.id]=Math.max(0,Math.min(Math.trunc(value),lesson.goal));
  }
  const lesson=lessonById(saved?.id);
  if (!lesson || game.player.level<lesson.level || known(game,lesson.id)) return;
  const progress=Number.isFinite(saved.progress) ? Math.trunc(saved.progress) : 0;
  game.quests.lesson={id:lesson.id,progress:Math.max(0,Math.min(progress,lesson.goal))};
}

export function recordLesson(game,event,enemy) {
  const state=game.quests.lesson;
  if(!state || game.fallen || enemy?.kind==='training') return;
  const lesson=lessonById(state.id);
  if(state.progress>=lesson.goal) return;
  if(lesson.task!==event && !(event==='kill' && lesson.task===enemy?.kind))return;
  state.progress++;
  game.revision++;
  if(state.progress===lesson.goal) {
    game.soundEvents.push('quest-next');
    const together=escortSupply(game) && game.quests.provisionStage==='active';
    const text=together?'첫 호위 완료 · 가죽도 모아 단에게 가져가세요':'수련 완료 · 훈련관 단에게 보고';
    game.lessonNotice={text,until:game.time+4};
  }
}

export function lessonGoal(entry) {
  return objectives[entry.task]+' '+(entry.progress??0)+' / '+entry.goal;
}

export function lessonObjective(game) {
  const entry=activeLesson(game);
  if(!entry)return null;
  const skill=catalogue(game.player.classId).find(s=>s.id===entry.id);
  return {id:'lesson',title:entry.title,text:entry.ready?'마을 남쪽 훈련관 단에게 보고':lessonGoal(entry),
    hint:entry.ready?skill.name+' 배우기':'실습 골렘 제외 · '+skill.name+' 수련',
    next:skill.name+' 습득',stage:entry.ready?'보고 가능':'수련 중',done:false};
}

export function lessonTarget(game,enemy) {
  const entry=activeLesson(game);
  if(!entry || entry.ready || enemy.kind==='training')return false;
  return ['wolf','boar'].includes(entry.task) ? entry.task===enemy.kind :
    ['wolf','boar','moss','briar'].includes(enemy.kind);
}

export function lessonPoint(game) {
  const entry=activeLesson(game);
  if(!entry || entry.ready)return PLACES.trainer;
  return huntingGround(game,m=> (game.player.y<0 || m.home.y>=0) && lessonTarget(game,m));
}

export function lessonAction(game) {
  const current=activeLesson(game);
  const lesson=current??nextLesson(game);
  if(!lesson || (current&&!current.ready) || game.quests.training==='practice')return null;
  const skill=catalogue(game.player.classId).find(s=>s.id===lesson.id);
  const reporting=Boolean(current);
  return {
    id:reporting?'lesson-report':'lesson-start',
    label:reporting?skill.name+' 배우기':lesson.title+' 수락',
    detail:reporting?skill.description:lessonGoal(lesson)+' · 보상 '+skill.name,
    topic:'기술 수련 · '+lesson.title,
    story:reporting?'단　직접 해 보니 어땠어요?\n나　'+lesson.reply+'\n단　이제 '+skill.name+' 기술을 익힐 때입니다. 기술서에서 손에 맞는 칸을 골라 보세요.':lesson.story,
  };
}

export function finishLesson(game) {
  const current=activeLesson(game);
  if(!current?.ready || known(game,current.id))return false;
  const p=game.player;
  p.learned.push(current.id);
  slotLearned(p,current.id);
  game.quests.lesson=null;
  game.lessonNotice=null;
  if(game.pinnedQuest==='lesson')game.pinnedQuest=null;
  game.revision++;
  return true;
}
