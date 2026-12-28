import {test,expect} from '@playwright/test';
import {createGame,snapshot,SAVE_KEY} from '../../src/state.js';

test('241 다섯 레벨 위의 적에게 빗나감과 적중률 표시',async({page})=>{
  const g=createGame('hunter');
  Object.assign(g.quests,{restore:'restored',well:'restored',hunt:'done',training:'learned',forest:'scout'});
  g.player.level=5;
  const m=g.monsters.find(m=>m.kind==='moss'&&m.levels?.[1]===10);
  Object.assign(m,{level:10,health:227});
  Object.assign(g.player,{x:m.x+45,y:m.y});
  for(const other of g.monsters)if(m!==other)Object.assign(other,{health:0,respawn:25});
  await page.addInitScript(([key,data])=>{
    localStorage.setItem(key,data);
    Math.random=()=>.92;
  },[SAVE_KEY,JSON.stringify(snapshot(g))]);
  await page.goto('/');
  await expect(page.locator('#target-effects')).toContainText('적중 8%',{timeout:45000});
  const hp=await page.locator('#target-health').evaluate(el=>el.value);
  await page.keyboard.press('1');
  await expect(page.locator('[data-outcome="miss"]').first()).toContainText('빗나감');
  await expect(page.locator('#attack-button')).toHaveAttribute('aria-pressed','true');
  expect(await page.locator('#target-health').evaluate(el=>el.value)).toBe(hp);
});
