import { expect, test } from '@playwright/test';
import { createGame, SAVE_KEY, snapshot } from '../../src/state.js';
import { arrivalLines } from '../../src/arrival.js';

test.use({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
async function enter(page, game) {
  await page.addInitScript(([key, data]) => localStorage.setItem(key, data), [SAVE_KEY, JSON.stringify(snapshot(game))]);
  await page.goto('/');
}

test('도입의 본문을 눌러도 마지막 쪽은 순찰을 시작하지 않는다', async ({page}) => {
  const game = createGame('priest');
  game.arrival = arrivalLines.length - 2;
  await enter(page, game);
  const line = page.locator('#arrival-line');
  await expect(line).toHaveText(arrivalLines.at(-2)[1]);
  await page.waitForTimeout(320);
  await line.tap();
  await expect(line).toHaveText(arrivalLines.at(-1)[1]);
  await page.waitForTimeout(320);
  await line.tap();
  await expect(page.locator('#arrival')).toBeVisible();
  await page.locator('#arrival-next').tap();
  await expect(page.locator('#world')).toBeFocused();
});

test('빵집 개 이야기를 읽던 자리가 전체 대화에서도 보이고 보상은 보고 버튼으로 받는다', async ({page}) => {
  const game = createGame('priest');
  Object.assign(game.quests, { hunt: 'hunt', huntKills: 16, huntLoot: 16, askedNaru: true });
  await enter(page, game);
  await expect(page.locator('#world')).toBeFocused();
  await page.keyboard.press('e');
  const text = page.locator('#place-text');
  await text.tap();
  await expect(page.locator('#place-icon')).toHaveAttribute('data-portrait', 'child');
  const next = page.locator('#talk-next');
  for (let i=0; i<4; i++) await next.tap();
  await page.locator('#talk-all').tap();
  const marked = text.locator('.current-line');
  await expect(marked).toContainText('집까지 따라왔어요');
  await expect(marked).toBeInViewport();
  const reward = page.locator('[data-place-action="finish-hunt"]');
  await expect(reward).toBeInViewport({ratio:1});
  await page.setViewportSize({width:568,height:320});
  await expect(marked).toBeInViewport({ratio:.9});
  await expect(reward).toBeInViewport({ratio:1});
  await page.locator('#talk-all').tap();
  await expect(text.locator('> span:visible')).toContainText('집까지 따라왔어요');
  await next.tap();
  await text.tap();
  await expect(page.locator('#place-receipt')).toBeHidden();
  await page.locator('[data-place-action="finish-hunt"]').tap();
  await expect(page.locator('#place-receipt')).toContainText('순찰 보상');
  await text.tap();
  await expect(page.locator('#place-icon')).toHaveAttribute('data-portrait', 'priest');
  await expect(page.locator('#place-receipt')).toBeInViewport();
});
