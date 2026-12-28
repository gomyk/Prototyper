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
