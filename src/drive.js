import {storyBookmark} from './arrival.js';
const scope='https://www.googleapis.com/auth/drive.appdata';
const api='https://www.googleapis.com/drive/v3/files';
const upload='https://www.googleapis.com/upload/drive/v3/files';
const fields='id,name,version,appProperties,modifiedTime';
const filename='wellside-v1.json';

export function authorize(clientId){
  return new Promise((resolve,reject)=>{
    const cancel=()=>reject(Error('Google 로그인을 취소했거나 팝업이 차단됐어요.'));
    google.accounts.oauth2.initTokenClient({
      client_id:clientId,scope,include_granted_scopes:false,error_callback:cancel,
      callback:result=>{
        if(!result.access_token || !result.scope?.split(' ').includes(scope)){
          reject(Error('게임 전용 폴더 사용을 허용해야 계정에 저장할 수 있어요.'));
        }else resolve(drive(result.access_token));
      }
    }).requestAccessToken({prompt:'select_account'});
  });
}

export function drive(token){
  async function request(url,options={}){
    const response=await fetch(url,{...options,cache:'no-store',signal:AbortSignal.timeout(15000),
      headers:{...options.headers,Authorization:'Bearer '+token}});
    if(response.status===401)throw Error('Google 연결 만료 · 다시 로그인하세요.');
    if(response.status===412)throw Error('다른 기기의 저장이 있어요. 목록에서 복구본을 확인하세요.');
    if(!response.ok)throw Error('Google Drive 연결 실패 ('+response.status+')');
    return response;
  }
  async function metadata(id){
    return request(api+'/'+encodeURIComponent(id)+'?fields='+fields);
  }
  return {
    async list(){
      const files=[];
      const params=new URLSearchParams({spaces:'appDataFolder',q:"trashed = false and name = '"+filename+"'",
        fields:'nextPageToken,files('+fields+')',orderBy:'modifiedTime desc'});
      do{
        const page=await (await request(api+'?'+params)).json();
        files.push(...(page.files??[]));
        if(!page.nextPageToken)return files;
        params.set('pageToken',page.nextPageToken);
      }while(true);
    },
    async read(file){
      const data=await (await request(api+'/'+encodeURIComponent(file.id)+'?alt=media')).json();
      if(data.revision!==file.appProperties?.revision)throw Error('저장이 변경됐어요. 목록을 새로 불러오세요.');
      return data;
    },
    async write(file,record,keepalive=false){
      const headers={};
      const meta={appProperties:{title:record.title,revision:record.revision,
        bookmark:storyBookmark(record.data),role:record.data.player.classId,level:String(record.data.player.level)}};
      if(file){
        const check=await metadata(file.id);
        const current=await check.json();
        if(current.appProperties?.revision!==file.appProperties.revision && current.appProperties?.revision!==record.revision)
          throw Error('다른 기기에서 진행했어요. 복구본을 확인하세요.');
        if(current.appProperties?.revision===record.revision)return current;
        const tag=check.headers.get('etag');
        if(tag)headers['If-Match']=tag;
      }else Object.assign(meta,{name:filename,parents:['appDataFolder']});
      const boundary='wellside_'+crypto.randomUUID();
      headers['Content-Type']='multipart/related; boundary='+boundary;
      const body=[meta,record].map(x=>'--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify(x)+'\r\n').join('')+'--'+boundary+'--';
      const path=file?'/'+encodeURIComponent(file.id):'';
      return (await request(upload+path+'?uploadType=multipart&fields='+fields,
        {method:file?'PATCH':'POST',headers,body,keepalive:keepalive && new Blob([body]).size<64000})).json();
    }
  };
}

// Each character owns a serialized upload queue. Save locally before waiting for Drive.
export function syncSlot(remote,file,title,local,status){
  let pending,active,timer,stopped=false;
  const key='wellside:draft:'+file.id;
  async function flush(background=false){
    clearTimeout(timer);
    timer=null;
    if(active)await active;
    if(!pending || stopped)return;
    const next=pending;
    active=(async()=>{
      try{
        file=await remote.write(file,next,background);
        if(next===pending){
          pending=null;
          if(JSON.parse(local.getItem(key))?.revision===next.revision)local.removeItem(key);
          status('Google Drive 저장됨');
        }else local.setItem(key,JSON.stringify({...pending,base:file.appProperties.revision}));
      }catch(error){
        status('동기화 대기 · '+error.message);
        throw error;
      }finally{active=null;}
    })();
    return active;
  }
  return {
    write(data){
      pending={title,data,revision:crypto.randomUUID(),base:file.appProperties.revision};
      if(!timer)timer=setTimeout(()=>flush().catch(()=>{}),15000);
      try{local.setItem(key,JSON.stringify(pending));return true;}catch{return false;}
    },
    flush,
    stop(){stopped=true;clearTimeout(timer);}
  };
}
