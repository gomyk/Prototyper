import {test,expect} from '@playwright/test';
import {createGame,snapshot,SAVE_KEY} from '../../src/state.js';
import {PLACES} from '../../src/world.js';

async function visit(page,id='caretaker',quests={hunt:'hunt'},level=1){
  const game=createGame('hunter');
  Object.assign(game.quests,quests);
  game.player.level=level;
  if(id!=='caretaker')Object.assign(game.player,{x:PLACES[id].x+30,y:PLACES[id].y+8});
  await page.addInitScript(([key,data])=>localStorage.setItem(key,data),[SAVE_KEY,JSON.stringify(snapshot(game))]);
  await page.goto('/');
  await expect(page.locator('#world')).toBeFocused({timeout:50000});
}
test('246 대화 확대 중 이동 정지와 카메라 복귀',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await visit(page);
  const world=page.locator('#world');
  const zoom=async()=>Number((await world.getAttribute('data-camera')).split(',')[2]);
  const base=await zoom();
  const x=await world.getAttribute('data-position-x');
  await page.keyboard.press('e');
  await expect(page.locator('#game-hud')).toBeHidden();
  await page.keyboard.down('d');
  await expect.poll(zoom).toBeGreaterThan(base+.1);
  await page.keyboard.up('d');
  await expect(world).toHaveAttribute('data-position-x',x);
  await page.keyboard.press('Escape');
  await expect.poll(zoom).toBeCloseTo(base);
  await expect(page.locator('#game-hud')).toBeVisible();
});
