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

test('349 작은 화면에서 여섯 직업의 얼굴과 첫 기술을 한 번에 비교한다',async({page})=>{
  await page.goto('/');
  const roster=page.locator('#class-list');
  await expect(roster.locator('canvas[data-portrait]')).toHaveCount(6);
  for(const [width,height] of [[320,568],[568,320],[390,844]]){
    await page.setViewportSize({width,height});
    await expect(roster).toBeInViewport({ratio:.99});
    const clipping=await roster.locator('.class-choice').evaluateAll(buttons=>
      buttons.filter(b=>b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1).map(b=>b.ariaLabel));
    expect(clipping).toEqual([]);
  }
  await page.locator('#hero-name').fill('다온');
  await page.getByRole('button',{name:'사냥꾼',exact:true}).tap();
  await expect(page.locator('#arrival')).toBeVisible();
  await page.waitForTimeout(300);
  await page.locator('#arrival-next').tap();
  await expect(page.locator('#arrival-speaker')).toContainText('다온');
});
