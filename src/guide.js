import {ARMOR_SETS,SET_ITEMS,SET_SLOTS,statSummary,STAT_LABELS} from './sets.js';
import {RARITIES,GEAR_SLOTS} from './items.js';
import {FIELD_NOTES} from './field-notes.js';
const chapters=[
  ['종문 아래 포도길',47,85,'11','두 번 울리는 종','솔이 건넨 쪽지를 들고 종문을 지나면 등대의 불빛이 둘로 갈라진다. 큰물 때 마을로 천을 보낸 여덟째 집은 항구에 살았다.','길잡이 연이에게 방울 끈을 보여 주고, 남문 문지기가 같은 입항 기록을 두 번 쓴 까닭을 물어본다.','흰깃 전령 · 의뢰'],
  ['푸른 지붕 조합',50,39,'11–12','빈 줄 하나','조합장 다온은 입항 장부의 빈 줄을 그대로 두었다. 그 줄을 지우면 다음 날 자신의 동생인 등대지기 해람이 자신을 알아보지 못한다.','오늘과 어제의 화물표를 포개어 서로 다른 여덟 글자를 찾는다. 빈 줄 위에서는 잉크가 마르지 않는다.','흰사과 꽃비 · 의뢰'],
  ['여섯 칸 염전',14,43,'12–13','소금에 남은 글씨','염부 보라는 물이 사라진 뒤 남은 소금 결정에 글자가 새겨지는 것을 보았다. 여덟 집이 고른 방울 소리도 결정마다 다르다.','둑 밖 집게발 무리에서 결정 8개를 회수하고 수문을 차례로 돌린다. 밀물 껍질은 마무리 전에 차단하면 방어막이 생기지 않는다.','물결 가르개 · 필드'],
  ['돌아오는 부두',51,23,'13–14','한 번만 떠나는 배','류가 보낸 천 묶음이 선창에 두 벌 있다. 하나는 젖었고 다른 하나는 타래조차 풀리지 않았다. 연이는 어제 항구를 떠난 배의 사공이었다.','종이 울릴 때마다 바뀌는 화물 인장 3쌍을 대조한다. 연이가 두고 온 노를 찾아 해변으로 향한다.','여덟째 별 · 연계 의뢰'],
  ['곁빛 해변',88,56,'14–15','깨진 뱃머리','실제 배는 열두 해 전 큰물에 침몰했다. 여덟째 집의 이름을 읽을 수 있는 유일한 원본이 선체 안에 박혀 있다.','해안선 옆 소라 무리를 지나 바다 밑 감시자의 눈을 피한다. 부채꼴 시선이 끝나면 닻을 회수하고 선실의 명판을 옮긴다.','심해의 눈 · 우두머리'],
  ['비늘유리 등대',89,15,'16','세지 못한 한 사람','해람이 등불에 명판을 댄다. 여덟째 집이란 한 가족이 아니라, 돌아오지 못한 사람마다 빈집을 남겨 두는 오래된 약속이었다.','첫 광선은 염전으로, 둘째는 부두로 굴절시킨다. 백야의 문지기와 싸울 때는 아군의 그림자를 지켜야 이름이 사라지지 않는다.','해오름 성벽 · 우두머리 / 잿불 용각 · 제작']
];
const $=id=>document.getElementById(id);
const element=(tag,text,cls)=>{
  const e=document.createElement(tag);
  if(text)e.textContent=text;
  if(cls)e.className=cls;
  return e;
};
function icon(set,col){
  const sprite=element('span','','icon');
  sprite.style.setProperty('--px',col*100/7+'%');
  sprite.style.setProperty('--py',set.row*100/37+'%');
  sprite.setAttribute('aria-hidden','true');
  return sprite;
}
function pressed(button,active){button.setAttribute('aria-pressed',String(active));}
let selected=0,slot=7,baseline=null;
const favoriteKey='wellside-guide-favorites-v1';
const favorites=new Set();
try{
  const saved=JSON.parse(localStorage.getItem(favoriteKey));
  if(Array.isArray(saved))for(const id of saved)favorites.add(id);
}catch{ $('favorite-note').hidden=false; }
$('favorite').onclick=()=>{
  const id=ARMOR_SETS[selected].id;
  if(favorites.has(id))favorites.delete(id);
  else favorites.add(id);
  try{localStorage.setItem(favoriteKey,JSON.stringify([...favorites]));}
  catch{ $('favorite-note').hidden=false; }
  refresh();
};
function compareItems(){
  const box=$('comparison');
  box.hidden=baseline===null;
  pressed($('compare'),!box.hidden);
  $('compare').textContent=box.hidden?'비교 기준 고정':'비교 해제';
  if(box.hidden)return;
  if(baseline===selected){
    box.textContent='다른 계열을 선택하면 '+ARMOR_SETS[selected].name+'와 같은 부위를 비교합니다.';
    return;
  }
  box.replaceChildren(...[baseline,selected].map((row,i)=>{
    const item=SET_ITEMS[ARMOR_SETS[row].pieces[slot]];
    const cell=element('div');
    cell.append(element('small',(i?'선택':'기준')+' · Lv.'+item.level),element('b',item.name),element('p',statSummary(item.stats)));
    return cell;
  }));
}
$('compare').onclick=()=>{
  baseline=baseline===null?selected:null;
  compareItems();
};
function piece(set,c){
  slot=c;
  compareItems();
  $('stat-label').textContent=GEAR_SLOTS[SET_SLOTS[slot]].name+' 능력치';
  const item=SET_ITEMS[set.pieces[c]];
  for(const [i,button] of Array.from($('pieces').children).entries())pressed(button,i===c);
  $('piece').replaceChildren(element('h2',item.name),element('p',statSummary(item.stats)),
    element('small','필요 레벨 '+item.level+' · 판매 '+item.sell+'동전'+(set.active?' · 부위별 '+Number((set.chance*100/8).toFixed(3))+'%':'')));
}
function showSet(set){
  selected=set.row;
  const kind=['moss','briar'][set.row];
  $('find-pack').hidden=!kind;
  $('find-pack').onclick=()=>{
    const land=FIELD_NOTES.find(z=>z.packs.some(p=>p.kind===kind));
    if(!land)return;
    const last=selectedPacks.get(land.key);
    if(land.packs[last]?.kind!==kind)selectedPacks.set(land.key,land.packs.findIndex(p=>p.kind===kind));
    $('spell-filter').value='';
    $('field').click();
    showRange(land);
  };
  const starred=favorites.has(set.id);
  pressed($('favorite'),starred);
  $('favorite').textContent=starred?'★ 즐겨찾기 해제':'☆ 즐겨찾기';
  for(const b of $('list').children)pressed(b,b.dataset.row===String(selected));
  $('detail').hidden=false;
  const grade=RARITIES[set.rarity];
  $('detail').style.setProperty('--grade',grade.color);
  $('number').textContent=String(selected+1).padStart(2,'0')+' / 38　'+grade.label+' · '+(set.active?'현재 획득 가능':'선행 설계');
  $('title').textContent=set.name;
  $('subtitle').textContent=set.role+' 추천　·　'+set.method+'　·　'+set.source+(set.active?' '+Math.round(100*set.chance)+'%':'');
  $('pieces').replaceChildren(...SET_SLOTS.map((key,c)=>{
    const btn=element('button');
    btn.append(icon(set,c),GEAR_SLOTS[key].name);
    btn.onclick=()=>{
      if(!$('stat').value)return piece(set,c);
      slot=c;
      refresh();
    };
    return btn;
  }));
  piece(set,slot);
  $('bonus').replaceChildren(element('b',set.bonuses.length?'착용 효과':'단품 조합용'));
  if(!set.bonuses.length)$('bonus').append(element('div','여러 부위를 맞춰도 추가 효과가 없습니다. 필요한 부위만 골라 착용하세요.'));
  for(const b of set.bonuses){
    const row=element('div','','effect');
    row.append(element('strong',b.required+'부위'),element('span',statSummary(b.stats)));
    $('bonus').append(row);
  }
}
function refresh(){
  const terms=$('search').value.trim().split(/\s+/);
  $('stat-label').textContent=GEAR_SLOTS[SET_SLOTS[slot]].name+' 능력치';
  const stat=$('stat').value;
  const cap=$('max-level').valueAsNumber;
  const rows=ARMOR_SETS.filter(s=>(!$('favorites-only').checked||favorites.has(s.id))&&(!stat||SET_ITEMS[s.pieces[slot]].stats[stat]>0)&&(Number.isNaN(cap)||s.level<=cap)&&(!$('grade').value||s.rarity===$('grade').value)&&
    (!$('role').value||s.role===$('role').value||s.role==='공용')&&(!$('live').checked||s.active)&&
    (!$('bonus-only').checked||s.bonuses.length>0)&&
    terms.every(term=>[s.role,RARITIES[s.rarity].label,s.source,s.method,...s.pieces.map(k=>SET_ITEMS[k].name)]
      .some(value=>value.replaceAll(' ','').includes(term))));
  $('count').textContent=rows.length+'벌 · '+rows.length*8+'점';
  $('list').replaceChildren(...rows.map(s=>{
    const btn=element('button','','row');
    btn.dataset.row=s.row;
    btn.style.setProperty('--grade',RARITIES[s.rarity].color);
    const label=element('span');
    label.append(element('b',(favorites.has(s.id)?'★ ':'')+s.name),element('small',RARITIES[s.rarity].label+' · '+s.role+' · Lv.'+s.level+(s.active?' · 개방':'')));
    btn.append(icon(s,3),label);
    btn.onclick=()=>showSet(s);
    return btn;
  }));
  if(!rows.length){
    $('list').append(element('p','검색 결과가 없습니다. 필터를 바꿔 보세요.'));
    $('detail').hidden=true;
  }else {
    const entry=rows.find(s=>s.row===selected)??rows[0];
    showSet(entry);
    $('list').querySelector('[aria-pressed=true]').scrollIntoView({block:'nearest',inline:'nearest'});
  }
}
const harborPeople=[
  ['연이','사공 겸 길잡이','나룻배의 노에 날마다 금을 하나씩 긋는다. 어제 새긴 금 아랫면이 열두 해나 닳아 있다.','“종이 두 번 울려도, 배는 한 번만 띄워요.”'],
  ['다온','푸른 지붕 조합장','해람의 누나. 사람을 못 알아보는 동생을 위해 매일 장부에 빈 줄을 남긴다. 류가 쓴 수량과 실제 화물을 대조한다.','“한 줄은 비워 둬요. 돌아와서 쓸 이름이 있으니까.”'],
  ['해람','비늘유리 등대지기','다온의 동생. 큰물 때 마지막 구조선을 안내했다. 얼굴은 잊어도 배마다 다른 방울 소리를 기억한다.','“이 불을 끄면, 어제 떠난 배는 어디로 돌아오겠나?”'],
  ['보라','여섯 칸 염전의 염부','연이의 오래된 친구. 소금 결정에 맺힌 글자를 해람에게 전한다. 물에 지워지는 기록을 남길 방법을 찾고 있다.','“물이 빠지면 읽을 수 있어요. 글씨는 소금보다 늦게 말라요.”']
];
function chapter(i){
  const [name,,,level,title,history,quest,reward]=chapters[i];
  const index=[0,1,3,0,3,2][i];
  const [who,role,historyNote,line]=harborPeople[index];
  const portrait=element('span','','portrait');
  portrait.style.backgroundPosition=[0,33.33,66.15,100][index]+'% center';
  portrait.setAttribute('aria-hidden','true');
  const bio=element('div');
  bio.append(element('b',who+' · '+role),element('p',line));
  const more=element('details');
  more.append(element('summary','인물 관계와 과거'),element('p',historyNote));
  $('speaker').replaceChildren(portrait,bio,more);
  for(const b of document.querySelectorAll('[data-chapter]'))pressed(b,b.dataset.chapter===String(i));
  $('chapter').replaceChildren(element('b','0'+(i+1)+'　'+name+' · Lv.'+level),element('h2',title),element('p',history),element('b','의뢰'),element('p',quest),element('b','보상 기획'),element('p',reward));
}
for(const [i,[name,x,y]] of chapters.entries()){
  for(const where of ['map','chapters']){
    const btn=element('button',String(i+1));
    btn.title=name;
    btn.setAttribute('aria-label',(i+1)+' · '+name);
    btn.dataset.chapter=i;
    btn.onclick=()=>chapter(i);
    btn.style.left=x+'%';btn.style.top=y+'%';
    $(where).append(btn);
  }
}
function page(harbor){
  $('habitats').hidden=true;pressed($('field'),false);
  $('sets').hidden=harbor;$('harbor').hidden=!harbor;
  pressed($('port'),harbor);pressed($('gear'),!harbor);
  window.scrollTo(0,0);
}
for(const [id,grade] of Object.entries(RARITIES))if(id!=='common')$('grade').add(new Option(grade.label,id));
for(const [key,label] of Object.entries(STAT_LABELS))$('stat').add(new Option(label,key));
$('filters').onsubmit=e=>e.preventDefault();
$('filters').oninput=e=>{
  if(e.target===$('search')){
    const query=e.target.value.replaceAll(' ','');
    const sample=ARMOR_SETS[0];
    const matches=sample.pieces.flatMap((id,i)=>query.includes(SET_ITEMS[id].name.slice(sample.name.length).trim())?[i]:[]);
    if(matches.length===1)slot=matches[0];
  }
  refresh();
};
$('reset-filters').onclick=e=>{e.preventDefault();$('filters').reset();refresh();};
$('tint').onclick=()=>{
  const gray=$('sets').classList.toggle('gray');
  pressed($('tint'),gray);$('tint').textContent=gray?'컬러로 보기':'흑백으로 보기';
};
$('gear').onclick=()=>page(false);
$('port').onclick=()=>page(true);
if(window.top!==window){
  window.addEventListener('message',event=>{
    if(event.origin!==location.origin||event.source!==window.parent)return;
    const id=event.data?.item;
    if(typeof id!=='string'||!Object.hasOwn(SET_ITEMS,id))return;
    const item=SET_ITEMS[id];
    $('filters').reset();
    selected=item.setRow;
    slot=item.setColumn;
    page(false);
    refresh();
    $('piece').scrollIntoView({block:'nearest'});
  });
  $('close').hidden=false;
  $('close').onclick=()=>window.parent.postMessage('close-guide',location.origin);
  window.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();$('close').click();}});
}
refresh();chapter(0);page(location.hash==='#harbor');


const selectedPacks = new Map();
const spellTypes=new Map();
for(const land of FIELD_NOTES)for(const {spell} of land.packs)if(spell)spellTypes.set(spell.key,spell.name);
for(const [key,name] of spellTypes)$('spell-filter').add(new Option(name,key));
let activeLand=FIELD_NOTES[0];
$('spell-filter').onchange=()=>showRange(activeLand);
function spellDiagram(spell){
  const healing=spell.key==='bloom';
  const inner=32*(spell.inner||0)/spell.radius;
  const label=healing?'원 안의 같은 무리 회복':inner?'고리 중심 또는 바깥으로':'표시된 원 밖으로 이동';
  const box=element('div');
  box.id='spell-diagram';
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 116 84');
  svg.setAttribute('aria-hidden','true');
  const draw=(tag,attrs)=>{
    const shape=document.createElementNS(svg.namespaceURI,tag);
    for(const [key,value] of Object.entries(attrs))shape.setAttribute(key,value);
    svg.append(shape);
  };
  draw('circle',{cx:46,cy:42,r:32,fill:spell.color,'fill-opacity':.24,stroke:spell.color});
  if(inner)draw('circle',{cx:46,cy:42,r:inner,fill:'#141922',stroke:spell.color});
  if(healing){
    draw('path',{d:'M46 30v24M34 42h24',stroke:spell.color,'stroke-width':5});
  }else{
    draw('path',{d:'M66 42H103m-8 -8 8 8-8 8'+(inner?' M66 42H44l6 -6m-6 6 6 6':''),stroke:'#fff',fill:'none','stroke-width':3});
    draw('circle',{cx:66,cy:42,r:5,fill:'#fff'});
  }
  box.append(svg,element('b',label));
  return box;
}
function showRange(land){
  activeLand=land;
  const filter=$('spell-filter').value;
  const visible=land.packs.flatMap((p,i)=>!filter||(p.spell?.key??'normal')===filter?[i]:[]);
  for(const b of $('zones').children)pressed(b,b.dataset.zone===land.key);
  $('plate').src=land.src||'art/field-'+land.key+'.png';
  $('plate').alt=land.name+'의 지형과 무리별 위치';
  $('range-count').textContent=land.name+' · '+(filter?visible.length+' / ':'')+land.packs.length+'개 무리';
  const svg=document.querySelector('#range-map svg');
  svg.replaceChildren(...land.roads.map(road=>{
    const path=document.createElementNS(svg.namespaceURI,'polyline');
    path.setAttribute('points',road.map(p=>p.join(',')).join(' '));
    return path;
  }));
  const choose=i=>{
    selectedPacks.set(land.key, i);
    const pack=land.packs[i],s=pack.spell;
    for(const b of document.querySelectorAll('[data-pack]'))pressed(b,Number(b.dataset.pack)===i);
    const set=pack.kind==='moss'?ARMOR_SETS[0]:pack.kind==='briar'?ARMOR_SETS[1]:null;
    const advice={frost:'발밑에 원이 생기면 바로 옆으로 이동하세요. 처음 찍힌 위치에만 떨어집니다.',
      crack:'주황색 고리의 안쪽으로 파고들거나 고리 바깥으로 물러나세요.',
      bloom:'같은 무리의 체력을 최대치의 28%만큼 회복시킵니다. 꽃술사를 먼저 노리세요.'};
    const horizontal=pack.left<100/3?'서':pack.left>200/3?'동':'';
    const vertical=pack.top<100/3?'북':pack.top>200/3?'남':'';
    const direction=vertical+horizontal;
    $('pack').replaceChildren(element('b','무리 '+(i+1)+' · Lv.'+pack.levels+' · '+pack.size+'마리 · '+(direction?direction+'쪽':'중앙')),
      element('h2',pack.name),element('strong',s?s.name+' · '+s.cast+'초 시전':'일반 무리'),
      element('p',s?advice[s.key]:'주문을 쓰는 적이 없습니다. 무리 바깥을 도는 한 마리부터 상대하세요.'),
      element('b',set?set.name+' · 계열 드롭 '+Math.round(set.chance*100)+'%':'초보 순찰 · 시체에서 전리품 조사'));
    if(s)$('pack').append(spellDiagram(s));
    if(set){
      const link=element('button',set.name+' 장비 보기');
      link.id='pack-gear';
      link.onclick=()=>{
        if(!$('list').querySelector('[data-row="'+set.row+'"]'))$('filters').reset();
        selected=set.row;
        page(false);
        refresh();
        $('detail').scrollIntoView({block:'nearest'});
      };
      $('pack').append(link);
    }
    if(s)$('pack').append(element('small','차단 가능 기술 · 방패 도발, 위협의 포효, 기습, 발목 사격'));
  };
  $('pins').replaceChildren();$('pack-list').replaceChildren();
  land.packs.forEach((p,i)=>{
    if(!visible.includes(i))return;
    for(const key of ['pins','pack-list']){
      const b=element('button',key==='pins'?String(i+1):(i+1)+'　'+p.name);
      b.dataset.pack=i;
      b.setAttribute('aria-label',(i+1)+'번 '+p.name+' 무리');
      b.style.left=p.left+'%';b.style.top=p.top+'%';
      if(p.spell)b.style.setProperty('--spell',p.spell.color);
      b.onclick=()=>choose(i);
      $(key).append(b);
    }
  });
  function step(delta){
    const pos=visible.indexOf(selectedPacks.get(land.key));
    choose(visible[(pos+delta+visible.length)%visible.length]);
  }
  $('prev-pack').disabled=$('next-pack').disabled=visible.length<2;
  $('prev-pack').onclick=()=>step(-1);
  $('next-pack').onclick=()=>step(1);
  if(!visible.length){
    $('pack').textContent='이 지역에는 해당 무리가 없습니다. 다른 지역이나 모든 무리를 선택하세요.';
    return;
  }
  const previous=selectedPacks.get(land.key);
  choose(visible.includes(previous)?previous:visible.find(i=>land.packs[i].spell)??visible[0]);
}
for(const land of FIELD_NOTES){
  const b=element('button',land.name);
  b.dataset.zone=land.key;
  b.onclick=()=>showRange(land);
  $('zones').append(b);
}
$('trails').onchange=()=>document.querySelector('#range-map svg').style.visibility=$('trails').checked?'visible':'hidden';
$('field').onclick=()=>{
  page(false);$('sets').hidden=true;$('habitats').hidden=false;
  pressed($('gear'),false);pressed($('field'),true);
  if(!$('pins').childElementCount)showRange(FIELD_NOTES[0]);
};
if(location.hash==='#field')$('field').click();
