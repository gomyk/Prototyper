import { expect, test } from '@playwright/test';
import { createGame, snapshot } from '../../src/state.js';
import { PLACES } from '../../src/world.js';
import { QUEST_READ_MS } from '../../src/quest-input.js';

const SAVE_KEY = 'prototyper-rpg-save-v1';

async function setup(page, adjust, classId = 'knight', query = '') {
  const game = createGame(classId);
  adjust(game);
  await page.addInitScript(({ key, data }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(data));
  }, { key: SAVE_KEY, data: snapshot(game) });
  await page.goto('/' + query);
  await expect(page.locator('#world')).toHaveAttribute('data-engine', /^Phaser/);
  await expect(page.locator('#world')).toBeFocused();
}

function burst(page, presses) {
  return page.evaluate(count => {
    for (let index = 0; index < count; index++) {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE', cancelable: true }));
    }
    return document.querySelector('#place-actions').dataset.reading;
  }, presses);
}

function saved(page) {
  return page.evaluate(key => JSON.parse(localStorage.getItem(key)), SAVE_KEY);
}

test('71~76 최대 사거리 사격과 실제 추격을 저장 후 이어간다', async ({ page }) => {
  await setup(page, game => {
    Object.assign(game.player, { x: 1275, y: 621 });
    for (const monster of game.monsters) {
      if (monster.id === 'boar-path') Object.assign(monster, { level: 1, hp: 69, health: 69 });
      else if (monster.kind !== 'training') {
        Object.assign(monster, { health: 0, respawn: 24 });
      }
    }
  }, 'hunter');
  await expect(page.locator('#target-state')).toHaveText(/조준 중|나를 주시|공격 준비/);
  await page.keyboard.press('f');
  await page.keyboard.press('Escape');
  await expect(page.locator('#target-info')).toHaveText(/Lv\. 1 검은 멧돼지 · (56|49|43) \/ 69/);
  await expect.poll(async () => (await saved(page)).monsters.find(monster => monster.id === 'boar-path').engaged).toBe(true);
  await page.reload();
  await expect(page.locator('#target-info')).toHaveText(/Lv\. 1 검은 멧돼지 · (56|49|43) \/ 69/);
  await expect(page.locator('#target-state')).toContainText('나를 주시');
});

test('82 빠르게 E를 눌러도 첫 의뢰는 420ms 뒤의 입력으로 수락한다', async ({ page }) => {
  await setup(page, () => {});
  expect(await burst(page, 2)).toBe('true');
  const accept = page.getByRole('button', { name: '들판 순찰 의뢰 받기' });
  await expect(page.getByRole('dialog', { name: '우물지기 모아' })).toBeVisible();
  await expect(page.getByText('사냥 0 / 16 · 시체 조사 0 / 16', { exact: true })).toBeHidden();
  await expect(accept).toBeEnabled();
  await page.keyboard.press('e');
  await expect(page.getByText('동쪽 성문 밖으로 이동', { exact: true })).toBeVisible();
});

test('83 연타가 보상 창을 건너뛰거나 닫은 대화를 즉시 다시 열지 않는다', async ({ page }) => {
  await setup(page, game => Object.assign(game.quests, { hunt: 'hunt', huntKills: 16, huntLoot: 16 }));
  await page.keyboard.press('e');
  await expect(page.getByRole('button', { name: '순찰 보고하고 보상 받기' })).toBeEnabled();
  expect(await burst(page, 2)).toBe('true');
  const report = page.getByRole('dialog', { name: '들판 순찰 완료' });
  await expect(report).toBeVisible();
  const proceed = report.getByRole('button', { name: '계속하기' });
  await expect(proceed).toBeEnabled();
  await burst(page, 2);
  await expect(report).toBeHidden();
  await expect(page.getByRole('dialog', { name: '우물지기 모아' })).toBeHidden();
  await expect.poll(async () => (await saved(page)).player.coins).toBe(12);
  await page.waitForTimeout(QUEST_READ_MS);
  await page.keyboard.press('e');
  await expect(page.getByRole('dialog', { name: '우물지기 모아' })).toBeVisible();
});

test('86 허용된 퀘스트 진행만 무료 전환음으로 피드백한다', async ({ page }) => {
  await setup(page, () => {});
  await page.keyboard.press('e');
  await page.keyboard.press('e');
  await expect(page.locator('#world')).not.toHaveAttribute('data-last-sound', 'quest-accept');
  await page.getByRole('button', { name: '들판 순찰 의뢰 받기' }).click();
  await expect(page.locator('#world')).toHaveAttribute('data-last-sound', 'quest-accept');
});

test('87 대장간 실습의 각 단계를 개별 확인해야 수리권을 지급한다', async ({ page }) => {
  await setup(page, game => Object.assign(game.player, PLACES.smith));
  await burst(page, 3);
  const action = page.locator('#forge-lesson-action');
  await expect(action).toHaveText('대장간 실습 받기');
  for (const name of ['연습용 장비 수리', '연습용 장비 +1 강화', '정비 실습 마치기']) {
    await expect(action).toBeEnabled();
    await burst(page, 2);
    await expect(action).toHaveText(name);
  }
  await action.click();
  await expect.poll(async () => (await saved(page)).player.repairVoucher).toBe(true);
});

test('90 가방이 계속 가득 차면 집중이 정지하고 정리 후 한 번에 재개한다', async ({ page }) => {
  await setup(page, game => {
    Object.assign(game.player, { x: 822, y: 465, scraps: 17 * 99 - 1, materials: Array(17 * 99 - 1).fill('wolf') });
    game.drops.push({ id: 'wolf-pickup', kind: 'wolf', x: 822, y: 465, coins: 2, lifetime: 60 });
  });
  await page.keyboard.press('r');
  await expect(page.locator('#auto-status')).toHaveText('집중 정지 · 가방 가득');
  const resume = page.getByRole('button', { name: /집중 재개/ });
  await resume.click();
  await expect(page.locator('#auto-status')).toHaveText('집중 정지 · 가방 가득');
  await page.keyboard.press('b');
  const bag = page.getByRole('dialog', { name: '가방' });
  await bag.getByRole('button', { name: /^1번 칸/ }).click();
  await bag.getByRole('button', { name: '파괴', exact: true }).click();
  await bag.getByRole('button', { name: '파괴 확정' }).click();
  await bag.getByRole('button', { name: '가방 닫기' }).click();
  await resume.click();
  await expect(page.locator('#auto-status')).toHaveText('집중 사냥 중');
  await page.keyboard.press('Escape');
  await expect(page.locator('#auto-status')).toBeHidden();
});

test.describe('320px 세로 가방', () => {
  test.use({ viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true });

  test('77~78 가득 찬 가방에도 실제 보유 장비가 표시되고 직접 해제한다', async ({ page }) => {
    await setup(page, game => {
      Object.assign(game.player, { materials: Array(15 * 99).fill('wolf'), scraps: 15 * 99,
        gear: { body: 'equipped', hands: 'stored' }, upgrades: { body: 2 }, durability: { body: 70 } });
    });
    await page.locator('#bag-toggle').tap();
    const gear = page.getByRole('region', { name: '가방 아이템' });
    await expect(gear.getByRole('button', { name: /수습 기사의 검.*장착 중/ })).toBeVisible();
    const vest = gear.getByRole('button', { name: /순찰 조끼 \+2.*장착 중/ });
    await vest.tap();
    const unequip = page.getByRole('button', { name: '장착 해제' });
    await expect(unequip).toBeInViewport({ ratio: 1 });
    await unequip.tap();
    await expect(gear.getByRole('button', { name: /순찰 조끼 \+2.*보관 중/ })).toBeVisible();
    await expect(page.locator('#loot-info')).toHaveText('가방 18 / 18칸');
    await expect.poll(async () => (await saved(page)).player.durability.body).toBe(70);
  });

  test('79 기본 무기를 보관하고 새로고침한 뒤 다시 장착한다', async ({ page }) => {
    await setup(page, game => Object.assign(game.player, { durability: { weapon: 83 }, upgrades: { weapon: 2 } }));
    await page.locator('#bag-toggle').tap();
    await page.getByRole('button', { name: /수습 기사의 검 \+2.*장착 중/ }).tap();
    await expect(page.locator('#bag-gear-compare')).toContainText('기본 사거리 64 → 52');
    await page.getByRole('button', { name: '장착 해제' }).tap();
    await page.reload();
    await expect(page.locator('#attack-label')).toHaveText('맨손 공격');
    await page.locator('#bag-toggle').tap();
    await page.getByRole('button', { name: /수습 기사의 검 \+2.*보관 중/ }).tap();
    await expect(page.locator('#bag-gear-meta')).toHaveText('보관 중 · 내구도 83/100 · 광장 북쪽 대장장이 한에게 수리');
    await page.getByRole('button', { name: '장착', exact: true }).tap();
    await expect(page.locator('#attack-label')).toHaveText('방패 베기');
  });

  test('80~81 강화 조끼의 수치와 파괴 확인을 읽을 수 있고 취소할 수 있다', async ({ page }) => {
    await setup(page, game => Object.assign(game.player, { gear: { body: 'equipped' }, upgrades: { body: 2 }, durability: { body: 70 } }));
    await page.locator('#bag-toggle').tap();
    await page.getByRole('button', { name: /순찰 조끼 \+2.*장착 중/ }).tap();
    await expect(page.locator('#bag-gear-meta')).toHaveText('장착 중 · 내구도 70/100 · 광장 북쪽 대장장이 한에게 수리');
    await expect(page.locator('#bag-gear-compare')).toHaveText(/최대 체력 142 → 120/);
    await page.getByRole('button', { name: '파괴', exact: true }).tap();
    const confirm = page.getByRole('group', { name: '아이템 파괴 확인' });
    await expect(confirm).toContainText('순찰 조끼 +2');
    await expect(confirm).toContainText('물리 피해 감소 30.8% → 22.8%');
    await confirm.getByRole('button', { name: '취소' }).tap();
    await expect.poll(async () => (await saved(page)).player.gear.body).toBe('equipped');
    await expect(page.getByRole('button', { name: '파괴', exact: true })).toBeFocused();
  });

  test('84~85 터치 대화의 취소가 크게 보이고 대기 중에도 닫을 수 있다', async ({ page }) => {
    await setup(page, () => {});
    await page.locator('#interaction-hint').tap();
    const dialog = page.getByRole('dialog', { name: '우물지기 모아' });
    await expect(dialog.locator('#place-key-help')).toBeHidden();
    const close = dialog.getByRole('button', { name: '닫기', exact: true });
    const cancel = dialog.getByRole('button', { name: '취소', exact: true });
    for (const button of [close, cancel]) {
      const box = await button.boundingBox();
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
    await expect(dialog.locator('#place-scroll')).toBeVisible();
    await cancel.tap();
    await expect(dialog).toBeHidden();
  });

  test('88~89 가방에서 전리품 판매가를 읽고 장비 창을 왕복한다', async ({ page }) => {
    await setup(page, game => Object.assign(game.player, { materials: ['wolf'], scraps: 1 }));
    await page.locator('#bag-toggle').tap();
    const bag = page.getByRole('dialog', { name: '가방' });
    await bag.getByRole('button', { name: /^1번 칸/ }).tap();
    await expect(bag.getByText('상인 류에게 판매 · 동전 2개')).toBeVisible();
    await bag.getByRole('button', { name: '장비 보기' }).tap();
    const back = page.getByRole('button', { name: '가방으로 돌아가기' });
    await back.tap();
    await expect(bag.getByText('상인 류에게 판매 · 동전 2개')).toBeVisible();
    await expect(bag.getByRole('button', { name: '장비 보기' })).toBeFocused();
    await bag.getByRole('button', { name: '가방 닫기' }).tap();
    await page.locator('#gear-menu-toggle').tap();
    await expect(back).toBeHidden();
  });
});
