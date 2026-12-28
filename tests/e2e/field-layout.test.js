import {test,expect} from '@playwright/test';
import {createGame,SAVE_KEY,snapshot} from '../../src/state.js';

test.use({isMobile:true,hasTouch:true});
test('274 좁은 가로 화면의 대상 정보와 집중 사냥 표시가 조작을 가리지 않는다',async({page})=>{
  const g=createGame('knight');
  Object.assign(g.player,{x:815,y:362});
  g.quests.hunt='hunt';
  await page.setViewportSize({width:568,height:320});
  await page.addInitScript(([key,data])=>localStorage.setItem(key,data),[SAVE_KEY,JSON.stringify(snapshot(g))]);
  await page.goto('/');
  await expect(page.locator('#world')).toBeFocused();
  await page.locator('#auto-button').tap();
  await expect(page.locator('#target-banner')).toBeVisible();
  await expect(page.locator('#auto-status')).toBeVisible();
  for(const [width,height] of [[568,320],[640,360],[740,360],[844,390]]){
    await page.setViewportSize({width,height});
    const overlaps=await page.evaluate(()=>{
      const bounds=selector=>document.querySelector(selector).getBoundingClientRect();
      const pairs=[['.vitals','#target-banner'],['.vitals','#zone'],['#zone','#target-banner'],
        ['#quest-tracker','#skill-bar'],['#quest-tracker','#toast'],['#target-banner','#map-toggle'],['#auto-status','.quick-menu'],['#auto-status','#skill-bar'],['#auto-status','#attack-time']];
      return pairs.filter(([a,b])=>{
        const x=bounds(a),y=bounds(b);
        return x.right>y.left && y.right>x.left && x.top<y.bottom && y.top<x.bottom;
      });
    });
    expect(overlaps, String(width)).toEqual([]);
  }
});

test('275 일지와 마을 기록의 마지막 항목에서도 헤더가 닿고 바로 닫힌다',async({page})=>{
  const g=createGame('hunter');
  g.player.level=8;
  Object.assign(g.quests,{hunt:'done',provisionIndex:8,restore:'restored',forest:'inspect',well:'restored',training:'learned'});
  await page.setViewportSize({width:568,height:320});
  await page.addInitScript(([key,data])=>localStorage.setItem(key,data),[SAVE_KEY,JSON.stringify(snapshot(g))]);
  await page.goto('/');
  await expect(page.locator('#world')).toBeFocused();
  for(const [width,height] of [[568,320],[320,568]]){
    await page.setViewportSize({width,height});
    await page.locator('#journal-toggle').tap();
    for(const panel of ['journal-pages','memory-pages']){
      if(panel==='memory-pages')await page.locator('#toggle-memory').tap();
      const visible=await page.locator('#'+panel).evaluate(el=>{
        el.scrollTop=el.scrollHeight;
        const close=document.querySelector('#close-journal');
        const box=close.getBoundingClientRect();
        return {close:document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)===close,
          overflow:el.closest('dialog').scrollHeight-el.closest('dialog').clientHeight,
          x:el.scrollWidth-el.clientWidth};
      });
      expect(visible).toEqual({close:true,overflow:0,x:0});
    }
    await page.locator('#close-journal').tap();
    await expect(page.locator('#world')).toBeFocused();
  }
});
