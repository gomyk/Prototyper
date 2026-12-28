import {test,expect} from '@playwright/test';
import {createGame, snapshot, SAVE_KEY, maxMana, maxHealth} from '../../src/state.js';

test.setTimeout(90000);
async function load(page,g){
  await page.addInitScript(([key,data])=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,data);
  },[SAVE_KEY,JSON.stringify(snapshot(g))]);
  await page.goto('/');
  await expect(page.locator('#world')).toHaveAttribute('data-camera',/.+/,{timeout:50000});
}

test('222 기력과 최대 기력 표시',async({page})=>{
  await load(page,createGame('hunter'));
  await expect(page.locator('#mana-meter')).toHaveAccessibleName('기력');
  await expect(page.locator('#mana-number')).toContainText('기력');
  await page.locator('#character-info-toggle').click();
  await expect(page.locator('#sheet-stats')).toContainText('최대 기력');
});

test('223 단에게 첫 수련을 수락해 일지와 저장에 반영',async({page})=>{
  const g=createGame('hunter');
  g.player.level=3;g.quests.training='learned';
  const {PLACES}=await import('../../src/world.js');
  Object.assign(g.player,{x:PLACES.trainer.x+10,y:PLACES.trainer.y});
  await load(page,g);
  await page.keyboard.press('e');
  await page.getByRole('button',{name:/첫 호위 수락/}).click();
  await expect.poll(()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).quests.lesson?.id,SAVE_KEY)).toBe('opener');
  await page.keyboard.press('j');
  await expect(page.locator('#journal-page')).toContainText('매의 일격');
});

for(const mobile of [true,false])test('224 기술서 배치와 재접속 '+(mobile?'터치':'PC'),async({page})=>{
  if(mobile)await page.setViewportSize({width:320,height:640});
  const g=createGame('hunter');
  g.quests.training='learned';g.player.level=6;
  g.player.learned=['opener','breath'];g.player.slots[2]='opener';
  await load(page,g);
  await expect(page.locator('.skill-slot:visible')).toHaveCount(mobile?5:10);
  await page.locator('#skill-book-toggle').click();
  await page.locator('[data-skill-id="breath"]').click();
  await page.locator('[data-bind-slot="7"]').click();
  await page.locator('#close-skills').click();
  await expect(page.locator('[data-index="7"]')).toContainText('고른 숨');
  await page.reload();
  await expect(page.locator('[data-index="7"]')).toBeVisible({timeout:30000});
  if(mobile){
    await page.locator('#skill-page').click();
    await expect(page.locator('[data-index="2"]')).toBeVisible();
  }
});
