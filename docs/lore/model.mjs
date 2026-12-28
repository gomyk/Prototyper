import {creatureHealth} from '../../src/rules.js';
import { LESSONS, catalogue } from '../../src/techniques.js';
import { lessonGoal } from '../../src/lessons.js';
import { lessonCast, actors, storyOnly, questLinks, supplyLinks, ties, regions } from './canon.mjs';
import { CLASSES, CREATURES, PLACES } from '../../src/world.js';
import { MONSTER_RULES } from '../../src/rules.js';
import { FIELD_SKILLS } from '../../src/field-skills.js';
import { ITEMS } from '../../src/items.js';
import { provisionQuests } from '../../src/provisions.js';
import { SPRITES } from '../../src/scene-art-layout.js';
import { ROLE_MOTION, KNIGHT_MOTION, WOLF_MOTION } from '../../src/presentation-atlases.js';

export const atlasFiles = {people:'people-restored',cast:'story-cast',creatures:'creatures-restored',expansion:'forest-creatures'};
export const regionNames=Object.fromEntries(regions.map(([k,n])=>[k,n]));
export const quests=questLinks.slice();
quests.splice(4,0,...provisionQuests.map((e,i)=>[
  'provision.'+(i+1),e.title, i===3||i===4?'town west':i===5?'town south':e.loot || e.gate ? 'town plain south east':'town',supplyLinks[i],
  e.story, PLACES[e.giver].name+' → '+({3:'물동이 → 장터 사과 표시 → 창고 배급 장부',5:'남쪽 수레 고삐 → 작업대 대조'}[i]??e.goal)+' → '+PLACES[e.report].name,ITEMS[e.item].name+' · 경험치 6',e.thanks
]));
for(const lesson of LESSONS) {
  const reward=lesson.id==='opener'?Object.keys(CLASSES).map(k=>catalogue(k)[2].name).join(' / '):lesson.name;
  quests.push(['lesson.'+lesson.id,lesson.title,'town plain',lessonCast,lesson.story,
    'Lv. '+lesson.level+' · '+lessonGoal(lesson)+' → 단에게 보고',reward]);
}
const sourceFile=id=>id==='apiary'?'apiary':id.startsWith('lesson.')?'techniques':id==='horn'?'horns':id.startsWith('provision')?'provisions':id.startsWith('forest')||id==='restore'?'expansion':id==='forge'?'forge':'quests';
export const steps=quests.map(([id,name,zones,cast,why,action,result,reply])=>({
 id,name,zones:zones.split(' '),cast:cast.split(' ').filter(Boolean),why,action,result,reply,source:'src/'+sourceFile(id)+'.js'
}));
const locations={
 caretaker:'town',trainer:'town',merchant:'town',smith:'town',ranger:'gate',
 child:'town spring',maker:'grove ridge',agent:'grove',training:'town',wolf:'plain spring south east meadow',boar:'plain spring south east meadow',elite:'fold south',echo:'spring east',moss:'gate grove ridge north',briar:'gate grove north',forestboss:'ridge',
};
const drops = { wolf:'샘터와 갈대 물길 · 샘터 가죽 손목띠 18%',boar:'샘터와 갈대 물길 · 샘터 가죽 손목띠 18%',elite:'회색뿔 고리 35%',echo:'빛실 씨앗 · 조사로 획득',moss:'이끼실 장갑 18%',briar:'이끼실 장갑 18%',forestboss:'그늘뿔 수호갑 32%',training:'훈련 중에만 활성화' };
export const entries = Object.entries(actors).map(([id,[title,look,past,purpose,voice]])=>{
  const role=CLASSES[id], npc=PLACES[id], species=CREATURES.filter(m=>m.kind===id), only=storyOnly[id];
  const name=role?.name??npc?.name??only?.name??species[0].name;
  const category=role?'주인공':npc?'주민':only?'서사 인물':'생물과 골렘';
  const art=SPRITES[id]??{atlas:'cast',source:only.source};
  const file=atlasFiles[art.atlas];
  const poses = id==='knight' ? [1,6,10].map(i=>['knight-restored',KNIGHT_MOTION[i]]) : id==='wolf'? [1,4,5].map(i=>['wolf-restored',WOLF_MOTION[i]]) : ROLE_MOTION[id]?.frames.map(frame=>['role-restored',frame])??[];
  const notes=[];
  if(role) {
    const second=FIELD_SKILLS[id];
    notes.push(role.role+' · Lv.1 체력 '+role.hp+' · 마나 '+role.mana+' · 사거리 '+role.range,
      '단의 훈련 / '+role.skill+' · '+role.skillDescription,
      '솔의 전수 / '+second.name+' · '+second.description);
  } else if(npc) notes.push('상호작용 위치 ('+npc.x+', '+npc.y+') · '+({caretaker:'순찰·우물·보급과 복원 보상',trainer:'실습·보고·장비 보급',merchant:'물약 및 장비 매매',smith:'수리·강화·무료 실습',ranger:'두 번째 기술·숲 조사·장화·최종 보고'})[id]);
  else if(only) notes.push(id==='child'?'우물가 도입 연출에 등장 · 상시 필드 배치 없음':'제작자 전용 설정 · 필드 배치와 정체 공개는 보류');
  else {
    notes.push(drops[id]);
    const rules=MONSTER_RULES[id]??{};
    if(id!=='training') notes.push('감지 '+rules.notice+' · 추격 한계 '+rules.leash+' · '+(id==='echo'?'잔상 7과 본체 1 순차 등장':'재등장 '+rules.respawn+'초'));
    const packs=species.filter(m=>m.pack);
    if(packs.length)notes.push('군집 '+packs.length/4+'개 · 군집당 4마리 · 주문 개체 '+packs.filter(m=>m.spell).length+'마리');
    if(id==='briar')notes.push('파수꾼 7마리 · 겹그늘 봉인 14%');
    if(id==='forestboss')notes.push('겹그늘 봉인 14% · 재사냥 가능');
    if(id==='moss'||id==='briar')notes.push('회랑 군집 · '+(id==='moss'?'연잎 정찰대':'엇갈린 등끈')+' 12%');
    for(const m of species.filter(s=>!s.pack && s.seal===undefined && (s.thread===undefined||s.thread===7))) {
      const [a,b]=m.levels??rules.levels??[1,1];
      notes.push(m.id+'  ('+m.x+', '+m.y+')  Lv.'+a+(a===b?'':'–'+b)+'  HP '+creatureHealth(m.kind,a,m.hp,a)+(a===b?'':'–'+creatureHealth(m.kind,b,m.hp,a))+'  공격 '+m.damage);
    }
  }
  return {id,name,title,category,look,past,purpose,voice,notes,file,source:art.source,poses,height:art.height,
    zones:(locations[id]??'town').split(' '),
    links:ties.filter(([a,b])=>id===a||id===b).map(([a,b,label,reason])=>[id===a?b:a,label,reason]),
    tasks:steps.filter(step=>step.cast.includes(id)).map(s=>s.id)};
});
export const roster=Object.fromEntries(entries.map(e=>[e.id,e]));
