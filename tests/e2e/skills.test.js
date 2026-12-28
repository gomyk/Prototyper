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
