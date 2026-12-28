import {storyBookmark} from './arrival.js';
import {clientId} from './google-config.js';
import {authorize,syncSlot} from './drive.js';
import {SAVE_KEY,browserStorage,fromSnapshot,snapshot} from './state.js';
import {CLASSES} from './world.js';

const prefix=SAVE_KEY+':hero:';
export function roster(ui,enter,paint){
  const dialog=ui['character-dialog'],list=ui['hero-list'],message=ui['hero-message'];
  const login=ui['google-login'],logout=ui['google-logout'],name=ui['hero-name'];
  let remote,loading=false;
  const announce=text=>message.textContent=text;
  const status=text=>ui['save-status'].textContent=ui['account-status'].textContent=text;
  const showClasses=show=>{
    ui['hero-create'].hidden=!show;
    ui['new-hero'].hidden=show;
  };
  async function run(fn){
    if(loading)return;
    loading=true;
    ui['hero-controls'].inert=true;
    ui['class-list'].inert=true;
    announce('저장 확인 중…');
    try{await fn();}
    catch(e){announce(e.message+' · 다시 시도해 주세요.');}
    finally{loading=false;ui['hero-controls'].inert=false;ui['class-list'].inert=false;}
  }
  function button(title,fn,role,bookmark){
    const b=document.createElement('button');
    b.type='button';b.className='text-button';b.textContent=title;
    if(role){
      const portrait=document.createElement('canvas');
      portrait.setAttribute('aria-hidden','true');
      paint(portrait,role,false);
      const label=document.createElement('span');
      label.textContent=title;
      b.replaceChildren(portrait,label);
      if(bookmark){
        const detail=document.createElement('small');
        detail.textContent=bookmark;
        b.append(detail);
      }
    }
    b.onclick=()=>run(fn);
    list.append(b);
  }
  function start(data,title,key,file){
    const game=fromSnapshot(data);
    if(!game)throw Error('열 수 없는 저장입니다.');
    const cloud=file && syncSlot(remote,file,title,localStorage,status);
    const storage=cloud?{
      write:g=>cloud.write(snapshot(g)),flush:cloud.flush,stop:cloud.stop
    }:{
      write(g){
        try{
          localStorage.setItem(key,JSON.stringify({...snapshot(g),heroName:title}));
          return true;
        }catch{return false;}
      }
    };
    status(file?'Google Drive 연결됨':'이 브라우저에 저장');
    enter(game,storage,file?'wellside:draft:'+file.id:key,title);
  }
  function localHeroes(){
    const rows=[];
    try{
      for(const key of Object.keys(localStorage)){
        if(key!==SAVE_KEY && !key.startsWith(prefix))continue;
        const g=browserStorage(key).read();
        if(!g)continue;
        const title=JSON.parse(localStorage.getItem(key)).heroName||CLASSES[g.player.classId].name;
        rows.push({title,key,data:snapshot(g)});
      }
    }catch{/* Private browsing may disable persistence. */}
    return rows;
  }
  async function create(data,title){
    if(!fromSnapshot(data))throw Error('호환되지 않는 저장입니다.');
    if(remote){
      const file=await remote.write(null,{title,data,revision:crypto.randomUUID()});
      start(data,title,null,file);
    }else{
      let key=SAVE_KEY;
      try{if(localStorage.getItem(key)||name.value.trim())key=prefix+crypto.randomUUID();}
      catch{/* Show storage failure in game. */}
      start(data,title,key);
    }
  }
  async function refresh(){
    list.replaceChildren();
    login.hidden=!!remote;
    logout.hidden=ui['reload-heroes'].hidden=!remote;
    ui['hero-source'].textContent=remote?'Google Drive · 내 캐릭터':'이 브라우저';
    const locals=localHeroes();
    showClasses(false);
    if(remote){
      const files=await remote.list();
      for(const file of files){
        const props=file.appProperties;
        if(!props || !Object.hasOwn(CLASSES,props.role))continue;
        const label=props.title+' · '+CLASSES[props.role].name+' Lv.'+props.level;
        button(label,async()=>{
          const latest=JSON.parse(localStorage.getItem(draftKey));
          if(latest && latest.revision!==props.revision){
            if(latest.base!==props.revision)throw Error('기기 간 진행이 달라요. 미전송 기록을 먼저 별도 복구하세요');
            start(latest.data,latest.title,null,file);
            return;
          }
          const record=await remote.read(file);
          start(record.data,record.title,null,file);
        },props.role,props.bookmark);
        const draftKey='wellside:draft:'+file.id;
        const draft=JSON.parse(localStorage.getItem(draftKey));
        if(draft && draft.revision!==props.revision){
          button('미전송 기록 별도 복구 · '+props.title,async()=>{
            await create(draft.data,props.title.slice(0,12)+' 복구');
            localStorage.removeItem(draftKey);
          });
        }
      }
      showClasses(!files.length);
    }else showClasses(!locals.length);
    for(const {title,key,data} of locals){
      const label=title+' · '+CLASSES[data.player.classId].name+' Lv.'+data.player.level;
      button((remote?'계정으로 복사 · ':'')+label,()=>remote?create(data,title):start(data,title,key),data.player.classId,storyBookmark(data));
    }
    announce(remote?'캐릭터별로 Google Drive에 저장합니다.':'이 주소와 브라우저에만 저장됩니다.');
    dialog.scrollTop=0;
  }
  login.onclick=()=>run(async()=>{
    if(!clientId)throw Error('Google 로그인을 준비 중입니다');
    if(!window.google?.accounts)throw Error('Google 로그인을 불러오지 못했어요');
    remote=await authorize(clientId);
    await refresh();
  });
  if(clientId){
    const script=document.createElement('script');
    script.src='https://accounts.google.com/gsi/client';
    script.async=true;
    document.head.append(script);
  }else{
    login.textContent='Google 로그인 준비 중';
    login.disabled=true;
  }
  logout.onclick=()=>run(async()=>{remote=null;await refresh();});
  ui['reload-heroes'].onclick=()=>run(refresh);
  ui['new-hero'].onclick=()=>{showClasses(true);name.focus();};
  ui['import-hero'].onchange=e=>{
    const file=e.target.files[0];
    e.target.value='';
    if(file)run(async()=>{
      if(file.size>2000000)throw Error('파일 크기가 너무 큽니다');
      const data=JSON.parse(await file.text());
      const game=fromSnapshot(data);
      if(!game)throw Error('게임 저장 파일을 선택하세요');
      await create(snapshot(game),String(data.heroName||CLASSES[game.player.classId].name).slice(0,16));
    });
  };
  return {
    open(before){
      dialog.showModal();
      name.value='';
      run(async()=>{
        let warning='';
        try{await before?.();}catch(e){warning=e.message;}
        await refresh();
        if(warning)announce(warning+' · 이 기기의 미전송 기록을 확인하세요.');
      });
    },
    choose:g=>run(()=>create(snapshot(g),name.value.trim()||CLASSES[g.player.classId].name))
  };
}
