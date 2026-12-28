// Run from the project root with node docs/lore/build.mjs [output-directory]
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { title, history, premise, secret, regions, ties } from './canon.mjs';
import { entries, steps, roster, regionNames } from './model.mjs';
const out=resolve(process.argv[2]??'docs/lore');
mkdirSync(out,{recursive:true});
mkdirSync('docs/lore/plates',{recursive:true});
const browser=await chromium.launch(process.env.PROTOTYPER_BROWSER_PATH
  ? {executablePath:process.env.PROTOTYPER_BROWSER_PATH}
  : {channel:process.env.PROTOTYPER_TEST_CHANNEL || 'chrome'});
const page=await browser.newPage();
const art={};
const regionPlay=Object.fromEntries(regions.map(z=>[z[0],z[7]]));
// Use the same frame windows as the game, including an optional foot anchor.
async function plate(key,file,frame,limit=216) {
  const url=await page.evaluate(async ({file,src,frame,limit})=>{
    window.images??={};
    if(src) {
      const img=new Image();
      img.src=src;
      await img.decode();
      window.images[file]=img;
    }
    const img=window.images[file];
    const [x,y,w,h]=frame;
    const factor=img.naturalWidth/({ 'wellside-restored':1536,'east-meadow':704,'halfcolor-forest':600 }[file]??img.naturalWidth);
    const vertical=img.naturalHeight/({ 'wellside-restored':900,'east-meadow':900,'halfcolor-forest':680 }[file]??img.naturalHeight);
    if(x+w>img.naturalWidth/factor+1||y+h>img.naturalHeight/vertical+1)throw Error(file+' frame outside image');
    const canvas=document.createElement('canvas');
    const scale=Math.min(1,limit/Math.max(w,h));
    canvas.width=Math.round(w*scale);
    canvas.height=Math.round(h*scale);
    const ctx=canvas.getContext('2d');
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(img,x*factor,y*vertical,w*factor,h*vertical,0,0,canvas.width,canvas.height);
    return canvas.toDataURL(limit>300?'image/jpeg':'image/png',.92);
  },{file,frame,limit,src:art[file]?null:'data:image/png;base64,'+readFileSync('src/art/'+file+'.png').toString('base64')});
  art[file]=true;
  const path='plates/'+key+(limit>300?'.jpg':'.png');
  writeFileSync('docs/lore/'+path,Buffer.from(url.split(',')[1],'base64'));
  return {path,url};
}
try {
  for(const e of entries){
    e.image=await plate(e.id,e.file,e.source);
    e.motion=[];
    for (const [i,[file,frame]] of e.poses.entries()) e.motion.push(await plate(e.id+'-'+i,file,frame,128));
  }
  for (const zone of regions) zone[8]=await plate('map-'+zone[0],zone[3],zone[4],610);
} finally { await browser.close(); }

// Portable index for tooling. Keep the private plot out of the browser game.
const index = {
  version: 1, title, premise, history:history.map(([when,event])=>({when,event})),
  authorOnly:secret,
  regions:regions.map(([id,name,level,file,frame,intro,past,play,image])=>({
    id,name,level,file,frame,intro,past,play,image:image.path
  })),
  actors:entries.map(({image,motion,links,...actor})=>({
    ...actor,image:image.path,motion:motion.map(p=>p.path),
    links:links.map(([id,relation,reason])=>({id,relation,reason}))
  })),
  relations:ties.map(([a,b,relation,reason])=>({a,b,relation,reason})),
  quests:steps
};
writeFileSync('docs/lore/index.json',JSON.stringify(index,null,2)+'\n');

const md=['# '+title,'개발용 설정집 · 1장 전체 내용과 후속 비밀 포함',premise,...history.map(([year,text])=>'### '+year+'\n\n'+text),secret,'## 지역과 기억'];
const html=['<header><span>우물가 제작 기록　 /　제1장</span><h1>'+title+'</h1><p>'+premise+'</p><small>개발용 설정집　 ·　 '+entries.length+'개 시트　 /　 '+regions.length+'개 구역　 /　 '+steps.length+'개 의뢰 단계　 ·　 결말 포함</small></header>'];
const jump=(key,label)=>'<a href="#'+key+'">'+label+'</a>';
const person=id=>jump(id,roster[id].name);
const quest=id=>jump('task-'+id,steps.find(s=>s.id===id).name);
const region=id=>jump('zone-'+id,regionNames[id]);
const image=(p,alt)=>'<img src="'+p.url+'" alt="'+alt+'">';
html.push('<nav>'+[['past','마을의 과거'],['places','지역'],['people','시트'],['connections','관계'],['missions','의뢰'],['handoff','개발']].map(pair=>jump(...pair)).join('')+'</nav><main>');
html.push('<h2 id="past">01　빈 물동이가 알려 준 것</h2><div class="events">'+history.map(([t,p])=>'<article><h3>'+t+'</h3><p>'+p+'</p></article>').join('')+'</div><aside>'+secret+'</aside>');
html.push('<h2 id="places">02　물길을 따라</h2><div class="places">');
for (const [id,n,lv,file,rect,intro,old,pic] of regions.map(z=>[...z.slice(0,7),z[8]])) {

  const links=steps.filter(s=>s.zones.includes(id));
  html.push('<article id="zone-'+id+'">'+image(pic,n)+'<div><small>'+lv+'</small><h3>'+n+'</h3><p>'+intro+'</p><p>'+old+'</p><b>플레이</b><p>'+regionPlay[id]+'</p><footer>'+links.map(s=>quest(s.id)).join(' ')+'</footer></div></article>');
  md.push('### '+n+' · '+lv,'!['+n+']('+pic.path+')',intro,old,regionPlay[id],'연결 의뢰　'+(links.map(s=>s.id).join(' · ')||'선택 사냥'));
}
html.push('</div><h2 id="people">03　사람과 생물</h2><p>주인공 여섯 직업은 같은 마을 주민이 선택할 수 있는 여섯 갈래다. 시트의 인용구는 말투와 연출 예시다. 서사 인물 셋은 필드에 배치하지 않는다.</p><div class="tools"><input id="find" type="search" placeholder="이름, 역할, 코드, 지역 검색" aria-label="시트 검색"><button id="tone">흑백 대비 보기</button></div><div class="faces">'+entries.map(e=>jump(e.id,image(e.image,e.name)+'<span>'+e.name+'</span>')).join('')+'</div><p id="count" aria-live="polite"></p>');
md.push('## 시트','주인공 6직업은 같은 주민의 선택지다. 서사 인물은 필드에 배치하지 않는다. 인용구는 말투 예시다.');
for (const [index,e] of entries.entries()){
  const frame='src/art/'+e.file+'.png　['+e.source.join(', ')+']'+(e.height?'　높이 '+e.height+'px':'　설정용');
  const picture=image(e.image,e.name);
  const pose=e.motion.map(p=>image(p,e.name+' 동작')).join('');
  const links=e.links.map(([other,label,why])=>'<p>'+person(other)+' · '+label+'<br>'+why+'</p>').join('');
  const fields='<h4>실루엣과 소품</h4><p>'+e.look+'</p><h4>이전 이야기</h4><p>'+e.past+'</p><h4>이번 장의 역할</h4><p>'+e.purpose+'</p>';
  html.push('<article class="sheet" id="'+e.id+'"><div class="art"><small>'+String(index+1).padStart(2,'0')+' / '+e.category+'</small>'+picture+'<div class="poses">'+pose+'</div><blockquote>'+e.voice+'</blockquote></div><div class="bio"><small>'+e.id+'　 /　'+e.zones.map(region).join(' · ')+'</small><h3>'+e.name+'</h3><b>'+e.title+'</b>'+fields+links+'<ul>'+e.notes.map(n=>'<li>'+n+'</li>').join('')+'</ul><footer>'+e.tasks.map(quest).join(' ')+'</footer><code>'+frame+'</code>'+jump('people','시트 목록 ↑')+'</div></article>');
  md.push('### '+e.name+' · '+e.id,'!['+e.name+']('+e.image.path+') '+e.motion.map(p=>'![동작]('+p.path+')').join(' '),e.category+' · '+e.title+' · '+e.zones.map(id=>regionNames[id]).join(' / '),e.look,e.past,e.purpose,'> '+e.voice,...e.links.map(([other,label,why])=>'- '+roster[other].name+' / '+label+' — '+why),e.notes.map(n=>'- '+n).join('\n'),'연결　'+(e.tasks.join(' · ')||'세계관 또는 선택 활동'),'그림　'+frame);
}
html.push('<h2 id="connections">04　서로에게 진 빚</h2><div class="events">');
md.push('## 관계와 사건');
for(const [a,b,role,why] of ties){
  html.push('<article><small>'+role+'</small><h3>'+person(a)+' ↔ '+person(b)+'</h3><p>'+why+'</p></article>');
  md.push('**'+roster[a].name+' ↔ '+roster[b].name+'** · '+role+'　'+why);
}
html.push('</div><h2 id="missions">05　의뢰를 쓰는 순서</h2><p>아래 번호는 문서의 정렬 순서다. 우물 수리와 직업 훈련, 대장간 실습은 선택할 수 있다. 순찰 보고 뒤 보급 8건만 순서가 고정된다.</p>');
md.push('## 퀘스트의 원인과 결과','우물 수리, 직업 훈련, 대장간 실습은 독립 선택이다. 순찰 보고 뒤 보급 8건이 순서대로 열린다.');
for(const s of steps){
  html.push('<article class="step" id="task-'+s.id+'"><small>'+s.id+'　/　'+s.zones.map(region).join(' · ')+'</small><h3>'+s.name+'</h3><footer>'+s.cast.map(person).join(' ')+'</footer><p>'+s.why+'</p><strong>'+s.action+'</strong><p>'+s.result+'</p>'+(s.reply?'<blockquote>'+s.reply+'</blockquote>':'')+'<code>'+s.source+'</code></article>');
  md.push('### '+s.id+' · '+s.name,s.cast.map(id=>roster[id].name).join(' · '),s.why,s.action,s.result,s.reply??'',s.source);
}
const handoff='게임 대사는 src/chronicle.js, 보급은 src/provisions.js, 진행 조건은 src/quests.js와 src/expansion.js에 있다. 주민과 몬스터 배치는 src/world.js, 그림 좌표는 src/scene-art-layout.js와 src/presentation-atlases.js에서 변경한다. 제작용 정사와 관계는 docs/lore/canon.mjs, 시트 자동 연결은 docs/lore/model.mjs에 작성한다. docs/lore/index.json은 자동 생성한 제작용 색인이다. 이미지 경로는 색인 파일 기준이다. 수정 뒤 node docs/lore/build.mjs, node docs/lore/export-sheets.mjs와 npm.cmd test를 실행하고 실제 브라우저에서 수락, 보고, 취소와 저장 복귀를 확인한다.';
md.push('## 이어서 개발하기',handoff);
writeFileSync('docs/lore/README.md',md.join('\n\n')+'\n');
html.push('<h2 id="handoff">06　이어서 개발하기</h2><p>'+handoff+'</p></main>');
const shell=readFileSync('docs/lore/guide.html','utf8');
writeFileSync(resolve(out,'wellside-guide.html'),shell.replace('<!--book-->',()=>html.join('\n')));
console.log(entries.length+' sheets / '+regions.length+' regions / '+steps.length+' quests');
