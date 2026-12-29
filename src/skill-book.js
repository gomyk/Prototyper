import {CLASSES} from './world.js';
import {catalogue, assignSlot, known, rankProgress, remaining, skillRank, techniqueValues, SLOT_COUNT, PAGE_SIZE} from './techniques.js';
import {acceptLesson, activeLesson, lessonGoal} from './lessons.js';
import {xpToLevel, attackPower, maxHealth, maxMana, notify} from './state.js';
import {resourceName} from './resource.js';
import {paintSkill} from './skill-icons.js';
import {skillHint} from './feedback.js';
import {manualSkill,manualFieldSkill,updateFocus} from './game.js';
import {useTechnique,interruptTarget} from './combat.js';

const compact=matchMedia('(pointer:coarse), (max-width:820px), (max-height:460px)');
const node=(tag, text='')=>{
  const el=document.createElement(tag);
  if(text)el.textContent=text;
  return el;
};
function button() {
  const el=node('button');
  el.type='button';
  return el;
}
function icon() {
  const el=node('canvas');
  el.setAttribute('aria-hidden','true');
  return el;
}
function put(el,text) {
  if(el.textContent!==text)el.textContent=text;
}

function costLine(p,s) {
  return resourceName(p)+' '+s.cost+' · 재사용 '+s.cooldown+'초';
}
function description(p,s) {
  const v=techniqueValues(p,s.id,attackPower(p),maxHealth(p),maxMana(p));
  switch(s.id) {
    case 'first': return ({
      knight:'적 하나가 '+v.seconds+'초 동안 자신을 공격하도록 도발합니다.',
      beast:'주변 적의 위협을 각각 '+v.threat+' 높입니다.',
      priest:'생명력을 즉시 '+v.heal+' 회복합니다.',
      herbalist:'4회에 걸쳐 생명력을 총 '+v.heal+' 회복합니다.',
      rogue:'정면 피해 '+v.damage+' · 측면과 후방 피해 '+v.flank,
      hunter:'피해 '+v.damage+' · '+v.slow+'초 동안 대상의 이동 속도 감소',
    })[p.classId];
    case 'opener': return '적 하나에게 주는 기본 피해 '+v.damage;
    case 'breath': return '자신의 생명력을 즉시 '+v.heal+' 회복합니다.';
    case 'sweep': return '가까운 적 최대 셋에게 각각 '+v.damage+' 피해를 줍니다.';
    case 'snare': return '피해 '+v.damage+' · 3초간 이동 속도 52% 감소';
    case 'ward': return '4초간 받는 피해 '+v.percent+'% 감소 · 강한 방어 우선';
    case 'drain': return '피해 '+v.damage+' · 실제 피해의 30%만큼 생명력 회복';
    case 'sting': return '피해 '+v.damage+' · 이후 1초마다 '+v.tick+'씩 3회 추가 피해';
    case 'spring': return '4초간 매초 '+resourceName(p)+' '+v.restore+' 회복';
    case 'finish': return '피해 '+v.damage+' · 적의 생명력이 35% 이하면 '+v.execute;
    case 'ripple': return '피해 '+v.damage+' · 인접한 다른 적에게 '+v.bounce+' 피해';
    case 'sanctuary': return '2초마다 생명력을 '+v.tick+'씩 3회 회복합니다.';
    default: return s.description;
  }
}

function rankPreview(player,s,next) {
  const power=attackPower(player),health=maxHealth(player),mana=maxMana(player);
  const values=p=>techniqueValues(p,s.id,power,health,mana);
  const now=values(player),later=values({...player,level:next});
  const labels={slow:'둔화',damage:'피해',flank:'측후방',heal:'회복',threat:'위협',tick:'회당',percent:'감소율',seconds:'도발',restore:'회당',execute:'마무리',bounce:'연쇄'};
  const changes=[];
  for(const [k,label] of Object.entries(labels)){
    if(now[k]===later[k])continue;
    const unit=['seconds','slow'].includes(k)?'초':k==='percent'?'%':'';
    changes.push(label+' '+now[k]+' → '+later[k]+unit);
  }
  return changes.length?'다음 등급 · '+changes.join(' · '):'현재 능력치에서는 반올림 후 동일';
}

export function createSkillBook(ui,getGame,menus,apply) {
  let hero, skills, byId, selected, feedback='', bookKey='', press, suppressClick=false, destination=-1;
  const book=ui['skills-dialog'];
  const slots=[],bindings=[];
  const list=ui['skill-list'];
  function markListPosition() {
    const total = list.scrollHeight;
    if (!total) return;
    const pane = list.parentElement;
    pane.style.setProperty("--read-height", list.clientHeight >= total ? "0%" : 100 * list.clientHeight / total + "%");
    pane.style.setProperty("--read-start", 100 * list.scrollTop / total + "%");
  }
  list.addEventListener("scroll", markListPosition, {passive:true});
  new ResizeObserver(markListPosition).observe(list);
  const setPage=page=>{
    const game=getGame();
    game.player.skillPage=page;
    game.revision++;
  };
  function togglePage() {
    if(!compact.matches)return;
    setPage(1-getGame().player.skillPage);
  }
  function select(id) {
    if (selected !== id) book.querySelector('.skill-info').scrollTop = 0;
    selected=id;
    feedback='';
    bookKey='';
    paintBook();
  }
  function initialize(p) {
    if(hero===p.classId)return;
    hero=p.classId;
    skills=catalogue(hero);
    byId=new Map(skills.map(s=>[s.id,s]));
    selected=null;
    list.replaceChildren(...skills.map(s=>{
      const item=button(), canvas=icon(), summary=node('span');
      item.dataset.skillId=s.id;
      paintSkill(canvas,s.icon);
      summary.append(node('strong',s.name),node('small'));
      item.append(canvas,summary);
      item.addEventListener('click',()=>select(s.id));
      return item;
    }));
    bookKey='';
  }

  function toggle(id,slot=-1) {
    const game=getGame();
    initialize(game.player);
    if(!book.open) {
      destination=slot;
      const available=slot>=0 && skills.find(s=>known(game,s.id) && !game.player.slots.includes(s.id));
      selected=id || available?.id || (slot>=0 && skills.find(s=>known(game,s.id))?.id) || activeLesson(game)?.id || skills.find(s=>s.task && !known(game,s.id) && s.level<=game.player.level)?.id || selected || 'first';
      feedback='';
      bookKey='';
      paintBook();
    }
    menus.toggle('skills',game);
    if (book.open) {
      book.querySelector('.skill-info').scrollTop = 0;
      list.querySelector('[aria-pressed="true"]')?.scrollIntoView({block:'nearest'});
    }
  }

  function activate(index) {
    const game=getGame();
    if(game.fallen || game.revival || menus.isOpen())return;
    const id=game.player.slots[index];
    if(id==='first' && (known(game,id) || ['practice','report'].includes(game.quests.training)))manualSkill(game);
    else if(id==='field' && known(game,id))manualFieldSkill(game);
    else if(id && known(game,id)) useTechnique(game,id,updateFocus(game));
    else toggle(id,id?-1:index);
  }

  function bind(index) {
    const game=getGame(),p=game.player;
    if(!known(game,selected)){
      select(p.slots[index]??selected);
      return;
    }
    if(assignSlot(game,selected,index)){
      if(compact.matches)setPage(Math.floor(index/PAGE_SIZE));
      feedback=byId.get(selected).name+' · '+(index+1)+'번 등록';
      destination=-1;
    } else feedback='첫 실습 전에는 1번을 유지합니다';
    bookKey='';
  }

  for(let i=0;i<SLOT_COUNT;i++){
    const b=button(), c=icon(), key=node('kbd',String((i+1)%10)), clock=node('span'), label=node('span'), status=node('small');
    b.className='action skill-slot';
    b.dataset.index=i;
    clock.className='cooldown-clock';
    clock.hidden=true;
    clock.setAttribute('aria-hidden','true');
    label.className='slot-name';
    const prefix=i===0?'skill':i===1?'skill-two':'slot-'+(i+1);
    b.id=prefix+'-button';
    c.id=prefix+'-icon';
    label.id=prefix+'-label';
    status.id=prefix+'-cooldown';
    clock.id=prefix+'-clock';
    const cost=node('span');
    cost.className='slot-cost';
    cost.setAttribute('aria-hidden','true');
    b.append(c,clock,key,label,status,cost);
    b.addEventListener('click',event=>{
      if(event.detail && suppressClick)return;
      apply(()=>activate(i));
    });
    b.addEventListener('contextmenu',event=>{
      event.preventDefault();
      if(!compact.matches && !book.open)apply(()=>toggle(getGame().player.slots[i],i));
    });
    ui['skill-keys'].append(b);
    slots.push({b,c,clock,label,status,key,cost});
    const cell=button(), tile=icon();
    cell.dataset.bindSlot=i;
    cell.append(tile,node('span',String(i+1)));
    cell.addEventListener('click',()=>apply(()=>bind(i)));
    bindings.push(cell);
    ui['bind-slots'].append(cell);
  }
  paintSkill(ui['open-book-glyph'],'book');
  paintSkill(ui['book-glyph'],'book');
  ui['skill-book-toggle'].onclick=()=>apply(()=>toggle());
  ui['skill-page'].onclick=()=>apply(togglePage);
  const strip=ui['skill-keys'];
  strip.addEventListener('pointerdown',e=>{
    suppressClick=false;
    if(!compact.matches || press || e.button!==0)return;
    const slot=e.target.closest('.skill-slot');
    if(!slot)return;
    const index=Number(slot.dataset.index);
    press={id:e.pointerId,x:e.clientX,y:e.clientY};
    press.timer=setTimeout(()=>{
      suppressClick=true;
      press=null;
      if(!book.open&&!menus.isOpen()&&!getGame().fallen)apply(()=>toggle(getGame().player.slots[index],index));
    },480);
  });
  function cancelPress() {
    clearTimeout(press?.timer);
    press=null;
  }
  strip.addEventListener('pointermove',e=>{
    if(press?.id===e.pointerId && Math.hypot(e.clientX-press.x,e.clientY-press.y)>10){
      clearTimeout(press.timer);
      suppressClick=true;
    }
  });
  strip.addEventListener('pointercancel',e=>{if(press?.id===e.pointerId)cancelPress();});
  window.addEventListener('blur',cancelPress);
  document.addEventListener('visibilitychange',cancelPress);
  strip.addEventListener('pointerup',e=>{
    if(suppressClick)e.preventDefault();
    if(press?.id!==e.pointerId)return;
    const dx=e.clientX-press.x, dy=e.clientY-press.y;
    cancelPress();
    if(Math.abs(dx)>36 && Math.abs(dx)>Math.abs(dy)*1.5) {
      e.preventDefault();
      suppressClick=true;
      apply(togglePage);
    }
  });

  ui['quick-bind'].onclick=()=>apply(()=>{
    if(destination<0)return;
    bind(destination);
    book.close();
  });
  ui['unbind-skill'].onclick=()=>apply(()=>{
    const game=getGame();
    const index=game.player.slots.indexOf(selected);
    if(index>=0 && assignSlot(game,null,index)){
      feedback='등록 해제 · 기술은 보관됩니다';
      bookKey='';
    }
  });
  ui['lesson-action'].onclick=()=>apply(()=>{
    const game=getGame();
    if(selected==='first' || selected==='field') {
      game.pinnedQuest=selected==='first'?'training':'forest';
      game.revision++;
      book.close();
    } else if(activeLesson(game)?.id===selected) {
      game.pinnedQuest='lesson';
      game.revision++;
      book.close();
    } else if(acceptLesson(game,selected,true)) {
      game.soundEvents.push('quest-accept');
      notify(game,byId.get(selected).title+' 수락 · '+lessonGoal(activeLesson(game)));
      book.close();
    }
  });

  function paintBook() {
    const game=getGame(),p=game.player;
    const current=activeLesson(game);
    const signature=JSON.stringify([hero,p.level,p.xp,selected,compact.matches,p.skillPage,p.slots,p.learned,game.quests.training,game.quests.secondSkill,current?.id,current?.progress,game.quests.pausedLessons,attackPower(p),maxHealth(p),maxMana(p)]);
    if(signature===bookKey)return;
    bookKey=signature;
    put(ui['skill-owner'],CLASSES[hero].name+' · Lv. '+p.level);
    put(ui['skill-count'],'습득 '+skills.filter(s=>known(game,s.id)).length+' / '+skills.length);
    for(const item of list.children) {
      const s=byId.get(item.dataset.skillId);
      const unlocked=known(game,s.id), index=p.slots.indexOf(s.id);
      item.setAttribute('aria-pressed',String(s.id===selected));
      item.classList.toggle('locked',!unlocked);
      item.classList.toggle('available',Boolean(!unlocked && s.task && p.level>=s.level));
      put(item.querySelector('small'),unlocked?
        (s.grows?skillRank(p,s.id)+'등급':'고정')+(index<0?' · 미등록':' · '+(index+1)+'번'):
        current?.id===s.id?(current.ready?'보고 가능':'수련 중'):
        Object.hasOwn(game.quests.pausedLessons,s.id)?'보관 · '+game.quests.pausedLessons[s.id]+'/'+s.goal:s.id==='first'?'단의 훈련':s.id==='field'?'숲지기 솔':
        p.level<s.level?'Lv. '+s.level:'수련 가능');
    }
    const s=byId.get(selected), unlocked=known(game,s.id), index=p.slots.indexOf(s.id);
    paintSkill(ui['chosen-icon'],s.icon);
    const xp=rankProgress(p,s.id,xpToLevel);
    put(ui['chosen-name'],s.name+(unlocked && s.grows?' · '+xp.rank+'등급':''));
    put(ui['chosen-cost'],costLine(p,s));
    put(ui['chosen-effect'],description(p,s));
    ui['skill-growth'].hidden=!unlocked || !s.grows;
    ui['skill-xp'].hidden=!xp.next;
    put(ui['skill-rank-note'],xp.next?'Lv. '+xp.next+' 승급 · '+xp.earned+' / '+xp.required+' XP':'최고 등급');
    put(ui['skill-rank-preview'],xp.next && unlocked?rankPreview(p,s,xp.next):'');
    ui['skill-xp'].max=xp.required||1;
    ui['skill-xp'].value=xp.earned;
    const action=ui['lesson-action'];
    action.hidden=unlocked;
    action.disabled=false;
    const editable=destination>=0 && (destination!==0 || known(game,'first'));
    const quick=ui['quick-bind'];
    quick.hidden=!unlocked || !editable || index===destination;
    if(!quick.hidden) {
      const old=p.slots[destination];
      const verb=old && known(game,old) ? (index<0?'교체':'맞교환') : '등록';
      put(quick,(destination+1)+'번에 '+verb+' 후 닫기');
    }
    ui['unbind-skill'].hidden=!unlocked || index<0 || !quick.hidden;
    let detail='';
    if(!unlocked) {
      if(s.id==='first'){
        detail='마을 남쪽의 훈련관 단에게서 실습을 마치고 보고하세요.';
        put(action,'단 추적');
      } else if(s.id==='field'){
        detail='북쪽 숲길이 열리면 5레벨부터 방울다리 너머 숲지기 솔의 의뢰를 진행하세요.';
        put(action,'숲지기 솔 추적');
        action.disabled=game.quests.restore!=='restored' || p.level<5;
      } else {
        const active=current?.id===selected;
        const saved=game.quests.pausedLessons[s.id];
        detail=s.title+' · '+(active && current.ready?'단에게 돌아가 보고':lessonGoal(active?current:{...s,progress:saved}));
        if(active && s.task==='skill' && !skills.some(item=>known(game,item.id)))detail+=' · 단에게 첫 기술을 배우거나 다른 수련으로 전환하세요.';
        const locked=p.level<s.level;
        action.disabled=locked;
        put(action,locked?'Lv. '+s.level+' 필요':active?(current.ready?'단 추적':'수련 추적'):current?'기존 진도 저장 후 전환':saved!==undefined?'수련 이어가기':'수련 수락');
      }
    } else if(!s.grows)detail='효과가 고정된 기술입니다.';
    ui['lesson-detail'].hidden=!detail;
    put(ui['lesson-detail'],detail);
    put(ui['bind-feedback'],feedback || (editable?(destination+1)+'번에 넣을 기술 선택':unlocked?'등록할 칸을 선택하세요':'습득 후 등록 가능'));
    const mobile = compact.matches;
    put(ui['active-slots'], mobile ? (p.skillPage ? '6~10번' : '1~5번') : '');
    bindings.forEach((cell,i)=>{
      cell.classList.toggle('field-page',mobile && Math.floor(i/PAGE_SIZE)===p.skillPage);
      const linked=byId.get(p.slots[i]);
      cell.title=(i+1)+'번 · '+(linked?.name??'빈 칸');
      cell.setAttribute('aria-label',cell.title+(editable && destination===i?' · 등록할 칸':''));
      cell.classList.toggle('vacant',!linked);
      cell.setAttribute('aria-pressed',String(i===index));
      cell.classList.toggle('destination',editable && destination===i);
      cell.classList.toggle('locked',Boolean(linked&&!known(game,linked.id)));
      cell.disabled=i===0&&!known(game,'first')&&unlocked;
      paintSkill(cell.firstChild,linked?.icon??'');
    });
  }

  function paint() {
    const game=getGame(),p=game.player;
    initialize(p);
    const small=compact.matches;
    ui['skill-page'].hidden=!small;
    put(ui['skill-page'].firstElementChild,(p.skillPage+1)+'/2');
    ui['skill-page'].setAttribute('aria-label',(p.skillPage===0?'6~10':'1~5')+'번 기술로 전환');
    const quest=activeLesson(game);
    ui['skill-book-toggle'].classList.toggle('new-lesson',Boolean(quest?.ready || (!quest && skills.some(s=>s.task&&!known(game,s.id)&&s.level<=p.level))));
    slots.forEach(({b,c,clock,label,status,key,cost},i)=>{
      b.hidden=small && Math.floor(i/PAGE_SIZE)!==p.skillPage;
      if(b.hidden)return;
      const id=p.slots[i],s=byId.get(id);
      const unlocked=known(game,id) || (id==='first' && game.training.active);
      const time=unlocked?remaining(p,id):0;
      const canCut=id==='cut' && unlocked && !time && p.mana>=s.cost && Boolean(interruptTarget(game));
      b.classList.toggle('can-interrupt',canCut);
      const text=canCut?'차단 가능':!id?'':unlocked?skillHint(time,p.mana,s.cost,resourceName(p)):
        id==='first'?(game.quests.training==='report'?'보고 대기':'훈련 필요'):'숲 훈련';
      const short=small && id==='field' && hero==='hunter'?'가지 사격':s?.name;
      put(label,short??'빈 칸');
      cost.hidden=!unlocked || !s?.cost || Boolean(text);
      if(!cost.hidden)put(cost,String(s.cost));
      put(status,text);
      put(key,String(small?i%PAGE_SIZE+1:(i+1)%10));
      paintSkill(c,s?.icon??'');
      b.classList.toggle('empty',!s);
      b.classList.toggle('locked',Boolean(s&&!unlocked));
      b.classList.toggle('needs-training',Boolean(s&&!unlocked&&text!=='보고 대기'));
      status.classList.toggle('low-mana',text.endsWith('부족'));
      b.title=s?s.name+' · '+costLine(p,s)+(unlocked?'':' · '+text)+'\n'+s.description+(small?'':'\n우클릭으로 칸 편집'):'기술 등록';
      b.setAttribute('aria-label',(i+1)+'번 '+(s?.name??'빈 칸 · 기술 등록')+' '+text+
        (unlocked && s.cost?' · '+resourceName(p)+' '+s.cost:''));
      clock.hidden=time<=0;
      if(time>0)clock.style.setProperty('--remaining',String(Math.min(1,time/s.cooldown)));
    });
    if(book.open)paintBook();
  }
  return {paint,toggle,activate,togglePage,compact};
}
