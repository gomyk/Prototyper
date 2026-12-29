import {test,expect} from '@playwright/test';
import {readArrival} from './read-arrival.js';
test('267 나루의 부탁을 다시 읽고 첫 순찰 시작',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await page.goto('/');
  await page.getByRole('button',{name:'기사',exact:true}).click();
  await expect(page.locator('#arrival')).toBeVisible();
  for(let n=0;n<3;n++){
    await page.waitForTimeout(300);
    await page.locator('#arrival-next').click();
  }
  await expect(page.locator('#arrival-speaker')).toHaveText('나루');
  await page.reload();
  await expect(page.locator('#arrival-speaker')).toHaveText('나루');
  await page.setViewportSize({width:568,height:320});
  await readArrival(page,3);
  await expect(page.locator('#quest-tracker')).toContainText('0 / 16');
});
import {createGame,snapshot,SAVE_KEY} from '../../src/state.js';
async function savedScene(page,g){
  await page.addInitScript(([k,v])=>localStorage.setItem(k,v),[SAVE_KEY,JSON.stringify(snapshot(g))]);
  await page.goto('/');
  await expect(page.locator('#world')).toBeFocused();
  await page.keyboard.press('e');
}
test('268 장작을 모으고 나루가 빵집 개 얘기를 한다',async({page})=>{
  const g=createGame('hunter');
  Object.assign(g.quests,{hunt:'hunt',huntKills:16,huntLoot:16});
  await savedScene(page,g);
  await expect(page.locator('#place-text span:visible')).toContainText('장작 다 주웠어');
  await page.locator('#talk-next').click();
  await expect(page.locator('#place-text span:visible')).toContainText('나루');
  await page.locator('#talk-all').click();
  await expect(page.locator('#place-text')).toContainText('집까지 따라왔어요');
  await page.locator('[data-place-action=finish-hunt]').click();
  await expect(page.locator('#place-receipt')).toContainText('순찰 보상');
});
test('269 숲의 명부에 눌린 이름을 우물가에서 나루가 알아본다',async({page})=>{
  const g=createGame('hunter');
  g.player.level=10;
  Object.assign(g.quests,{hunt:'done',well:'restored',provisionIndex:8,restore:'restored',forest:'done',mantleClaimed:true});
  await page.setViewportSize({width:320,height:568});
  await savedScene(page,g);
  const read=()=>page.evaluate(key=>Boolean(JSON.parse(localStorage.getItem(key)).quests.homecomingRead),SAVE_KEY);
  await expect(page.locator('#place-title')).toContainText('나루');
  expect(await read()).toBe(false);
  await page.locator('#talk-all').click();
  await expect(page.locator('#place-text')).toContainText('제 이름');
  await expect(page.locator('#place-actions button')).toHaveCount(0);
  expect(await read()).toBe(true);
});
test('270 캐릭터의 이름을 도입과 주민 대화에 표시한다',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await page.goto('/');
  await page.locator('#hero-name').fill('나루');
  await page.getByRole('button',{name:'기사',exact:true}).click();
  await expect(page.locator('#arrival')).toBeVisible();
  await page.waitForTimeout(320);
  await page.locator('#arrival-next').click();
  await expect(page.locator('#arrival-speaker')).toHaveText('나 · 나루');
  await readArrival(page,1);
  await page.keyboard.press('e');
  await page.locator('#talk-next').click();
  await expect(page.locator('#place-text .hero-speaker:visible')).toHaveText('나 · 나루');
});

test('299 모아와 주인공과 나루의 큰 초상화가 대화에 맞춰 바뀐다',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await page.goto('/');
  await page.getByRole('button',{name:'기사',exact:true}).click();
  const face=page.locator('#arrival-face');
  await expect(face).toHaveAttribute('width','144');
  await expect(face).toHaveCSS('image-rendering','auto');
  const frames=new Set();
  for(const [i,id] of ['caretaker','knight','caretaker','child'].entries()){
    if(i){
      await page.waitForTimeout(310);
      await page.locator('#arrival-next').click();
    }
    await expect(face).toHaveAttribute('data-portrait',id);
    if(id!=='knight')await expect(face).toHaveAttribute('data-expression',i===2?'relieved':'concerned');
    frames.add(await face.evaluate(c=>c.toDataURL()));
  }
  expect(frames.size).toBe(4);
  await page.setViewportSize({width:568,height:320});
  await expect(face).toBeInViewport({ratio:1});
  await expect(page.locator('#arrival-speaker')).toHaveText('나루');
  await expect(page.locator('#arrival-line')).toBeInViewport({ratio:1});
  await expect(page.locator('#arrival-next')).toBeInViewport({ratio:1});
});

test('300 귀환 대화의 조명은 나루와 플레이어를 따르고 전체 보기에선 걷힌다',async({page})=>{
  const g=createGame('hunter');
  g.player.level=10;
  Object.assign(g.quests,{hunt:'done',well:'restored',provisionIndex:8,restore:'restored',forest:'done',mantleClaimed:true});
  await page.setViewportSize({width:320,height:568});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.addInitScript(()=>{
    const proto=CanvasRenderingContext2D.prototype;
    const radial=proto.createRadialGradient;
    window.lights=[];
    proto.createRadialGradient=function(x,y,r,a,b,c){
      if(r===7 && c===110)window.lights.push(x);
      return radial.call(this,x,y,r,a,b,c);
    };
  });
  await savedScene(page,g);
  await page.waitForFunction(()=>window.lights.length>1);
  const x=await page.evaluate(()=>window.lights.at(-1));
  await page.locator('#talk-next').click();
  await page.waitForFunction(x=>Math.abs(window.lights.at(-1)-x)>20,x);
  await page.locator('#talk-all').click();
  expect(await page.evaluate(async()=>{
    const wait=()=>new Promise(resolve=>requestAnimationFrame(resolve));
    await wait();
    const last=window.lights.length;
    for(let i=0;i<5;i++)await wait();
    return window.lights.length-last;
  })).toBe(0);
});
