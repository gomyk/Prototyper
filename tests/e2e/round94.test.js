import { expect, test } from '@playwright/test';
import { createGame, SAVE_KEY, snapshot } from '../../src/state.js';

async function load(page, game) {
  await page.addInitScript(({ key, data }) => localStorage.setItem(key, JSON.stringify(data)), { key: SAVE_KEY, data: snapshot(game) });
  await page.goto('/');
  await expect(page.locator('#world')).toBeFocused();
}

test('94 퀘스트 몬스터의 이동하는 체력바 왼쪽에 아이콘을 그리고 대상의 레벨과 체력을 표시한다', async ({ page }) => {
  await page.addInitScript(() => {
    const context = CanvasRenderingContext2D.prototype;
    const fillRect = context.fillRect;
    const roundRect = context.roundRect;
    const bars = new WeakMap();
    window.questBarPositions = [];
    context.fillRect = function (x, y, width, height) {
      // The health strip is now drawn in physical pixels, the quest icon in world units.
      if (this.fillStyle === '#c6bbad' && width>0) {
        const t=this.getTransform();
        bars.set(this,{x:t.a*x+t.e,y:t.d*y+t.f});
      }
      return fillRect.apply(this, arguments);
    };
    context.roundRect = function (x, y, width, height, radius) {
      const bar = bars.get(this);
      const t=this.getTransform();
      if (width === 20 && height === 20 && radius === 4 && bar &&
          Math.abs(bar.x - ((x+23)*t.a+t.e)) <= .8 && Math.abs(bar.y - ((y+8.5)*t.d+t.f)) <= .51) {
        if (window.questBarPositions.length < 200) window.questBarPositions.push(bar.x);
      }
      return roundRect.apply(this, arguments);
    };
  });
  const game = createGame('knight');
  game.quests.hunt = 'hunt';
  Object.assign(game.player, { x: 835, y: 404, level:2 });
  const wolf = game.monsters[0];
  Object.assign(wolf, { level: 2, hp: 82, health: 82 });
  await load(page, game);
  await expect(page.locator('#target-info')).toHaveText(/Lv\. 2 잿빛 들짐승 · 82 \/ 82/);
  await expect.poll(() => page.evaluate(() => new Set(window.questBarPositions).size)).toBeGreaterThan(1);
  await page.keyboard.press('f');
  await expect(page.locator('#target-info')).toHaveText(/Lv\. 2 잿빛 들짐승 · (68|61|54) \/ 82/);
});

test('94 들판에서 우물 목표는 성문 귀환 안내와 함께 표시하고 일지는 끝난 순찰을 숨긴다', async ({ page }) => {
  const game = createGame('knight');
  Object.assign(game.player, { x: 1000, y: 559 });
  Object.assign(game.quests, { hunt: 'done', well: 'inspect', training: 'report', provisionIndex: 8 });
  game.pinnedQuest = 'well';
  await load(page, game);
  await expect(page.locator('#quest-list [data-quest="hunt"]')).toHaveCount(0);
  await page.keyboard.press('m');
  await expect(page.locator('#map-goal-text')).toHaveText('북쪽 포석길에 올라서기');
  await expect(page.getByRole('list', { name: '퀘스트 목표 범례' })).toContainText('전리품 획득');
  await expect(page.getByRole('list', { name: '퀘스트 목표 범례' })).toContainText('찾기·조사');
  await page.getByRole('button', { name: '큰 지도 닫기' }).click();
  await page.keyboard.press('j');
  const journal = page.getByRole('dialog', { name: '퀘스트 일지' });
  await expect(journal.getByRole('button', { name: /들판 순찰/ })).toHaveCount(0);
  await expect(journal.getByRole('button', { name: /헛도는 손잡이/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(journal.getByRole('button', { name: /직업 기술/ })).toBeVisible();
});
