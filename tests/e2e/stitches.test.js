import {test,expect} from '@playwright/test';
import {createGame,SAVE_KEY,snapshot} from '../../src/state.js';

async function enter(page,g){
  await page.addInitScript(([key,data])=>localStorage.setItem(key,data),[SAVE_KEY,JSON.stringify(snapshot(g))]);
  await page.goto('/');
  await expect(page.locator('#world')).toBeFocused();
}

for(const auto of [false,true])test('271 '+(auto?'집중':'직접')+' 조사 후 실밥 수와 매듭 표시',async({page})=>{
  await page.setViewportSize(auto?{width:568,height:320}:{width:320,height:568});
  const g=createGame('knight');
  Object.assign(g.player,{x:850,y:465});
  Object.assign(g.quests,{hunt:'hunt',huntKills:16,huntLoot:auto?15:7});
  g.drops.push({id:'wolf-1',kind:'wolf',x:853,y:466,coins:2,charm:true,questHunt:true,lifetime:60});
  await enter(page,g);
  await page.keyboard.press(auto?'r':'e');
  const row=page.locator('#loot-log [data-item=stitch]');
  await expect(row).toHaveText('덮개 실밥'+(auto?16:8)+'/16',{timeout:5000});
  await expect(row.locator('canvas')).toBeInViewport();
  if(auto){
    const toast=await page.locator('#toast').boundingBox();
    const log=await row.boundingBox();
    expect(log.y+log.height<toast.y || log.x+log.width<toast.x,
      JSON.stringify({log,toast})).toBe(true);
  }
  await expect(row).toHaveCount(0,{timeout:12000});
});
test('272 우물 이야기에서 나루에게 실을 보여 준 뒤 의뢰를 수락한다',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  const g=createGame('hunter');
  Object.assign(g.quests,{hunt:'hunt',huntKills:9,huntLoot:8});
  await enter(page,g);
  await page.keyboard.press('e');
  const well=page.locator('[data-place-action="accept-well"]');
  await expect(well).toBeVisible();
  await page.locator('[data-preview=naru]').click();
  await expect(well).toBeHidden();
  await expect(page.locator('#place-chapter')).toHaveText('수레 덮개 · 8 / 16');
  await page.keyboard.press('e');
  await expect(page.locator('#talk-count')).toHaveText('2 / 4');
  await page.locator('#talk-all').click();
  await expect(page.locator('#place-text')).toContainText('비워');
  await page.locator('[data-preview=accept-well]').click();
  await well.click();
  await expect(page.locator('#place-dialog')).toBeHidden();
  expect(await page.evaluate(k=>JSON.parse(localStorage[k]).quests.well,SAVE_KEY)).toBe('inspect');
});
test('273 덮개는 순찰 일지에서 마을 기록으로 옮겨진다',async({page})=>{
  const g=createGame('hunter');
  Object.assign(g.quests,{hunt:'hunt',huntKills:16,huntLoot:16});
  await page.setViewportSize({width:320,height:568});
  await enter(page,g);
  await page.keyboard.press('j');
  const swatch=page.locator('.naru-cloth:visible');
  await expect(swatch).toHaveAccessibleName(/짧은 실/);
  await page.keyboard.press('Escape');
  await page.keyboard.press('e');
  await page.locator('[data-place-action=finish-hunt]').click();
  await page.locator('[data-place-action=close-report]').click();
  await page.keyboard.press('j');
  await expect(swatch).toHaveCount(0);
  await page.locator('#toggle-memory').click();
  await expect(swatch).toHaveAccessibleName(/잠든 개/);
});
test('276 사라진 시체에 미니맵과 일지가 계속 조사를 지시하지 않는다',async({page})=>{
  const g=createGame('knight');
  Object.assign(g.player,{x:850,y:465});
  Object.assign(g.quests,{hunt:'hunt',huntKills:16,huntLoot:15});
  g.drops.push({id:'wolf-1',kind:'wolf',x:853,y:466,coins:2,questHunt:true,lifetime:4});
  await enter(page,g);
  await page.keyboard.press('j');
  const tip=page.locator('#patrol-left');
  await expect(tip).toContainText('노란 표식이 남은 시체 1구');
  await page.keyboard.press('Escape');
  await expect(page.locator('#quest-tracker')).toContainText('다른 들짐승',{timeout:18000});
  await page.keyboard.press('j');
  await expect(tip).toContainText('새로 잡은');
  await expect(tip).not.toContainText('노란 표식');
});
