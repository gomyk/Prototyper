import {householdList} from './handwriting.js';
import {rubbing} from './rubbing.js';
import {ledgerEntry,ledgerPrints} from './ledger.js';
import {voices,isPatrolReport,isHomecoming} from './chronicle.js';
import {cartCloth} from './cart-cloth.js';
import {HUNT_GOAL} from './rules.js';
import {signalMark} from './signal-mark.js';
// Story strings are shared by dialogue, journal entries and the offline guide.
export function dialogueLines(text) {
  return text.trim().split('\n').filter(Boolean).map(line=>{
    const match=line.match(/^([^　]{1,12})　(.+)$/u);
    return match ? {speaker:match[1],words:match[2]} : {speaker:'',words:line};
  });
}

export function speakerLabel(speaker,hero){
  return speaker==='나' && hero ? '나 · '+hero : speaker;
}

export function createReader(body,prefix,portrait,heroName){
  const controls=document.createElement('nav');
  controls.className='talk-controls';
  controls.setAttribute('aria-label','대화 읽기');
  const label=document.createElement('span');
  label.id=prefix+'-count';
  function button(id,text,run){
    const button=document.createElement('button');
    button.id=prefix+'-'+id;
    button.type='button';
    button.textContent=text;
    button.onclick=run;
    return button;
  }
  const prev=button('prev','‹ 이전',()=>move(-1));
  const next=button('next','다음 ›',()=>move(1));
  function revealLine(){
    if(!expanded || !body.clientHeight)return;
    const current=body.children[page];
    body.scrollTop+=current.getBoundingClientRect().top-body.getBoundingClientRect().top-3;
  }
  // A landscape page has different line breaks. Re-anchor the marked line
  // when the reader changes size, without moving the outer quest controls.
  const resize=new ResizeObserver(revealLine);
  const all=button('all','전체',()=>{
    expanded=!expanded;
    paint();
    if(expanded)resize.observe(body);
  });
  controls.append(prev,label,next,all);
  body.after(controls);
  body.classList.add('talk-body');
  let page=0, expanded=false, lines=[], source, reveal=-1, shown=false;
  body.addEventListener('click', event=>{
    if(expanded || page>=lines.length-1 || event.detail>1) return;
    if(event.target.closest('button,a,svg,canvas,img') || window.getSelection()?.toString())return;
    move(1);
  });
  function paint(){
    if(!expanded)resize.disconnect();
    body.classList.toggle('turn-page',!expanded && page<lines.length-1);
    body.classList.toggle('reading-all',expanded);
    for(const [i,span] of [...body.children].entries()){
      span.hidden=!expanded && page!==i;
      span.classList.toggle('current-line',expanded && page===i);
    }
    if(reveal>=0){
      const panel=body.children[reveal];
      panel.classList.toggle('stitch-reveal',!expanded && !shown && page===reveal);
      if(expanded || page===reveal)shown=true;
    }
    controls.hidden=lines.length<2;
    label.textContent=(page+1)+' / '+lines.length;
    prev.disabled=page===0;
    next.disabled=page===lines.length-1;
    all.textContent=expanded?'한 쪽':'전체';
    all.setAttribute('aria-pressed',String(expanded));
    portrait?.(expanded?'':lines[page]?.speaker,source,expanded || page===lines.length-1,page);
  }
  function move(step){
    if(!lines.length)return;
    expanded=false;
    page=Math.max(0,Math.min(lines.length-1,page+step));
    paint();
  }
  function show(text){
    if(text===source)return;
    source=text;
    page=0;
    expanded=false;
    lines=dialogueLines(text);
    const report=isPatrolReport(source);
    const child=line=>line.speaker==='나루';
    const handoff=report?lines.findIndex(child):-1;
    reveal=report?lines.findLastIndex(child):-1;
    shown=false;
    body.replaceChildren(...lines.map(({speaker,words},i)=>{
      const span=document.createElement('span');
      if(speaker){
        const name=document.createElement('strong');
        name.className=speaker==='나'?'hero-speaker':'npc-speaker';
        name.textContent=speakerLabel(speaker,heroName?.())+'　';
        if(speaker==='나' && name.textContent.length<9) name.classList.add('short-name');
        span.append(name);
        if(speaker==='나루의 글씨'){
          span.className='cart-letter';
          span.append(signalMark());
        }
      }
      span.append(words+(i===lines.length-1?'':'\n'));
      if(i===handoff || i===reveal)span.append(cartCloth(HUNT_GOAL,i===reveal));
      if(source===ledgerEntry && i<2)span.append(ledgerPrints(i===1));
      if(source===voices.tower && (i===1 || i===2))span.append(rubbing(i===1?1:3));
      if(source===voices.tree && (i===0 || i===2 || i===3))span.append(rubbing(3,i>0));
      if(isHomecoming(source) && i>=lines.length-3)span.append(householdList(i===lines.length-1));
      return span;
    }));
    paint();
  }
  return {show,move,reset:()=>{source=undefined;}};
}
