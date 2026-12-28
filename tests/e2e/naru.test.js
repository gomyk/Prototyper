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
