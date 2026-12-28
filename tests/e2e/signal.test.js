import {test,expect} from '@playwright/test';
import {createGame,SAVE_KEY,snapshot} from '../../src/state.js';
import {PLACES} from '../../src/world.js';

async function atSite(page,id,stage){
  const g=createGame('knight');
  g.player.level=6;
  Object.assign(g.quests,{hunt:'done',provisionIndex:5,provisionStage:'active',...stage});
  Object.assign(g.player,PLACES[id]);
  await page.addInitScript(([key,data])=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,data);
  },[SAVE_KEY,JSON.stringify(snapshot(g))]);
  await page.goto('/');
  await expect(page.locator('#world')).toBeFocused();
  await page.keyboard.press('e');
}
test('277 수레에 남긴 발자국과 긴 꼬리가 쪽지와 일지에 이어진다',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await atSite(page,'cart',{});
  const mark=page.locator('#place-text .signal-mark');
  await expect(mark).toBeHidden();
  await page.locator('#talk-next').click();
  await page.locator('#talk-next').click();
  await expect(mark).toHaveAccessibleName(/발자국 둘/);
  await expect(mark).toBeInViewport();
  await page.locator('#talk-prev').click();
  await expect(mark).toBeHidden();
  await page.locator('#talk-all').click();
  await expect(mark).toBeVisible();
  await page.locator('[data-place-action="provision-inspect"]').click();
  await page.keyboard.press('j');
  await page.locator('[data-journal-quest=horn]').click();
  await expect(page.locator('#journal-page .signal-mark')).toHaveAccessibleName(/긴 꼬리/);
});

test('277 가로 수레 답장과 보상이 스크롤 없이 보인다',async({page})=>{
  await page.setViewportSize({width:568,height:320});
  await atSite(page,'cart',{provisionStep:1,horn:'report'});
  await page.locator('#talk-next').click();
  await expect(page.locator('#place-text .signal-mark')).toBeInViewport();
  await expect(page.locator('[data-place-action="horn-finish"]')).toBeInViewport({ratio:1});
  await page.locator('#close-dialog').click();
  await expect(page.locator('#place-dialog')).toBeHidden();
});
