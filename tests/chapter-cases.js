import {createGame} from '../src/state.js';
import {describePlace} from '../src/quests.js';
import {voices} from '../src/chronicle.js';
import {provisionQuests} from '../src/provisions.js';
import {forgeLesson} from '../src/forge.js';
import {LESSONS} from '../src/techniques.js';
import {lessonAction} from '../src/lessons.js';
import {CLASSES} from '../src/world.js';
import {villageMemories} from '../src/memories.js';

export function chapterCases(round){
  const game=createGame('hunter'),q=game.quests;
  const result=[];
  const read=(id,state={},action)=>{
    Object.assign(q,state);
    const info=describePlace(game,id);
    result.push(action?info.actions.find(a=>a.id===action)?.story:info.text);
  };
  if(round===250)result.push(voices.patrol,voices.patrolReport,voices.patrolReceipt);
  if(round===251){
    result.push(voices.water);
    read('well',{well:'inspect'});
    read('workshop',{well:'workshop'});
    read('well',{well:'repair'});
  }
  if(round===252)for(const id in CLASSES){
    game.player.classId=id;
    read('trainer',{training:'available'},'begin-training');
    read('trainer',{training:'report'},'learn-skill');
  }
  if(round===253)for(const stage of ['available','repair','upgrade','report']){
    q.forge=stage;
    result.push(forgeLesson(game).text);
  }
  if(round===254)for(const lesson of LESSONS){
    game.player.level=lesson.level;
    q.lesson={id:lesson.id,progress:lesson.goal};
    result.push(lesson.story,lessonAction(game).story);
  }
  q.hunt='done';
  if(round>=255 && round<=258){
    for(const i of [(round-255)*2,(round-255)*2+1]){
      const entry=provisionQuests[i];
      read(entry.giver,{provisionIndex:i,provisionStage:'offer'},'provision-accept');
      read(entry.report,{provisionStage:'report'},'provision-complete');
      const sites={0:['workshop'],3:['well','market','press'],4:['windmill'],5:['cart','workshop']};
      sites[i]?.forEach((site,provisionStep)=>read(site,{provisionStage:'active',provisionStep},'provision-inspect'));
    }
  }
  q.provisionIndex=8;
  if(round===259){
    for(const [horn,id] of [['quiet','hornWest'],['listen','hornEast'],['answer','hornEast'],['report','cart']])read(id,{horn});
  }
  if(round===260)['mill','skiff','spring'].forEach((id,traceStep)=>read(id,{restore:'trace',traceStep}));
  if(round===261)read('well',{restore:'seed'});
  game.player.level=8;
  q.restore='restored';
  if(round===261){
    read('caretaker',{mantleClaimed:false});
    read('caretaker',{mantleClaimed:true,well:'restored'});
  }
  if(round===262)for(const forest of ['enter','intro','scout'])read('ranger',{forest});
  if(round===263){
    read('tower',{forest:'inspect',towerRead:false});
    read('graytree',{towerRead:true});
    read('ranger',{forest:'report'});
  }
  if(round===264)for(const forest of ['boss','final','done'])read('ranger',{forest});
  if(round===265){
    q.forest='done';
    result.push(...villageMemories(game).map(entry=>entry.text));
  }
  return result;
}
