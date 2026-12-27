import { test, expect } from '@playwright/test';
import { createGame, SAVE_KEY, snapshot } from '../../src/state.js';
import { CLASSES } from '../../src/world.js';

test('효과음을 기다리는 중에도 권역 그림을 준비하고 끝나면 직업 선택을 연다', async ({ page }) => {
  let release;
  const held = new Promise(resolve => { release = resolve; });
  const audio = page.waitForRequest('**/hit.wav');
  const gates = page.waitForRequest('**/land-gates.png');
  await page.route('**/hit.wav', async route => {
    await held;
    await route.continue();
  });
  try {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await Promise.all([audio, gates]);
    await expect(page.locator('#loading-count')).toHaveText(/^[1-9]\d* \/ \d+$/);
    await expect(page.locator('#loading-progress')).toBeVisible();
    await expect(page.locator('#character-dialog')).toBeHidden();
  } finally {
    release();
  }
  await expect(page.locator('#character-dialog')).toBeVisible({ timeout: 15000 });
  await expect(page.locator('#scene-loading')).toBeHidden();
});

test.describe('세로 화면', () => {
  test.use({ viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true });
  test('그림 실패 후 같은 슬롯의 캐릭터로 재시도한다', async ({ page }) => {
    const key = SAVE_KEY + '-level1-158';
    const save = JSON.stringify(snapshot(createGame('hunter')));
    await page.addInitScript(([key, save]) => {
      if (!sessionStorage.seeded) {
        localStorage.setItem(key, save);
        sessionStorage.seeded = 'yes';
      }
    }, [key, save]);
    await page.route('**/land-gates.png', route => route.abort(), { times: 1 });
    await page.goto('/?profile=level1-158');
    const retry = page.getByRole('button', { name: '다시 시도' });
    await expect(retry).toBeFocused();
    await expect(page.locator('#loading-progress')).toBeHidden();
    expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe(save);
    await retry.tap();
    await expect(page.locator('#world')).toBeFocused({ timeout: 15000 });
    await expect(page.locator('#character-name')).toContainText(CLASSES.hunter.name);
    await expect(page.locator('#scene-loading')).toBeHidden();
    await expect(page).toHaveURL(/profile=level1-158$/);
  });
});
