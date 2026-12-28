import {test} from 'node:test';
import assert from 'node:assert/strict';
import {syncSlot,drive} from '../../src/drive.js';
const file={id:'a',appProperties:{revision:'old'}};
test('266 미전송 플레이 보관, 직렬 전송, 성공한 초안만 제거',async()=>{
  const local=new Map(),writes=[];
  const slot=syncSlot({async write(base,record){
    writes.push([base.appProperties.revision,record]);
    return {id:'a',appProperties:{revision:record.revision}};
  }},file,'나루',{getItem:k=>local.get(k),setItem:(k,v)=>local.set(k,v),removeItem:k=>local.delete(k)},()=>{});
  slot.write({xp:1});
  const first=slot.flush();
  slot.write({xp:2});
  await first;
  assert.equal(JSON.parse(local.get('wellside:draft:a')).data.xp,2);
  await slot.flush();
  assert.equal(writes[1][0],writes[0][1].revision);
  assert.equal(local.size,0);
});
test('266 다른 기기가 진행한 파일에는 업로드하지 않는다',async t=>{
  const requests=t.mock.method(globalThis,'fetch',async()=>Response.json({appProperties:{revision:'new'}}));
  await assert.rejects(drive('test').write(file,{title:'이름',revision:'local',data:{player:{classId:'hunter',level:1}}}),/다른 기기/);
  assert.equal(requests.mock.callCount(),1);
});
