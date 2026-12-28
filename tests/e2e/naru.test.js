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
test('268 순찰에서 찾은 짧은 실을 나루가 받아 든다',async({page})=>{
  const g=createGame('hunter');
  Object.assign(g.quests,{hunt:'hunt',huntKills:16,huntLoot:16});
  await savedScene(page,g);
  await expect(page.locator('#place-text span:visible')).toContainText('짧은 실');
  await page.locator('#talk-next').click();
  await expect(page.locator('#place-text span:visible')).toContainText('나루');
  await page.locator('#talk-all').click();
  await expect(page.locator('#place-text')).toContainText('길은 옆으로');
  await page.locator('[data-place-action=finish-hunt]').click();
  await expect(page.locator('#place-receipt')).toContainText('순찰 보상');
});
