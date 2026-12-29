import {readArrival} from './read-arrival.js';
import { ENEMY_MIX } from '../../src/enemy-audio.js';
import { test, expect } from '@playwright/test';
import { QUEST_READ_MS } from '../../src/quest-input.js';
import { createGame, snapshot } from '../../src/state.js';

async function start(page, profession = '기사', acceptPatrol = true) {
  await page.goto('/');
  await page.getByRole('button', { name: profession, exact: true }).click();
  await expect(page.locator('#character-name')).toContainText(profession);
  await expect(page.locator('#world')).toHaveAttribute('data-engine', 'Phaser 4.3.0');
  await expect(page.locator('#world')).toHaveAttribute('data-sfx', String(23 + Object.keys(ENEMY_MIX).length));
  if (acceptPatrol) await readArrival(page);
}

async function walkAxis(page, axis, target) {
  const position = 'position' + axis.toUpperCase();
  const canvas = page.locator('#world');
  const current = Number(await canvas.getAttribute('data-position-' + axis));
  if (Math.abs(current - target) <= 14) return;
  const forward = current < target;
  const key = axis === 'x' ? (forward ? 'd' : 'a') : (forward ? 's' : 'w');
  await page.keyboard.down(key);
  try {
    await page.waitForFunction(({ position, target, forward }) => {
      const current = Number(document.querySelector('#world').dataset[position]);
      return forward ? current >= target - 8 : current <= target + 8;
    }, { position, target, forward }, { timeout: 6500 });
  } finally {
    await page.keyboard.up(key);
  }
}

async function greenPixels(page) {
  return page.locator('#world').evaluate(canvas => {
    const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
    let colored = 0;
    for (let index = 0; index < pixels.length; index += 4) {
      if (pixels[index + 1] - pixels[index] > 11 && pixels[index + 1] - pixels[index + 2] > 15) colored++;
    }
    return colored;
  });
}

async function corpseLocation(page) {
  return page.evaluate(() => JSON.parse(localStorage.getItem('prototyper-rpg-save-v1')).drops[0]);
}

async function corpsePoint(page, drop) {
  return page.locator('#world').evaluate((canvas, target) => {
    const rect = canvas.getBoundingClientRect();
    const [x, y, zoom] = canvas.dataset.camera.split(',').map(Number);
    return { x: rect.left + (target.x - x) * zoom, y: rect.top + (target.y - 6 - y) * zoom };
  }, drop);
}

async function interact(page, place, action) {
  await page.keyboard.press('e');
  const dialog = page.getByRole('dialog', { name: place });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: action, exact: true }).click();
}

test('새 순찰은 모아의 부탁을 읽고 수락할 때만 시작한다', async ({ page }) => {
  await start(page, '기사', false);
  const dialog=page.locator('#arrival');
  await expect(dialog).toBeVisible();
  await expect(page.locator('#arrival-line')).toContainText('동쪽 문');
  const initialX=await page.locator('#world').getAttribute('data-position-x');
  await page.keyboard.down('d');
  await page.keyboard.press('Escape');
  await page.keyboard.press('b');
  await page.keyboard.press('f');
  await page.waitForTimeout(850);
  await page.keyboard.up('d');
  await expect(dialog).toBeVisible();
  expect(await page.locator('#world').getAttribute('data-position-x')).toBe(initialX);
  await expect(page.locator('#bag-dialog')).toBeHidden();
  await expect(page.locator('#game-hud')).toBeHidden();
  await page.keyboard.press('e');
  await expect(page.locator('#arrival-page')).toHaveText('2 / 10');
  await page.reload();
  await expect(page.locator('#arrival')).toBeVisible({timeout:40000});
  await readArrival(page,1);
  await page.keyboard.press("j");
  await expect(page.locator("#journal-page")).toContainText("장작");
  await page.keyboard.press("Escape");
  await expect(page.getByText('동쪽 성문 밖으로 이동', { exact: true })).toBeVisible();
});

test('마을 의뢰, 도보 이동, 수동·자동 사냥, 귀환 후 우물 복원과 저장', async ({ page }) => {
  test.setTimeout(540_000);
  const failures = [];
  page.on('pageerror', error => failures.push(error.message));
  await start(page);
  expect(await greenPixels(page)).toBe(0);
  await expect(page.locator('#interaction-hint')).toHaveAttribute('aria-label', /받을 수 있는 퀘스트/);
  const originalMap = await page.locator('#mini-map').evaluate(map => map.toDataURL());
  await page.keyboard.press('j');
  const journal = page.getByRole('dialog', { name: '퀘스트 일지' });
  await expect(journal).toBeVisible();
  await expect(journal.getByText('보상 · 동전 12개와 경험치 20')).toBeVisible();
  await journal.getByRole('button', { name: '일지 닫기' }).click();
  const gameplayRequests = [];
  page.on('request', request => gameplayRequests.push(request.url()));

  await expect(page.getByText('동쪽 성문 밖으로 이동', { exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: '퀘스트 추적' }).getByText('사냥 0 / 16 · 장작 0 / 16', { exact: true })).toBeVisible();
  await page.waitForTimeout(QUEST_READ_MS);
  await interact(page, '우물지기 모아', '우물 수리 의뢰 받기');
  await expect(page.locator('#interaction-hint')).toHaveAttribute('aria-label', /퀘스트 진행 중/);
  await expect(page.locator('#interaction-hint')).not.toHaveAttribute('aria-label', /받을 수 있는 퀘스트/);
  // The field shows one tracked objective. Pin the repair while in town.
  await page.keyboard.press('j');
  await journal.locator('[data-journal-quest=well]').click();
  await journal.locator('#track-quest').click();
  await expect(journal.locator('[data-journal-quest=well]')).toHaveAttribute('aria-current','true');
  await page.keyboard.press('Escape');
  await expect(page.locator('#quest-list .tracked').getByText('광장 우물의 손잡이 조사')).toBeVisible();
  await walkAxis(page, 'x', 292);
  await interact(page, '광장 우물', '고장 난 손잡이 살펴보기');
  await walkAxis(page, 'x', 404);
  await walkAxis(page, 'y', 392);
  await interact(page, '작업장', '고정쇠 받기');
  await page.keyboard.press('j');
  await journal.locator('[data-journal-quest=well]').click();
  await expect(journal.locator('#track-quest')).toHaveAttribute('aria-pressed','true');
  await journal.locator('#track-quest').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('#quest-list .tracked')).toHaveAttribute('data-quest','hunt');

  await walkAxis(page, 'y', 463);
  await walkAxis(page, 'x', 762);
  await expect(page.locator('#region')).toHaveText('회색 들판');
  await expect(page.getByText('적 가까이에서 기본 공격 시작', { exact: true })).toBeVisible();
  await expect.poll(() => page.locator('#mini-map').evaluate(map => map.toDataURL())).not.toBe(originalMap);
  await expect(page.locator('#level-info')).toHaveText('Lv. 1');
  await walkAxis(page, 'x', 840);
  await walkAxis(page,'y',362);
  await page.keyboard.press('f');
  await expect(page.locator('#attack-timing')).toHaveClass(/swinging/);
  await expect(page.locator('.combat-number[data-tone="hit"]').getByText(/^(12|(치명타 )?24|(강타 )?18)$/)).toBeVisible();
  const stopped = await page.locator('#world').getAttribute('data-position-x');
  await expect(page.locator('#world')).toHaveAttribute('data-last-sound', 'hit');
  await expect(page.locator('#manual-count')).toHaveText('일반 처치 1', {timeout:12000});
  await expect(page.locator('#world')).toHaveAttribute('data-position-x', stopped);

  const corpse = await corpseLocation(page);
  await expect(page.getByText('가까이에서 장작 줍기', { exact: true })).toBeVisible();
  expect(corpse.kind).toBe('wolf');
  await walkAxis(page, 'x', corpse.x);
  await walkAxis(page, 'y', corpse.y);
  await page.keyboard.press('e');
  await expect(page.locator('#loot-info')).toHaveText('가방 2 / 18칸');
  await page.keyboard.press('e');
  await expect(page.locator('#loot-info')).toHaveText('가방 2 / 18칸');
  await expect(page.locator('#world')).toHaveAttribute('data-last-sound', 'loot');
  await page.keyboard.press('b');
  const bag = page.getByRole('dialog', { name: '가방', exact: true });
  await expect(bag).toBeVisible();
  await bag.getByRole('button', { name: /1번 칸 · 잿빛 털가죽/ }).click();
  await expect(bag.getByText('잿빛 들짐승을 조사해 얻은 재료입니다.')).toBeVisible();
  await bag.getByRole('button', { name: '가방 닫기' }).click();

  await walkAxis(page, 'y', 592);
  await walkAxis(page, 'x', 819);
  await page.keyboard.press('r');
  await expect(page.locator('#auto-status')).toHaveText('집중 사냥 중');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect(page.locator('#auto-count')).toHaveText(/집중 사냥 처치 [1-9]/, { timeout: 12_000 });
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('prototyper-rpg-save-v1')).player.scraps)).toBeGreaterThanOrEqual(2);
  await page.keyboard.press('d', { delay: 160 });
  await expect(page.locator('#auto-status')).toBeHidden();
  // Alternate the two homes nearest the road so a return trip avoids the second pack.
  for(let i=2;i<16;i++){
    const [x,y]=[[819,592],[836,351]][(i-1)%2];
    // Recover on the road between pulls. A pursuing wolf blocks recovery
    // until the player fights back or escapes.
    await walkAxis(page,'x',846);
    await walkAxis(page,'y',465);
    await expect.poll(async()=>{
      const pursuing=await page.locator('#target-banner:visible #target-state')
        .filter({hasText:/공격 준비|나를 주시/}).count();
      if(pursuing && await page.locator('#attack-button').getAttribute('aria-pressed')==='false')
        await page.keyboard.press('f');
      if(pursuing)return 0;
      return page.locator('#health-meter').evaluate(el=>el.value);
    },{timeout:41000}).toBeGreaterThan(118);
    await walkAxis(page,'x',x);
    await walkAxis(page,'y',y);
    await page.keyboard.press('r');
    await waitForPatrolPickup(page,i);
    await page.keyboard.press('r');
  }
  await expect(page.getByText('우물지기 모아에게 순찰 보고')).toBeVisible();

  await walkAxis(page, 'y', 463);
  await walkAxis(page, 'x', 432);
  await walkAxis(page, 'y', 553);
  await expect(page.locator('#region')).toHaveText('우물가 마을');
  await expect(page.locator('#interaction-hint')).toHaveAttribute('aria-label', /완료 보고 가능/);
  await page.keyboard.press('e');
  const report = page.getByRole('dialog', { name: '우물지기 모아' });
  await report.locator("#talk-all").click();
  await expect(report.getByText(/집까지 따라왔어요/)).toBeVisible();
  await expect(report.getByText(/장작은 류랑 제가 가져다줄게요/)).toBeVisible();
  await report.getByRole('button', { name: '순찰 보고하고 보상 받기', exact: true }).click();
  await expect(page.locator('#interaction-hint')).toHaveAttribute('aria-label', '우물지기 모아 · 받을 수 있는 퀘스트');
  await expect(page.locator('#level-info')).toHaveText('Lv. 2');
  await page.getByRole('dialog', { name: '들판 순찰 완료' }).getByRole('button', { name: '계속하기' }).click();
  await walkAxis(page, 'y', 570);
  await walkAxis(page, 'x', 292);
  await walkAxis(page, 'y', 558);
  await interact(page, '광장 우물', '고정쇠를 끼워 우물 수리하기');
  await expect(page.locator('#quest-list [data-quest="well"]')).toHaveCount(0);
  await expect(page.getByText('두레박이 올라온다', { exact: true })).toBeVisible();
  await expect(page.locator('#world')).toHaveAttribute('data-well-state', 'restored');
  expect(gameplayRequests).toEqual([]);

  await page.reload();
  await expect(page.locator('#character-name')).toHaveText('기사 · 탱커');
  await expect(page.locator('#quest-list [data-quest="well"]')).toHaveCount(0);
  await expect(page.locator('#world')).toHaveAttribute('data-well-state', 'restored');
  await expect(page.locator('#auto-status')).toBeHidden();
  await expect.poll(() => greenPixels(page)).toBeGreaterThan(15);
  expect(failures).toEqual([]);
});

test('훈련장에서 실제 치유 후 사제의 기술을 배운다', async ({ page }) => {
  await start(page, '사제');
  await walkAxis(page, 'x', 350);
  await walkAxis(page, 'y', 644);
  await interact(page, '훈련관 단', '직업 훈련 시작');
  await page.keyboard.press('1');
  await expect(page.getByText('훈련관 단에게 실습 보고', { exact: true })).toBeVisible();
  await expect(page.locator('#world')).toHaveAttribute('data-last-sound', 'skill-grace');
  await expect(page.locator('#world')).toHaveAttribute('data-skill-effect', 'skill-grace');
  await expect(page.locator('#skill-cooldown')).toHaveText('보고 대기');
  const mana = Number(await page.locator('#mana-meter').evaluate(meter => meter.value));
  expect(mana).toBeLessThan(98);
  await expect.poll(() => page.locator('#mana-meter').evaluate(meter => meter.value)).toBeGreaterThan(mana + 3);
  await interact(page, '훈련관 단', '응급 치유 배우기');
  await expect(page.locator('#skill-button')).toHaveAccessibleName(/응급 치유/);
  await expect(page.locator('#quest-list [data-quest="training"]')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('#skill-button')).toHaveAccessibleName(/응급 치유/);
  await expect(page.locator('#quest-list [data-quest="training"]')).toHaveCount(0);
});

test('장비 창에서 부적을 장착하면 능력치와 재접속 상태에 반영된다', async ({ page }) => {
  const fixture = createGame('knight');
  Object.assign(fixture.player, { coins: 12, scraps: 3, materials: ['wolf', 'boar', 'elite'], gear: { accessory: 'stored' } });
  await page.addInitScript(save => {
    if (sessionStorage.getItem('bag-fixture')) return;
    sessionStorage.setItem('bag-fixture', '1');
    localStorage.setItem('prototyper-rpg-save-v1', JSON.stringify(save));
  }, snapshot(fixture));
  await page.goto('/');
  await page.getByRole('button', { name: '가방', exact: true }).click();
  const bag = page.getByRole('dialog', { name: '가방', exact: true });
  await expect(bag.getByText('가방 5 / 18칸')).toBeVisible();
  await expect(bag.getByText('동전 12')).toBeVisible();
  await bag.getByRole('button', { name: /2번 칸 · 멧돼지 송곳니/ }).click();
  await expect(bag.getByText('검은 멧돼지의 시체에서 얻은 단단한 송곳니입니다.')).toBeVisible();
  await bag.getByRole('button', { name: '장비 보기' }).click();
  const equipment = page.getByRole('dialog', { name: '캐릭터와 장비' });
  await equipment.getByRole('button', { name: /낡은 부적/ }).click();
  await expect(equipment.getByText('장착 시 기본 공격력 12 → 15')).toBeVisible();
  await equipment.getByRole('button', { name: '장착', exact: true }).click();
  await expect(equipment.getByText('해제 시 기본 공격력 15 → 12')).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('prototyper-rpg-save-v1')).player.gear.accessory)).toBe('equipped');
  await page.reload();
  await expect(page.locator('#character-name')).toHaveText('기사 · 탱커');
  await page.keyboard.press('c');
  await expect(equipment.getByRole('button', { name: /낡은 부적.*장착 중/ })).toBeVisible();
});

test('마을 상인과 거래하고 가방에서 확인한 아이템만 파괴할 수 있다', async ({ page }) => {
  const fixture = createGame('knight');
  Object.assign(fixture.player, { coins: 16, scraps: 2, materials: ['wolf', 'boar'] });
  await page.addInitScript(save => {
    if (sessionStorage.getItem('shop-fixture')) return;
    sessionStorage.setItem('shop-fixture', '1');
    localStorage.setItem('prototyper-rpg-save-v1', JSON.stringify(save));
  }, snapshot(fixture));
  await page.goto('/');
  await expect(page.locator('#character-name')).toHaveText('기사 · 탱커');
  await walkAxis(page, 'x', 550);
  await walkAxis(page, 'y', 422);
  await page.keyboard.press('e');
  const shop = page.getByRole('dialog', { name: '상인 류의 상점' });
  await expect(shop).toBeVisible();
  const buyPotion = shop.getByRole('button', { name: '회복 물약 구매' });
  await expect(buyPotion).toHaveAccessibleDescription(/−8 동전.*체력을 최대 28/);
  await buyPotion.click();
  await expect(shop.getByRole('status')).toHaveText('회복 물약 구매 · 동전 −8');
  await shop.getByRole('button', { name: '잿빛 털가죽 판매' }).click();
  await expect(shop.getByRole('status')).toHaveText('잿빛 털가죽 판매 · 동전 +2');
  await expect(shop.getByText('동전 10', { exact: true })).toBeVisible();
  await shop.getByRole('button', { name: '상점 닫기' }).click();
  await page.keyboard.press('b');
  const bag = page.getByRole('dialog', { name: '가방', exact: true });
  const potion = bag.getByRole('button', { name: '2번 칸 · 회복 물약' });
  await potion.click();
  await bag.getByRole('button', { name: '파괴', exact: true }).click();
  await expect(bag.getByRole('group', { name: '아이템 파괴 확인' })).toContainText('회복 물약');
  await bag.getByRole('button', { name: '취소', exact: true }).click();
  await expect(potion).toBeEnabled();
  await bag.getByRole('button', { name: '파괴', exact: true }).click();
  await bag.getByRole('button', { name: '파괴 확정' }).click();
  await expect(bag.locator('#bag-feedback')).toHaveText('회복 물약 파괴');
  await expect(potion).toHaveCount(0);
  await page.reload();
  await expect(page.locator('#character-name')).toHaveText('기사 · 탱커');
  await page.keyboard.press('b');
  await expect(bag.getByText('동전 10', { exact: true })).toBeVisible();
  await expect(bag.getByRole('button', { name: '1번 칸 · 멧돼지 송곳니' })).toBeEnabled();
  await expect(potion).toHaveCount(0);
});

test('상점 장비를 사면 정확한 슬롯을 열어 공격 간격을 비교하고 장착한다', async ({ page }) => {
  const fixture = createGame('knight');
  Object.assign(fixture.player, { x: 550, y: 422, coins: 16 });
  await page.addInitScript(save => {
    if (!localStorage.getItem('prototyper-rpg-save-v1')) {
      localStorage.setItem('prototyper-rpg-save-v1', JSON.stringify(save));
    }
  }, snapshot(fixture));
  await page.goto('/');
  await expect(page.locator('#level-info')).toHaveText('Lv. 1');
  await expect(page.locator('#character-name')).toHaveText('기사 · 탱커');
  await page.keyboard.press('e');
  const shop = page.getByRole('dialog', { name: '상인 류의 상점' });
  const vest = shop.getByRole('button', { name: '순찰 조끼 구매' });
  await expect(vest).toBeDisabled();
  await expect(vest).toHaveAccessibleDescription(/−18 동전.*동전 2개 부족/);
  await shop.getByRole('button', { name: '길잡이 장갑 구매' }).click();
  await shop.getByRole('button', { name: '구매한 장비 보기' }).click();
  const equipment = page.getByRole('dialog', { name: '캐릭터와 장비' });
  await expect(equipment.getByText('장착 시 공격 간격 1.72초 → 1.46초')).toBeVisible();
  await equipment.getByRole('button', { name: '장착', exact: true }).click();
  await expect(equipment.getByText('해제 시 공격 간격 1.46초 → 1.72초')).toBeVisible();
});

test('레벨 1 검증 저장은 기존 캐릭터와 독립적으로 시작하고 이어진다', async ({ page }) => {
  const existing = createGame('hunter');
  existing.player.level = 5;
  existing.player.coins = 93;
  const previousTest = createGame('priest');
  previousTest.player.level = 3;
  await page.addInitScript(saves => {
    for (const [key, save] of Object.entries(saves)) {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(save));
    }
  }, { 'prototyper-rpg-save-v1': snapshot(existing), 'prototyper-rpg-save-v1-level1': snapshot(previousTest) });
  await page.goto('/?build=28&profile=level1-28');
  await expect(page.getByText('레벨 1 검증용 저장 공간에서 시작합니다.')).toBeVisible();
  await page.getByRole('button', { name: '기사', exact: true }).click();
  await expect(page.locator('#level-info')).toHaveText('Lv. 1');
  await expect(page.locator('#xp-label')).toHaveText('경험치 0 / 58');
  await expect(page.locator('#quest-list > :first-child')).toHaveAttribute('data-quest', 'hunt');
  await page.reload();
  await expect(page.locator('#character-name')).toHaveText('기사 · 탱커');
  await page.goto('/?build=28');
  await expect(page.locator('#level-info')).toHaveText('Lv. 5');
  await expect(page.locator('#character-name')).toHaveText('사냥꾼 · 딜러');
  await expect(page.locator('#coin-info')).toHaveText('동전 93');
  await page.goto('/?build=28&profile=level1');
  await expect(page.locator('#level-info')).toHaveText('Lv. 3');
  await expect(page.locator('#character-name')).toHaveText('사제 · 힐러');
  await page.goto('/?build=60&profile=level1-60');
  await expect(page.getByText('레벨 1 검증용 저장 공간에서 시작합니다.')).toBeVisible();
  await page.getByRole('button', { name: '도적', exact: true }).click();
  await expect(page.locator('#level-info')).toHaveText('Lv. 1');
  await page.reload();
  await expect(page.locator('#character-name')).toHaveText('도적 · 딜러');
  await page.goto('/?build=70&profile=level1-70');
  await expect(page.getByText('레벨 1 검증용 저장 공간에서 시작합니다.')).toBeVisible();
  await page.getByRole('button', { name: '야수', exact: true }).click();
  await expect(page.locator('#level-info')).toHaveText('Lv. 1');
  await page.reload();
  await expect(page.locator('#character-name')).toHaveText('야수 · 탱커');
  await page.goto('/?build=90&profile=level1-90');
  await expect(page.getByText('레벨 1 검증용 저장 공간에서 시작합니다.')).toBeVisible();
  await page.getByRole('button', { name: '사냥꾼', exact: true }).click();
  await expect(page.locator('#level-info')).toHaveText('Lv. 1');
  await page.reload();
  await expect(page.locator('#character-name')).toHaveText('사냥꾼 · 딜러');
  await page.goto('/?build=90&profile=level1-70');
  await expect(page.locator('#character-name')).toHaveText('야수 · 탱커');
  await page.goto('/?build=90&profile=level1-60');
  await expect(page.locator('#character-name')).toHaveText('도적 · 딜러');
  await page.goto('/?build=70&profile=level1-28');
  await expect(page.locator('#character-name')).toHaveText('기사 · 탱커');
  await page.goto('/?build=70');
  await expect(page.locator('#character-name')).toHaveText('사냥꾼 · 딜러');
  await expect(page.locator('#coin-info')).toHaveText('동전 93');
});

test('전투에서 쓰러진 뒤 저장과 부활 선택을 유지한다', async ({ page }) => {
  const fixture = createGame('knight');
  Object.assign(fixture.player, { x: 835, y: 368, health: 1 });
  await page.addInitScript(save => {
    if (!localStorage.getItem('prototyper-rpg-save-v1')) {
      localStorage.setItem('prototyper-rpg-save-v1', JSON.stringify(save));
    }
  }, snapshot(fixture));
  await page.goto('/');
  const death = page.getByRole('dialog', { name: '쓰러졌습니다' });
  await expect(death.getByText('가까운 우물가 마을에서 부활하시겠습니까?')).toBeVisible();
  await expect(page.locator('#world')).toHaveAttribute('data-position-x', '835');
  await page.keyboard.press('Escape');
  await expect(death).toBeVisible();
  await page.reload();
  await expect(death).toBeVisible();
  await page.keyboard.press('e');
  const revival = page.locator('#revive-overlay');
  await expect(revival).toHaveAttribute('data-phase', 'departure');
  await expect(death).toBeHidden();
  await expect(page.locator('#world')).toHaveAttribute('data-position-x', '835');
  await expect(page.locator('#world')).toHaveAttribute('data-last-sound', 'revive');
  await expect(revival).toHaveAttribute('data-phase', 'arrival');
  await expect(page.locator('#region')).toHaveText('우물가 마을');
  await expect(revival).toBeHidden();
  await expect(page.locator('#health-number')).toHaveText('120 / 120');
});

test('대장간에서 내구도를 수리하고 확인 후 강화한다', async ({ page }) => {
  const fixture = createGame('knight');
  Object.assign(fixture.player, { x: 478, y: 429, coins: 16, durability: { weapon: 85 } });
  await page.addInitScript(save => {
    if (!localStorage.getItem('prototyper-rpg-save-v1')) {
      localStorage.setItem('prototyper-rpg-save-v1', JSON.stringify(save));
    }
  }, snapshot(fixture));
  await page.goto('/');
  await expect(page.locator('#character-name')).toHaveText('기사 · 탱커');
  await page.keyboard.press('e');
  const forge = page.getByRole('dialog', { name: '한의 대장간' });
  await forge.getByRole('button', { name: '모두 수리 · 동전 2개' }).click();
  await expect(forge.getByText('동전 14', { exact: true })).toBeVisible();
  await forge.getByRole('button', { name: '강화 · 동전 10개' }).click();
  await forge.getByRole('button', { name: '취소', exact: true }).click();
  await expect(forge.getByText('동전 14', { exact: true })).toBeVisible();
  await forge.getByRole('button', { name: '강화 · 동전 10개' }).click();
  await forge.getByRole('button', { name: '강화 확정' }).click();
  await expect(forge.getByText('동전 4', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.locator('#character-name')).toHaveText('기사 · 탱커');
  await page.keyboard.press('c');
  await expect(page.locator('#weapon-name')).toHaveText('수습 기사의 검 +1');
  await expect(page.locator('#weapon-condition')).toHaveText('내구도 100/100');
});

test.describe('세로 모바일', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });

  test('겹친 시체를 직접 탭하면 터치에 가장 가까운 시체를 조사한다', async ({ page }) => {
    const fixture = createGame('knight');
    Object.assign(fixture.player, { x: 835, y: 600 });
    const near = { id: 'wolf-near', x: 829, y: 600, coins: 2, kind: 'wolf', lifetime: 30 };
    fixture.drops.push({ ...near, id: 'boar-far', x: 849, coins: 5, kind: 'boar' }, near);
    await page.addInitScript(save => {
      if (!localStorage.getItem('prototyper-rpg-save-v1')) {
        localStorage.setItem('prototyper-rpg-save-v1', JSON.stringify(save));
      }
    }, snapshot(fixture));
    await page.goto('/');
    await expect(page.locator('#character-name')).toHaveText('기사 · 탱커');
    const point = await corpsePoint(page, near);
    await page.touchscreen.tap(point.x, point.y);
    await expect(page.locator('#coin-info')).toHaveText('동전 2');
    await expect(page.locator('#loot-info')).toHaveText('가방 2 / 18칸');
    expect(await corpseLocation(page)).toMatchObject({ id: 'boar-far' });
  });

  test('스틱으로 성문을 통과하고 시체를 탭해 조사한다', async ({ page }) => {
    await start(page);
    const stick = page.getByRole('group', { name: '이동 스틱' });
    await expect(stick).toBeVisible();
    const controller = await page.context().newCDPSession(page);

    async function walkTouch(axis, target) {
      const box = await stick.boundingBox();
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      const position = 'position' + axis.toUpperCase();
      const current = Number(await page.locator('#world').getAttribute('data-position-' + axis));
      if (Math.abs(current - target) < 14) return;
      const forward = current < target;
      const motion = forward ? 34 : -34;
      await controller.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
      try {
        await controller.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [{ x: x + (axis === 'x' ? motion : 0), y: y + (axis === 'y' ? motion : 0), id: 1 }],
        });
        await page.waitForFunction(({ position, forward, target }) => {
          const value = Number(document.querySelector('#world').dataset[position]);
          return forward ? value >= target - 8 : value <= target + 8;
        }, { position, forward, target }, { timeout: 7000 });
      } finally {
        await controller.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      }
    }

    const viewport = await page.locator('.controls').boundingBox();
    expect(viewport.y + viewport.height).toBeLessThan(844);
    await expect(page.getByText('동쪽 성문 밖으로 이동', { exact: true })).toBeVisible();
    await walkTouch('y', 463);
    await walkTouch('x', 842);
    await walkTouch('y',362);
    await expect(page.locator('#region')).toHaveText('회색 들판');
    await page.getByRole('button', { name: '기본 공격', exact: true }).tap();

    await expect(page.locator('#attack-timing')).toHaveClass(/swinging/);
    await expect(page.locator('#manual-count')).toHaveText('일반 처치 1', { timeout: 12_000 });
    const drop = await corpseLocation(page);
    await walkTouch('x', drop.x);
    await walkTouch('y', drop.y);
    const point = await corpsePoint(page, drop);
    await page.touchscreen.tap(point.x, point.y);
    await expect(page.locator('#loot-info')).toHaveText('가방 2 / 18칸');
    await expect(page.getByText('사냥 1 / 16 · 장작 1 / 16')).toBeVisible();
    await page.getByRole('button', { name: '가방', exact: true }).tap();
    const bag = page.getByRole('dialog', { name: '가방', exact: true });
    await expect(bag).toBeVisible();
    await expect(bag.getByRole('button', { name: /1번 칸 · 잿빛 털가죽/ })).toBeVisible();
  });
});

async function waitForPatrolPickup(page,previous) {
  const loot=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('prototyper-rpg-save-v1')).quests.huntLoot);
  await expect.poll(async()=> (await loot())>previous ||
    (await page.locator('#target-banner').isVisible() && !(await page.locator('#attack-time').textContent()).includes('재등장')),
    {timeout:41000,message:'사냥감 재등장과 조준'}).toBe(true);
  await expect.poll(loot,{timeout:41000,message:'조준 후 장작 회수'}).toBeGreaterThan(previous);
}

for(const [count,x,y] of [[2,836,351],[11,819,592]]) test('406 순찰 재등장 뒤 회수 '+count,async({page})=>{
  test.setTimeout(120_000);
  const g=createGame('knight');
  Object.assign(g.player,{x,y});
  Object.assign(g.quests,{hunt:'hunt',huntKills:count,huntLoot:count});
  for(const m of g.monsters) if(m.kind==='wolf')Object.assign(m,{health:0,respawn:6});
  await page.addInitScript(data=>localStorage.setItem('prototyper-rpg-save-v1',data),JSON.stringify(snapshot(g)));
  await page.goto('/');
  await expect(page.locator('#world')).toBeFocused();
  await page.keyboard.press('r');
  await expect(page.locator('#attack-time')).toContainText('재등장');
  await waitForPatrolPickup(page,count);
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('prototyper-rpg-save-v1')).quests);
  expect(saved.huntKills).toBeGreaterThan(count);
});
