import { expect, test } from '@playwright/test';
import { createGame, snapshot } from '../../src/state.js';
import { PLACES } from '../../src/world.js';

async function load(page, setup) {
  const game = createGame('knight');
  setup(game);
  await page.addInitScript(save => {
    if (!localStorage.getItem('prototyper-rpg-save-v1')) {
      localStorage.setItem('prototyper-rpg-save-v1', JSON.stringify(save));
    }
  }, snapshot(game));
  await page.goto('/');
  await expect(page.locator('#character-name')).toHaveText('기사 · 탱커');
}

async function open(page, key, title) {
  await page.keyboard.press(key);
  const dialog = page.getByRole('dialog', { name: title });
  await expect(dialog).toBeVisible();
  return dialog;
}

test('미니맵 아래에서 캐릭터 정보와 장비 창을 각각 바로 열 수 있다', async ({ page }) => {
  await load(page, () => {});
  const menu = page.getByRole('navigation', { name: '게임 메뉴' });
  await menu.getByRole('button', { name: '캐릭터 정보' }).click();
  const sheet = page.getByRole('dialog', { name: '캐릭터와 장비' });
  await expect(sheet.locator('#sheet-health')).toHaveText('체력 120 / 120');
  await expect(sheet.locator('#sheet-mana')).toHaveText('마나 58 / 58');
  await expect(sheet.locator('#sheet-stats')).toContainText('기본 공격력');
  await expect(sheet.locator('#gear-pane')).toBeHidden();
  await sheet.getByRole('button', { name: '장비 창 닫기' }).click();
  await menu.getByRole('button', { name: '장비', exact: true }).click();
  await expect(sheet.locator('#weapon-name')).toHaveText('수습 기사의 검');
  await expect(sheet.locator('#weapon-condition')).toHaveText('내구도 100/100');
  await expect(sheet.locator('#stats-pane')).toBeHidden();
  await sheet.getByRole('button', { name: '캐릭터 정보' }).click();
  await expect(sheet.locator('#sheet-stats')).toBeVisible();
});

test.describe('320px 캐릭터 메뉴', () => {
  test.use({ viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true });

  test('두 진입점이 화면에 있고 탭으로 바로 열린다', async ({ page }) => {
    await load(page, () => {});
    const menu = page.getByRole('navigation', { name: '게임 메뉴' });
    const stats = menu.getByRole('button', { name: '캐릭터 정보' });
    const gear = menu.getByRole('button', { name: '장비', exact: true });
    for (const button of [stats, gear]) {
      const box = await button.boundingBox();
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.x + box.width).toBeLessThanOrEqual(320);
    }
    await stats.tap();
    const sheet = page.getByRole('dialog', { name: '캐릭터와 장비' });
    await expect(sheet.locator('#sheet-stats')).toBeVisible();
    await sheet.getByRole('button', { name: '장비 창 닫기' }).tap();
    await gear.tap();
    await expect(sheet.locator('#weapon-name')).toBeVisible();
    await expect(sheet.locator('#stats-pane')).toBeHidden();
  });
});

test('퀘스트 일지가 추적 목표를 우선하고 완료 목록은 화면을 가리지 않는다', async ({ page }) => {
  await load(page, game => {
    game.player.level = 10;
    game.quests = { ...game.quests, hunt: 'done', training: 'learned', well: 'restored', forge: 'done', provisionIndex: 8,
      restore: 'restored', forest: 'done', horn:'done', mantleClaimed: true };
  });
  await expect(page.locator('#quest-tracker')).toBeHidden();
  const journal = await open(page, 'j', '퀘스트 일지');
  await expect(journal.getByText('진행하거나 받을 퀘스트가 없습니다.')).toBeVisible();
  await expect(journal.getByRole('button', { name: /들판 순찰/ })).toHaveCount(0);
});

test('저장된 대장간 추적을 일지의 첫 화면에 보여준다', async ({ page }) => {
  await load(page, game => { game.pinnedQuest = 'forge'; game.quests.forge = 'upgrade'; });
  const journal = await open(page, 'j', '퀘스트 일지');
  await expect(journal.getByRole('button', { name: /순찰대의 장비 손질/ })).toHaveAttribute('aria-pressed', 'true');
});

test('선택 수리와 강화 취소는 대장간과 잔고를 보존한다', async ({ page }) => {
  await load(page, game => {
    Object.assign(game.player, { x: PLACES.smith.x, y: PLACES.smith.y, coins: 13,
      gear: { hands: 'stored' }, durability: { weapon: 0, hands: 0 } });
  });
  const forge = await open(page, 'e', '한의 대장간');
  await expect(forge.getByRole('button', { name: '모두 수리 · 동전 20개' })).toBeDisabled();
  await forge.getByRole('button', { name: '선택 장비 수리 · 동전 10개' }).click();
  await expect(forge.getByText('동전 3', { exact: true })).toBeVisible();
  await expect(forge.getByRole('button', { name: /길잡이 장갑.*내구도 0/ })).toBeVisible();
});

test('강화된 착용 장비를 판매하기 전에 확인하고 취소할 수 있다', async ({ page }) => {
  await load(page, game => {
    Object.assign(game.player, { x: PLACES.merchant.x, y: PLACES.merchant.y,
      gear: { hands: 'equipped' }, upgrades: { hands: 2 }, durability: { hands: 81 } });
  });
  const shop = await open(page, 'e', '상인 류의 상점');
  await shop.getByRole('button', { name: '길잡이 장갑 판매' }).click();
  const confirm = shop.getByRole('group', { name: '장비 판매 확인' });
  await expect(confirm).toContainText('길잡이 장갑 +2');
  await page.keyboard.press('Escape');
  await expect(shop).toBeVisible();
  await expect(confirm).toBeHidden();
  await expect(shop.getByRole('button', { name: '길잡이 장갑 판매' })).toBeFocused();
  await shop.getByRole('button', { name: '상점 닫기' }).click();
  const sheet = await open(page, 'c', '캐릭터와 장비');
  await expect(sheet.locator('#equipment-effect')).toHaveText('손 · 공격 속도 +26%');
});

test('320px 세로 가방에서 물약 상태가 보이고 슬롯을 누르기 쉽다', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await load(page, game => { game.player.materials = ['ether']; game.player.scraps = 1; });
  const bag = await open(page, 'b', '가방');
  const slot = bag.getByRole('button', { name: /1번 칸 · 마나 물약/ });
  expect((await slot.boundingBox()).width).toBeGreaterThanOrEqual(40);
  await slot.click();
  await expect(bag.getByText('마나가 가득 찼습니다.')).toBeVisible();
  await expect(bag.getByRole('button', { name: '사용' })).toBeDisabled();
});

test('설정에서 음량과 음소거를 저장하고 적용한다', async ({ page }) => {
  await load(page, () => {});
  const settings = await open(page, 'v', '효과음 설정');
  await settings.locator('#sound-volume').fill('30');
  await expect(settings.locator('#sound-volume-value')).toHaveText('30%');
  await settings.getByRole('checkbox', { name: '음소거' }).check();
  await expect(settings.getByRole('button', { name: '공격음 들어보기' })).toBeDisabled();
  await page.reload();
  await expect(page.locator('#character-name')).toHaveText('기사 · 탱커');
  await open(page, 'v', '효과음 설정');
  await expect(settings.locator('#sound-volume')).toHaveValue('30');
  await expect(settings.getByRole('checkbox', { name: '음소거' })).toBeChecked();
});

test('확대 지도는 현재 월드와 서비스 범례를 표시한다', async ({ page }) => {
  await load(page, () => {});
  const map = await open(page, 'm', '우물가와 회색 들판');
  await expect(map.getByRole('list', { name: '지도 범례' })).toContainText('대장간');
  expect((await map.locator('#large-map').boundingBox()).width).toBeGreaterThan(450);
});

test('모션 감소 부활도 마을 도착과 입력 복원을 보장한다', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await load(page, game => { game.fallen = true; Object.assign(game.player, { x: 835, y: 444, health: 0 }); });
  const death = page.getByRole('dialog', { name: '쓰러졌습니다' });
  await death.getByRole('button', { name: /우물가 마을에서 부활/ }).click();
  await expect(page.locator('#revive-overlay')).toBeHidden();
  await expect(page.locator('#world')).toHaveAttribute('data-last-sound', 'revive-short');
  await expect(page.locator('#region')).toHaveText('우물가 마을');
  await expect(page.locator('#world')).toBeFocused();
});

test('초광폭 창에서 양옆 여백이 생겨도 카메라와 클릭 위치가 유지된다', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await load(page, () => {});
  const world = page.locator('#world');
  await expect(world).toHaveAttribute('data-camera', /^-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?,\d+(?:\.\d+)?$/);
  const standardCamera = await world.getAttribute('data-camera');
  // Projection is snapped in screen pixels, not world units.
  const [cx,cy,scale]=standardCamera.split(',').map(Number);
  expect(cx*scale).toBeCloseTo(Math.round(cx*scale),6);
  expect(cy*scale).toBeCloseTo(Math.round(cy*scale),6);
  const viewport = () => world.evaluate(canvas => {
    const rect = canvas.getBoundingClientRect();
    return { left: rect.x, width: rect.width, height: rect.height, canvasWidth: canvas.width };
  });
  await expect.poll(viewport).toEqual({ left: 0, width: 1280, height: 720, canvasWidth: 1280 });

  for (const width of [2560, 3440]) {
    await page.setViewportSize({ width, height: 720 });
    await expect.poll(viewport).toEqual({ left: (width - 1280) / 2, width: 1280, height: 720, canvasWidth: 1280 });
    await expect(world).toHaveAttribute('data-camera', standardCamera);
  }

  const margin = await page.evaluate(() => document.elementFromPoint(40, 360)?.className);
  expect(margin).toBe('app');
  await page.mouse.click(40, 360);
  const dialogue = page.getByRole('dialog', { name: '우물지기 모아' });
  await expect(dialogue).toBeHidden();
  const position = await world.evaluate(canvas => {
    const [x, y, zoom] = canvas.dataset.camera.split(',').map(Number);
    const rect = canvas.getBoundingClientRect();
    return { x: rect.left + (402 - x) * zoom, y: rect.top + (524 - y) * zoom };
  });
  await page.mouse.click(position.x, position.y);
  await expect(dialogue).toBeVisible();
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect.poll(viewport).toEqual({ left: 0, width: 1280, height: 720, canvasWidth: 1280 });
  await expect(world).toHaveAttribute('data-camera', standardCamera);
});

test.describe('가로·세로 터치 화면 전환', () => {
  test.use({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });

  test('가로 여백 안에서 이동 스틱과 미니맵을 쓰고 세로에서는 폭을 채운다', async ({ page }) => {
    await load(page, () => {});
    const world = page.locator('#world');
    const game = await world.boundingBox();
    expect(game.width).toBeCloseTo(390 * 16 / 9, 1);
    expect(game.x).toBeCloseTo((844 - game.width) / 2, 1);
    const stick = await page.locator('#touch-stick').boundingBox();
    expect(stick.x).toBeGreaterThan(game.x);
    expect(stick.y + stick.height).toBeLessThanOrEqual(390);

    const controller = await page.context().newCDPSession(page);
    const head = { x: stick.x + stick.width / 2, y: stick.y + stick.height / 2, id: 1 };
    await controller.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [head] });
    try {
      await controller.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ ...head, x: head.x + 25 }],
      });
      await expect.poll(async () => Number(await world.getAttribute('data-position-x'))).toBeGreaterThan(466);
    } finally {
      await controller.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }

    await page.getByRole('button', { name: '큰 지도 열기' }).tap();
    const map = page.getByRole('dialog', { name: '우물가와 회색 들판' });
    await expect(map).toBeVisible();
    await map.getByRole('button', { name: '큰 지도 닫기' }).tap();

    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(async () => {
      const rect = await world.boundingBox();
      return [rect.x, rect.width, rect.height];
    }).toEqual([0, 390, 844]);
    await expect(page.locator('#touch-stick')).toBeVisible();
  });
});

