import { expect, test } from '@playwright/test';
import { createGame, SAVE_KEY, snapshot } from '../../src/state.js';

async function loadKnight(page, configure = () => {}) {
  const game = createGame('knight');
  configure(game.player);
  await page.addInitScript(({ key, save }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(save));
  }, { key: SAVE_KEY, save: snapshot(game) });
  await page.goto('/');
  await expect(page.locator('#world')).toBeFocused();
}

test('93 새 캐릭터는 기본 무기만 보이고 마지막 방어구를 파괴하면 표시가 사라진다', async ({ browser }) => {
  const newHero = await browser.newPage();
  await loadKnight(newHero);
  await newHero.locator('#gear-menu-toggle').click();
  await expect(newHero.locator('#weapon-name')).toHaveText('수습 기사의 검');
  await expect(newHero.locator('#empty-gear')).toBeVisible();
  await expect(newHero.locator('#equipment-slots button')).toHaveCount(0);
  await newHero.close();

  const page = await browser.newPage();
  await loadKnight(page, player => {
    player.gear.hands = 'equipped';
    player.upgrades.hands = 2;
    player.reserveGear['guard-gloves'] = { condition: 84, rank: 1 };
  });
  await page.locator('#gear-menu-toggle').click();
  const slots = page.locator('#equipment-slots');
  await expect(slots.getByRole('button')).toHaveCount(2);
  await slots.getByRole('button', { name: /천 덧댄 순찰 장갑 \+1.*보관 중.*84/ }).click();
  await expect(page.locator('#equipment-effect')).toContainText('공격 속도 +8%');
  await page.locator('#equipment-state').click();
  await expect(slots.getByRole('button', { name: /천 덧댄 순찰 장갑 \+1.*장착 중.*84/ })).toBeVisible();
  await expect(slots.getByRole('button', { name: /길잡이 장갑 \+2.*보관 중/ })).toBeVisible();
  for (const name of [/길잡이 장갑/, /천 덧댄 순찰 장갑/]) {
    await slots.getByRole('button', { name }).click();
    await page.locator('#equipment-destroy').click();
    await page.locator('#equipment-confirm-action').click();
  }
  await expect(page.locator('#empty-gear')).toBeVisible();
  await expect(page.locator('#owned-gear-detail')).toBeHidden();
  await expect(slots.getByRole('button')).toHaveCount(0);
  await page.close();
});

test.describe('93 세로 화면 가방', () => {
  test.use({ viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true });

  test('장비와 재료가 같은 격자에 있고 사용하거나 파괴하면 스택에서 하나씩 줄어든다', async ({ page }) => {
    await loadKnight(page, player => {
      Object.assign(player, { health: 30, scraps: 6, materials: ['wolf', 'tonic', 'wolf', 'boar', 'tonic', 'wolf'] });
      player.gear.body = 'equipped';
    });
    await page.locator('#bag-toggle').tap();
    const grid = page.getByRole('region', { name: '가방 아이템' });
    await expect(grid.locator('.bag-cell.filled')).toHaveCount(5);
    await expect(grid.getByRole('button', { name: /순찰 조끼.*장착 중/ }).locator('.bag-worn')).toHaveText('장착');
    const pelt = grid.getByRole('button', { name: /잿빛 털가죽/ });
    const tonic = grid.getByRole('button', { name: /회복 물약/ });
    await expect(pelt.locator('.bag-count')).toHaveText('×3');
    await expect(tonic.locator('.bag-count')).toHaveText('×2');
    await pelt.tap();
    await page.locator('#destroy-item').tap();
    await expect(page.locator('#destroy-note')).toContainText('1개를 파괴할까요?');
    await page.locator('#destroy-cancel').tap();
    await expect(pelt.locator('.bag-count')).toHaveText('×3');
    await page.locator('#destroy-item').tap();
    await page.locator('#destroy-accept').tap();
    await expect(pelt.locator('.bag-count')).toHaveText('×2');
    await expect(page.locator('#item-title')).toHaveText('잿빛 털가죽');
    await tonic.tap();
    await page.locator('#use-item').tap();
    await expect(tonic.locator('.bag-count')).toHaveCount(0);
    await expect(page.locator('#loot-info')).toHaveText('가방 5 / 18칸');
    await page.reload();
    await expect(page.locator('#world')).toBeFocused();
    await page.locator('#bag-toggle').tap();
    await expect(pelt.locator('.bag-count')).toHaveText('×2');
    await expect(tonic).toBeVisible();
    await expect(grid.getByRole('button', { name: /멧돼지 송곳니/ })).toBeVisible();
  });
});

function markerPixels(map, color) {
  return map.evaluate((canvas, [red, green, blue]) => {
    const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
    let pixels = 0;
    for (let index = 0; index < data.length; index += 4) {
      if (data[index] === red && data[index + 1] === green && data[index + 2] === blue) pixels++;
    }
    return pixels;
  }, color);
}

test('93 미니맵과 확대 지도가 실제 추적 퀘스트의 범주와 다음 행동을 보여 준다', async ({ page }) => {
  const tutorial = [142, 229, 255];
  const main = [255, 223, 85];
  await loadKnight(page);
  const mini = page.locator('#mini-map');
  const large = page.locator('#large-map');
  await expect.poll(() => markerPixels(mini, tutorial)).toBeGreaterThan(5);
  await page.keyboard.press('m');
  await expect(page.locator('#map-goal-type')).toHaveText('튜토리얼');
  await expect.poll(() => markerPixels(large, tutorial)).toBeGreaterThan(5);
  await page.getByRole('button', { name: '큰 지도 닫기' }).click();

  await page.keyboard.press('e');
  await page.getByRole('button', { name: '우물 수리 의뢰 받기' }).click();
  await expect.poll(() => markerPixels(mini, main)).toBeGreaterThan(5);
  await page.keyboard.press('m');
  await expect(page.locator('#map-goal-type')).toHaveText('메인 퀘스트');
  await expect(page.locator('#map-goal-text')).toHaveText('광장 우물의 손잡이 조사');
  await expect.poll(() => markerPixels(large, main)).toBeGreaterThan(5);
});
