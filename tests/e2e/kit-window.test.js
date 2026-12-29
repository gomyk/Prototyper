import { expect, test } from '@playwright/test';
import { grantGear } from '../../src/items.js';
import { ARMOR_SETS } from '../../src/sets.js';
import { createGame, SAVE_KEY, snapshot } from '../../src/state.js';

async function touchTarget(page, selector) {
  const locator = page.locator(selector).first();
  const target = await locator.evaluate(element => {
    const rect = element.getBoundingClientRect();
    const points = [rect.top + 2, rect.bottom - 2];
    return {
      visible: points.every(y => element.contains(document.elementFromPoint(rect.left + rect.width / 2, y))),
      width: rect.width, height: rect.height,
    };
  });
  expect(target.visible, selector).toBe(true);
  expect(target.width, selector).toBeGreaterThanOrEqual(40);
  expect(target.height, selector).toBeGreaterThanOrEqual(40);
  return locator;
}

test.use({ hasTouch: true, isMobile: true });
for (const [width, height] of [[320, 568], [568, 320], [844, 390]]) {
  test(`${width} 가방과 장비에서 장착과 파괴 취소 후 능력치를 처음부터 읽는다`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const game = createGame('rogue');
    game.player.level = 9;
    Object.assign(game.quests, { hunt: 'done', provisionIndex: 8, restore: 'restored', forest: 'done' });
    ARMOR_SETS[0].pieces.forEach(key => grantGear(game.player, key));
    await page.addInitScript(([key, data]) => localStorage.setItem(key, data), [SAVE_KEY, JSON.stringify(snapshot(game))]);
    await page.goto('/');
    await expect(page.locator('#world')).toBeFocused();
    await page.locator('#bag-toggle').tap();
    const tap = async selector => (await touchTarget(page, selector)).tap();
    await tap('#bag-grid button:has([data-set-item])');
    await expect(page.locator("#item-title canvas")).toHaveAttribute("data-set-item",ARMOR_SETS[0].pieces[0]);
    const preview=page.locator("#item-title canvas");
    const original=await preview.elementHandle();
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    expect(await original.evaluate(canvas=>canvas.isConnected)).toBe(true);
    await touchTarget(page, '#bag-guide');
    await tap('#bag-gear-action');
    await expect(page.locator('#bag-gear-meta')).toContainText('장착 중');
    await tap('#destroy-item');
    await expect(page.locator('#destroy-cancel')).toBeFocused();
    await tap('#destroy-cancel');
    await tap('#bag-equipment');
    await tap('[data-gear-slot=hands]');
    await expect(page.locator("#equipment-name canvas")).toHaveAttribute("data-set-item",ARMOR_SETS[0].pieces[0]);
    await tap('#equipment-destroy');
    await tap('#equipment-cancel');
    await tap('#stats-pane-tab');
    await expect(page.locator('#sheet-mana')).toHaveText(/^기력/);
    await expect(page.locator('#sheet-mana')).toHaveClass(/energy/);
    await page.locator('#stat-help summary').tap();
    await tap('#gear-pane-tab');
    await tap('#stats-pane-tab');
    await expect(page.locator('#stats-pane')).toHaveJSProperty('scrollTop', 0);
    await expect(page.locator('#sheet-name')).toBeInViewport({ ratio: 1 });
    await tap('#equipment-back-bag');
    await expect(page.locator('#bag-gear-meta')).toContainText('장착 중');
    await tap('#close-bag');
    await expect(page.locator('#world')).toBeFocused();
  });
}

test('382 세로 가방은 기본 세 줄이 보이고 가로 회복 뒤 의뢰로 돌아온다',async({page})=>{
  const game=createGame('knight');
  Object.assign(game.player,{health:18,materials:['tonic','ether','tonic']});
  game.quests.hunt='hunt';
  await page.addInitScript(([key,data])=>localStorage.setItem(key,JSON.stringify(data)),[SAVE_KEY,snapshot(game)]);
  await page.setViewportSize({width:320,height:568});
  await page.goto('/');
  await expect(page.locator('#world')).toBeFocused({timeout:60000});
  await page.locator('#bag-toggle').tap();
  await page.locator('#bag-grid').getByRole('button',{name:/회복 물약/}).tap();
  for(const [width,height] of [[320,568],[360,576],[375,667],[390,844]]){
    await page.setViewportSize({width,height});
    await expect(page.locator('#bag-grid .bag-cell')).toHaveCount(18);
    await expect(page.locator('#bag-grid .bag-cell').last()).toBeInViewport({ratio:.99});
    await touchTarget(page,'#use-item');
    await touchTarget(page,'#destroy-item');
  }
  await page.locator('#close-bag').tap();
  await page.setViewportSize({width:568,height:320});
  const tracker=page.locator('#quest-tracker');
  await expect(tracker).toBeVisible();
  await page.locator('#quick-tonic').tap();
  await expect(page.locator('#toast')).toBeVisible();
  await expect(tracker).toBeHidden();
  await expect(tracker).toBeVisible({timeout:8000});
});
