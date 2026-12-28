import {chromium} from '@playwright/test';
import {createGame,snapshot,SAVE_KEY,maxHealth} from '../src/state.js';
import assert from 'node:assert/strict';
// Start npm run dev first. Use isolated pages so existing saves are untouched.
const port=process.env.PROTOTYPER_PORT ?? '4173';
const cycles=Number(process.argv[2] ?? 24);
assert(Number.isSafeInteger(cycles) && cycles>0);
const executablePath=process.env.CHROMIUM_PATH;
const b=await chromium.launch(executablePath ? {executablePath} : {channel:process.env.PROTOTYPER_TEST_CHANNEL ?? 'chrome'});
const views=[[320,568],[390,844],[844,390],[430,932],[740,360],[375,667]];
const classes=['knight','beast','hunter','rogue','priest','herbalist'];

let failed=0;
try{
for(const [i,[width,height]] of views.entries()){
 const p=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:2});
 const errors=[];
 p.on('pageerror',e=>errors.push(String(e)));
 try{
  const g=createGame(classes[i]);
  Object.assign(g.player,{level:10,x:515,y:465,learned:['opener','breath','sweep'],slots:['first','field','opener',null,null,'breath','sweep',null,null,null]});
  g.player.health=maxHealth(g.player);
  Object.assign(g.quests,{training:'learned',secondSkill:true,hunt:'hunt'});
  for(const m of g.monsters)if(m.kind!=='training')Object.assign(m,{health:0,respawn:999});
  await p.addInitScript(([k,s])=>localStorage.setItem(k,s),[SAVE_KEY,JSON.stringify(snapshot(g))]);
  await p.goto('http://127.0.0.1:'+port+'/');
  await p.waitForSelector('#world[data-camera]',{timeout:40000});
  await p.waitForSelector('#touch-stick',{timeout:5000});
  const c=await p.context().newCDPSession(p);
  const send=(type,...touchPoints)=>c.send('Input.dispatchTouchEvent',{type,touchPoints});
  const center=async(sel,id=2)=>{
   const box=await p.locator('#'+sel).boundingBox();
   assert(box,sel);
   return {x:box.x+box.width*.5,y:box.y+box.height*.5,id};
  };
  await p.evaluate(()=>{
   window.clicks=[];
   document.addEventListener('click',e=>clicks.push(e.target.closest('button')?.id),true);
  });
  const read=()=>p.locator('#world').getAttribute('data-position-x');
  // Count actual HUD clicks, including any extra native click after pointerup.
  const expected=[];
  let moved=0;
  for(let j=0;j<cycles;j++){
   const stick=await center('touch-stick',1);
   const start=Number(await read());
   stick.x+=start<630?16:-16;
   await send('touchStart',stick);
   for(const id of ['skill-page','slot-6-button','skill-page','attack-button','dodge-button']){
    const at=await center(id);
    await send('touchStart',stick,at);
    await p.waitForTimeout(65);
    await send('touchEnd',at);
    expected.push(id);
    await p.waitForTimeout(155);
   }
   await send(j%2?'touchCancel':'touchEnd');
   await p.waitForTimeout(210);
   assert.deepEqual(await p.evaluate(()=>clicks),expected);
   const end=Number(await read());
   if(Math.abs(start-end)>2)moved++;
   await p.waitForTimeout(160);
   assert.equal(Number(await read()),end);
   assert.equal(await p.evaluate(()=>visualViewport.scale),1);
  }
  assert.equal(moved,cycles);
  assert.deepEqual(errors,[]);
  console.log('PASS',width,height,classes[i],moved,expected.length);
 }catch(e){console.error('FAIL',width,height,classes[i],e.message.slice(0,320),e.stack.split('\n').at(-1));failed++}
 finally{await p.close()}
}
}finally{await b.close()}
process.exitCode=failed?1:0;
