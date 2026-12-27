import { expect, test } from '@playwright/test';
import { createGame, snapshot } from '../../src/state.js';
import { PLACES } from '../../src/world.js';

async function start(page, adjust) {
  const game = createGame('knight');
  adjust(game);
  await page.addInitScript(save => {
    if (!localStorage.getItem('prototyper-rpg-save-v1')) {
      localStorage.setItem('prototyper-rpg-save-v1', JSON.stringify(save));
    }
  }, snapshot(game));
  await page.goto('/');
  await expect(page.locator('#world')).toBeFocused();
}

async function walk(page, axis, goal) {
  const world = page.locator('#world');
  const current = Number(await world.getAttribute('data-position-' + axis));
  const key = axis === 'x' ? (goal > current ? 'd' : 'a') : (goal > current ? 's' : 'w');
  await page.keyboard.down(key);
  try {
    // Release on the first rendered frame in range. Backoff polling can
    // hold a key past the workshop and put the hero behind the well.
    await page.waitForFunction(({axis,goal,current}) => {
      const next = Number(document.querySelector('#world').getAttribute('data-position-' + axis));
      return goal > current ? next >= goal - 9 : next <= goal + 9;
    }, {axis,goal,current}, {timeout:5000});
  } finally {
    await page.keyboard.up(key);
  }
}
test('순찰 보고 뒤 첫 보급 의뢰로 장갑을 받고 다음 신발 의뢰가 열린다', async ({ page }) => {
  await start(page, game => Object.assign(game.quests, { hunt: 'hunt', huntKills: 16, huntLoot: 16 }));
  await page.keyboard.press('e');
  await page.getByRole('button', { name: '순찰 보고하고 보상 받기' }).click();
  const receipt = page.getByRole('dialog', { name: '들판 순찰 완료' });
  await receipt.getByRole('button', { name: '기초 장비 보급 시작하기' }).click();
  await page.getByRole('button', { name: '수레의 빈 장부 수락' }).click();
  await walk(page, 'y', 410);
  await walk(page, 'x', 410);
  await page.keyboard.press('e');
  await page.getByRole('button', { name: '수레 장부 챙기기' }).click();
  await walk(page, 'y', 535);
  await page.keyboard.press('e');
  await page.getByRole('button', { name: '수레의 빈 장부 완료' }).click();
  const reward = page.getByRole('dialog', { name: '보급 보상' });
  await expect(reward.getByText(/천 덧댄 순찰 장갑/)).toBeVisible();
  await expect(reward.getByText(/다음 의뢰 · .*동쪽 문 발자국/)).toBeVisible();
  await reward.getByRole('button', { name: '계속하기' }).click();
  await page.keyboard.press('b');
  await expect(page.getByRole('button', { name: /천 덧댄 순찰 장갑.*보관 중/ })).toBeVisible();
  await page.reload();
  await expect(page.locator('#world')).toBeFocused();
  await page.keyboard.press('b');
  await expect(page.getByRole('button', { name: /천 덧댄 순찰 장갑.*보관 중/ })).toBeVisible();
});
test('잡템 도트 실루엣이 서로 구별되고 우물 복원이 색상판으로 바꾼다', async ({ page }) => {
  await start(page, game => {
    Object.assign(game.player, { x: PLACES.well.x, y: 570, scraps: 6, materials: ['scrap', 'wolf', 'boar', 'elite', 'tonic', 'ether'] });
    game.quests.well = 'repair';
  });
  const pixels = () => page.locator('#bag-grid .filled canvas').evaluateAll(nodes => nodes.map(canvas => {
    const rgba = canvas.getContext('2d').getImageData(0, 0, 48, 48).data;
    const silhouette = [];
    let colored = 0;
    for (let index = 0; index < rgba.length; index += 4) {
      silhouette.push(rgba[index + 3] ? 1 : 0);
      if (rgba[index + 3] && Math.max(...rgba.subarray(index, index + 3)) - Math.min(...rgba.subarray(index, index + 3)) > 6) colored++;
    }
    return { silhouette: silhouette.join(''), colored, size: silhouette.filter(Boolean).length };
  }));
  await page.keyboard.press('b');
  const before = await pixels();
  expect(before).toHaveLength(7);
  expect(new Set(before.map(item => item.silhouette)).size).toBe(7);
  expect(before.every(item => item.colored === 0 && item.size > 200)).toBe(true);
  await page.keyboard.press('Escape');
  await page.keyboard.press('e');
  await page.getByRole('button', { name: '고정쇠를 끼워 우물 수리하기' }).click();
  await page.keyboard.press('b');
  await expect.poll(async () => (await pixels()).every(item => item.colored > 15)).toBe(true);
  const after = await pixels();
  expect(after.map(item => item.silhouette)).toEqual(before.map(item => item.silhouette));
});
