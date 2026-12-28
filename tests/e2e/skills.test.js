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
