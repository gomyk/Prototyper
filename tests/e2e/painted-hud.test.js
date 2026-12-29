import {test,expect} from '@playwright/test';
import {createGame,SAVE_KEY,snapshot} from '../../src/state.js';

test.use({viewport:{width:568,height:320},hasTouch:true,isMobile:true});
test('가로에서 잠긴 기술을 누르면 그 기술의 원화와 설명만 열린다',async({page})=>{
  const game=createGame('knight');
  await page.addInitScript(([key,data])=>localStorage.setItem(key,data),[SAVE_KEY,JSON.stringify(snapshot(game))]);
  await page.goto('/');
  await expect(page.locator('#world')).toBeFocused();
  await expect(page.locator('#skill-icon')).toHaveAttribute('data-painted','true');
  await expect(page.locator('#attack-button canvas')).toHaveAttribute('data-painted','true');
  for(const id of ['skill','skill-two']){
    const slot=page.locator('#'+id+'-button');
    const name=await slot.locator('.slot-name').innerText();
    await slot.tap();
    await expect(page.locator('#skills-dialog')).toBeVisible();
    await page.waitForTimeout(350);
    await expect(page.locator('#chosen-name')).toContainText(name);
    const drawn=await page.locator('#chosen-icon').evaluate(canvas=>{
      const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
      return canvas.dataset.painted==='true' && pixels.filter((v,i)=>i%4===3&&v===255).length>10000;
    });
    expect(drawn).toBe(true);
    await page.keyboard.press('Escape');
  }
});
