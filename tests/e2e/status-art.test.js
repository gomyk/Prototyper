import {test,expect} from '@playwright/test';
import {createGame,snapshot,SAVE_KEY} from '../../src/state.js';

test('242 기사의 보호막이 이동 후에도 몸을 따라다니고 5초 후 사라진다',async({page})=>{
  const g=createGame('knight');
  g.quests.secondSkill=true;
  await page.addInitScript(([key,data])=>{
    localStorage.setItem(key,data);
    const ellipse=CanvasRenderingContext2D.prototype.ellipse;
    window.shields=[];
    CanvasRenderingContext2D.prototype.ellipse=function(...args){
      if(this.strokeStyle==='#87d6ffcc'||this.strokeStyle.includes('135, 214, 255')){
        window.shields.push([performance.now(),this.getTransform().e]);
      }
      return ellipse.apply(this,args);
    };
  },[SAVE_KEY,JSON.stringify(snapshot(g))]);
  await page.goto('/');
  await expect(page.locator('#world')).toBeFocused({timeout:40000});
  await page.keyboard.press('2');
  await expect.poll(()=>page.evaluate(()=>shields.length)).toBeGreaterThan(0);
  await page.keyboard.down('d');
  await page.waitForTimeout(500);
  await page.keyboard.up('d');
  await page.waitForTimeout(1200);
  expect(await page.evaluate(()=>shields.at(-1)[0]-shields[0][0])).toBeGreaterThan(1000);
  await expect.poll(()=>page.evaluate(()=>performance.now()-shields.at(-1)[0]),{timeout:10000}).toBeGreaterThan(550);
});
