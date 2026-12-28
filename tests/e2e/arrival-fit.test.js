import {test,expect} from '@playwright/test';
import {arrivalLine,arrivalLines} from '../../src/arrival.js';

test.use({isMobile:true,hasTouch:true,viewport:{width:320,height:568}});
test('282 최대 길이 이름과 다음 대화 버튼이 화면을 돌려도 보인다',async({page})=>{
  const name='봄바람따라돌아온나그네푸른달빛길';
  expect(name).toHaveLength(16);
  await page.goto('/');
  await page.locator('#hero-name').fill(name);
  await page.getByRole('button',{name:'기사',exact:true}).tap();
  await expect(page.locator('#arrival')).toBeVisible();
  for(const [i,[speaker,line]] of arrivalLines.entries()){
    await expect(page.locator('#arrival-line')).toHaveText(line);
    if(speaker==='player')await expect(page.locator('#arrival-speaker')).toHaveText('나 · '+name);
    for(const [width,height] of [[320,568],[568,320]]){
      await page.setViewportSize({width,height});
      const clipped=await page.evaluate(()=>['#arrival-speaker','.arrival-panel','#arrival-next','#arrival-page'].filter(s=>{
        const el=document.querySelector(s);
        return el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1;
      }));
      expect(clipped,'대화 '+(i+1)+' 쪽, 폭 '+width).toEqual([]);
    }
    await page.waitForTimeout(255);
    await page.locator('#arrival-next').tap();
  }
  await expect(page.locator('#world')).toBeFocused();
  await page.waitForTimeout(500);
  await page.locator('#interact-button').tap();
  await page.locator('#talk-next').tap();
  await expect(page.locator('#place-text .hero-speaker:visible')).toContainText(name);
  await expect(page.locator('[data-place-action=accept-well]')).toBeInViewport({ratio:1});
  await page.locator('#close-dialog').tap();
  await expect(page.locator('#world')).toBeFocused();
});

import {CLASSES} from '../../src/world.js';
import {createGame,snapshot,SAVE_KEY} from '../../src/state.js';
for(const id of Object.keys(CLASSES))test('365 도랑에서 돌아온 '+id+'의 대답과 나루의 빵 부탁',async({page})=>{
  const g=createGame(id);
  g.arrival=4;
  await page.addInitScript(([key,data])=>localStorage.setItem(key,data),[SAVE_KEY,JSON.stringify(snapshot(g))]);
  await page.goto('/');
  const next=page.locator('#arrival-next');
  for(const i of [4,5]){
    const text=page.locator('#arrival-line');
    await expect(text).toHaveText(arrivalLine(i,id)[1],{timeout:15000});
    if(i===5)await expect(text).toContainText('빵 하나');
    for(const size of [{width:320,height:568},{width:568,height:320}]){
      await page.setViewportSize(size);
      await expect(text).toBeInViewport({ratio:.99,timeout:3000});
      await expect(next).toBeInViewport({ratio:.99,timeout:3000});
    }
    if(i===4){
      await page.waitForTimeout(350);
      await next.tap();
    }
  }
});
