import {test,expect} from '@playwright/test';
import {arrivalLines} from '../../src/arrival.js';

test.use({viewport:{width:320,height:568},hasTouch:true,isMobile:true,deviceScaleFactor:2});
test('348 직업을 고르기 전 동문과 나루의 첫 배달을 본다',async({page})=>{
  await page.goto('/');
  const start=page.getByRole('dialog',{name:'나루'});
  await expect(start).toBeVisible();
  await expect(start.locator('.start-quote')).toHaveText(/다녀올게요/);
  const plate=start.locator('.start-image');
  await plate.locator('img').evaluate(el=>el.decode());
  for(const [width,height] of [[320,568],[568,320],[1280,800]]){
    await page.setViewportSize({width,height});
    await expect(plate).toBeInViewport({ratio:.95});
    expect(await start.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
  }
  await start.getByRole('button',{name:'기사',exact:true}).click();
  await expect(page.locator('#arrival-line')).toHaveText(arrivalLines[0][1]);
});
