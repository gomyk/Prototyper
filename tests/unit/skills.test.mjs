import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame, snapshot, fromSnapshot, gainXp, xpToLevel, maxMana, maxHealth} from '../../src/state.js';
import {CLASSES} from '../../src/world.js';
import {resourceName, resourceSubject} from '../../src/resource.js';
import {skillHint} from '../../src/feedback.js';

test('222 직업 자원 이름과 저장 호환',()=>{
  for(const id of Object.keys(CLASSES)){
    const g=createGame(id);
    g.player.mana=15;
    const p=fromSnapshot(snapshot(g)).player;
    const energy=['beast','hunter','rogue'].includes(id);
    assert.equal(p.mana,15);
    assert.equal(resourceSubject(p),energy?'기력이':'마나가');
    assert.equal(skillHint(0,p.mana,17,resourceName(p)),energy?'기력 부족':'마나 부족');
  }
});

import {LESSONS, catalogue, skillRank, rankProgress, known, skillPower, remaining} from '../../src/techniques.js';
import {acceptLesson, activeLesson, recordLesson, lessonAction} from '../../src/lessons.js';
import {basicAttack, useTechnique, updateCombat} from '../../src/combat.js';
import {PLACES} from '../../src/world.js';
import {performInteraction, questMapMarkers, objectives} from '../../src/quests.js';

test('223 경험치 공유, 성장 제한과 연속 승급',()=>{
  const g=createGame('hunter'),p=g.player;
  p.level=3;p.learned=['opener'];
  const before=rankProgress(p,'opener',xpToLevel);
  gainXp(g,21);
  assert.equal(rankProgress(p,'opener',xpToLevel).earned,21);
  gainXp(g,before.required-21);
  assert.equal(p.level,10);
  assert.deepEqual(g.levelUp.promoted,['매의 일격 2등급']);
  for(const [level,rank] of [[3,1],[9,1],[10,2],[19,2],[20,3],[30,4],[40,5],[100,5]]){
    p.level=level;
    assert.equal(skillRank(p,'opener'),rank);
    assert.equal(skillRank(p,'cut'),1);
    assert.ok(skillPower(p,'opener',100)<=120);
  }
  assert.equal(skillRank({...p,level:12},'breath'),1);
  assert.equal(skillRank({...p,level:13},'breath'),2);
});

test('223 단에게 수락 후 사냥, 기존 슬롯 보존, 보고 중복 차단',()=>{
  const g=createGame('knight'),p=g.player;
  Object.assign(p,PLACES.trainer);
  assert.equal(acceptLesson(g,'opener'),false);
  p.level=3;
  assert.equal(performInteraction(g,'trainer','lesson-start'),true);
  assert.equal(performInteraction(g,'trainer','lesson-report'),false);
  assert.equal(acceptLesson(g,'opener'),false);
  assert.ok(questMapMarkers(g).some(m=>m.id==='lesson'&&m.tracked));
  for(const m of g.monsters.filter(m=>m.kind==='wolf').slice(0,3)){
    Object.assign(p,{x:m.x+8,y:m.y});
    for(let i=0;i<8 && m.health>0;i++)assert.equal(basicAttack(g,m),true);
  }
  assert.ok(activeLesson(g).ready);
  const restored=fromSnapshot(snapshot(g));
  Object.assign(restored.player,{x:PLACES.trainer.x,y:PLACES.trainer.y});
  assert.ok(performInteraction(restored,'trainer','lesson-report'));
  assert.equal(performInteraction(restored,'trainer','lesson-report'),false);
  assert.ok(known(restored,'opener'));
  assert.equal(restored.player.slots[2],'opener');
  assert.ok(!objectives(restored).some(o=>o.id==='lesson'));
});

test('223 3레벨 간격 수련 13종과 잘못된 저장 복구',()=>{
  const g=createGame('beast');g.player.level=39;
  assert.equal(catalogue('beast').length,15);
  for(const [i,s] of LESSONS.entries()){
    assert.equal(s.level,(i+1)*3);
    assert.equal(lessonAction(g).story,s.story);
    assert.ok(acceptLesson(g,s.id));
    for(let j=0;j<s.goal;j++)recordLesson(g,['boar','wolf'].includes(s.task)?'kill':s.task,{kind:s.task});
    const report=lessonAction(g).story;
    assert.equal(report,"나　"+s.reply+"\n단　"+s.review);
    assert.doesNotMatch(report,/undefined|직접 해 보니 어땠어요/);
    Object.assign(g.player,{x:PLACES.trainer.x,y:PLACES.trainer.y});
    assert.ok(performInteraction(g,'trainer','lesson-report'));
  }
  assert.equal(g.player.learned.length,13);
  assert.equal(g.player.slots.length,10);
  const data=snapshot(g);data.player.level=3;
  data.player.slots.fill('opener');data.player.techCooldowns.opener=Infinity;
  const restored=fromSnapshot(data);
  assert.deepEqual(restored.player.learned,['opener']);
  assert.equal(restored.player.slots.filter(id=>id==='opener').length,1);
  assert.equal(remaining(restored.player,'opener'),0);
});

for(const skill of LESSONS)test('223 '+skill.id+' 성공 시 한 번만 자원과 재사용 시간 적용',()=>{
  const g=createGame('rogue'),p=g.player;
  p.level=skill.level;p.learned=[skill.id];p.health=20;p.mana=30;p.dodgeCooldown=2;
  const m=g.monsters.find(m=>m.kind==='wolf');
  Object.assign(m,{hp:500,health:500,casting:{key:'frost',remaining:1}});
  Object.assign(p,{x:m.x+12,y:m.y});
  assert.ok(useTechnique(g,skill.id,m));
  assert.equal(useTechnique(g,skill.id,m),false);
  assert.equal(p.mana,30-skill.cost);
  assert.equal(remaining(p,skill.id),skill.cooldown);
  const restored=fromSnapshot(snapshot(g));
  assert.equal(remaining(restored.player,skill.id),skill.cooldown);
  updateCombat(g,.02);
  assert.ok(remaining(p,skill.id)<skill.cooldown);
});

test('223 실패하면 자원과 대기 시간 유지',()=>{
  const g=createGame('hunter'),p=g.player;
  p.level=18;p.learned=['opener','cut','breath'];p.health=maxHealth(p);p.mana=maxMana(p);
  const mana=p.mana;
  for(const id of ['opener','cut','breath','ward']){
    assert.equal(useTechnique(g,id,null),false);
    assert.equal(p.mana,mana);
    assert.equal(remaining(p,id),0);
  }
});

import {assignSlot} from '../../src/techniques.js';
test('224 칸 교환·해제와 대기 시간 보존',()=>{
  const g=createGame('hunter'),p=g.player;
  p.level=6;p.learned=['opener','breath'];p.techCooldowns.opener=2;
  assert.equal(assignSlot(g,'opener',0),false);
  g.quests.training='learned';
  assert.ok(assignSlot(g,'opener',5));
  assert.ok(assignSlot(g,'first',5));
  assert.deepEqual(p.slots.slice(0,2),['opener','field']);
  assert.ok(assignSlot(g,null,0));
  assert.ok(known(g,'opener'));
  assert.ok(assignSlot(g,'opener',9));
  p.skillPage=1;
  const saved=fromSnapshot(snapshot(g)).player;
  assert.equal(saved.slots[9],'opener');
  assert.equal(saved.skillPage,1);
  assert.equal(remaining(saved,'opener'),2);
  for(const index of [-1,10,1.5])assert.equal(assignSlot(g,'first',index),false);
});

test('229 솔 기술 예약 칸을 썼어도 빈 칸에 한 번 등록하고 열 칸이 차면 덮어쓰지 않는다',async()=>{
  const {slotLearned}=await import('../../src/techniques.js');
  const g=createGame('knight');
  g.player.slots[1]='opener';
  assert.equal(slotLearned(g.player,'field'),2);
  assert.equal(slotLearned(g.player,'field'),2);
  assert.equal(g.player.slots[1],'opener');
  g.player.slots=LESSONS.slice(0,10).map(s=>s.id);
  const before=[...g.player.slots];
  assert.equal(slotLearned(g.player,'field'),-1);
  assert.deepEqual(g.player.slots,before);
});

test('230 수련 전환·재접속·완료 보관과 진도 오염 방지',()=>{
  const g=createGame('beast');g.player.level=9;
  assert.ok(acceptLesson(g,'opener'));
  recordLesson(g,'kill',{kind:'wolf'});
  assert.equal(acceptLesson(g,'breath'),false);
  assert.ok(acceptLesson(g,'breath',true));
  recordLesson(g,'dodge');
  recordLesson(g,'dodge');
  assert.ok(acceptLesson(g,'opener',true));
  const save=snapshot(g);
  Object.assign(save.quests.pausedLessons,{opener:3,breath:999,step:5,sweep:-1,other:10});
  const loaded=fromSnapshot(save);
  assert.equal(activeLesson(loaded).progress,1);
  assert.deepEqual(loaded.quests.pausedLessons,{breath:2,sweep:0});
  assert.ok(acceptLesson(loaded,'breath',true));
  assert.ok(activeLesson(loaded).ready);
  assert.equal(loaded.quests.pausedLessons.opener,1);
});

test('230 여섯 직업의 첫 기술은 매 등급 증가하고 약초술사는 4회 총량을 기준으로 성장',async()=>{
  const {firstValues}=await import('../../src/techniques.js');
  for(const classId of Object.keys(CLASSES)){
    const values=[1,10,20,30,40].map(level=>firstValues({classId,level}));
    for(let i=1;i<values.length;i++){
      const keys=Object.keys(values[i]);
      assert.ok(keys.some(k=>values[i][k]>values[i-1][k]),classId);
      for(const k of keys)assert.ok(values[i][k]>=values[i-1][k] && values[i][k]<=values[0][k]*1.2+.5);
    }
  }
  assert.equal(firstValues({classId:'herbalist',level:10}).heal,29);
});

test('232 차단은 가까운 일반 적을 건너뛰고 시전 중인 대상부터 찾는다',async()=>{
  const {interruptTarget}=await import('../../src/combat.js');
  const g=createGame('rogue'),p=g.player;
  Object.assign(p,{level:18,x:835,y:465,mana:39,learned:['cut']});
  const [near,a,b]=g.monsters;
  Object.assign(near,{x:839,y:465});
  Object.assign(a,{x:1015,y:465,casting:{key:'frost',recovery:7}});
  Object.assign(b,{x:980,y:465,casting:{key:'crack',recovery:8}});
  assert.equal(interruptTarget(g,near),b);
  assert.equal(interruptTarget(g,a),a);
  b.returning=true;
  assert.ok(useTechnique(g,'cut',near));
  assert.equal(a.casting,null);
  assert.equal(a.spellWait,7);
  assert.equal(p.mana,30);
  assert.equal(b.casting.key,'crack');
});

test('232 울타리 뒤의 적은 차단·연쇄·광역 대상에서 제외하고 실패 시 비용 보존',async()=>{
  const g=createGame('priest'),p=g.player;
  Object.assign(p,{level:36,x:676,y:409,mana:80,learned:['cut','sweep','ripple']});
  const [blocked]=g.monsters;
  Object.assign(blocked,{x:749,y:409,casting:{key:'frost',recovery:7}});
  g.monsters=[blocked];
  assert.equal(useTechnique(g,'cut',blocked),false);
  assert.equal(useTechnique(g,'sweep'),false);
  assert.equal(useTechnique(g,'ripple',blocked),false);
  assert.equal(p.mana,80);
  assert.equal(p.techLock,0);
  const visible={...blocked,id:'outside',x:672,casting:null,threat:{}};
  g.monsters.push(visible);
  const hp=blocked.health;
  assert.ok(useTechnique(g,'ripple',visible));
  assert.equal(blocked.health,hp);
  assert.ok(blocked.casting);
});
