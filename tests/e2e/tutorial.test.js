import {readArrival} from './read-arrival.js';
import { expect, test } from '@playwright/test';
import { QUEST_READ_MS } from '../../src/quest-input.js';
import { createGame, snapshot } from '../../src/state.js';
import { CLASSES, PLACES } from '../../src/world.js';

async function worldTap(page, x, y) {
  const point = await page.locator('#world').evaluate((canvas, position) => {
    const [x, y, zoom] = canvas.dataset.camera.split(',').map(Number);
    const rect = canvas.getBoundingClientRect();
    return { x: rect.left + (position.x - x) * zoom, y: rect.top + (position.y - y) * zoom };
  }, { x, y });
  await page.touchscreen.tap(point.x, point.y);
}

async function loadTutorial(page, setup, classId = 'knight') {
  const game = createGame(classId);
  setup(game);
  await page.addInitScript(save => {
    const key = 'prototyper-rpg-save-v1';
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(save));
  }, snapshot(game));
  await page.goto('/');
  await expect(page.locator('#character-name')).toHaveText(CLASSES[classId].name + ' · ' + CLASSES[classId].role);
}

test('54 첫 조준, 타격과 중단 입력을 단계별로 안내한다', async ({ page }) => {
  await loadTutorial(page, game => {
    Object.assign(game.player, { x: 760, y: 465 });
    game.quests.hunt = 'hunt';
  });
  const tracker = page.getByRole('region', { name: '퀘스트 추적' });
  await expect(tracker.getByText('적에게 접근하면 자동으로 조준해요')).toBeVisible();
  await page.keyboard.down('d');
  try {
    await expect.poll(async () => Number(await page.locator('#world').getAttribute('data-position-x'))).toBeGreaterThan(825);
  } finally {
    await page.keyboard.up('d');
  }
  await page.keyboard.down('w');
  await page.waitForFunction(()=>Number(document.querySelector('#world').dataset.positionY)<371);
  await page.keyboard.up('w');
  await expect(tracker.getByText('F로 첫 타격 · 멈추면 연속 공격')).toBeVisible();
  await page.keyboard.press('f');
  await expect(page.locator('.combat-number[data-tone="hit"]').getByText(/^(12|(치명타 )?24|(강타 )?18)$/)).toBeVisible();
  await expect(tracker.getByText(/Esc로 중단/)).toBeVisible();
  await page.keyboard.press('Escape');
  await page.keyboard.down('w');
  await page.waitForFunction(()=>Number(document.querySelector('#world').dataset.positionY)<371);
  await page.keyboard.up('w');
  await expect(tracker.getByText('F로 첫 타격 · 멈추면 연속 공격')).toBeVisible();
});

test('55 일반 시체가 더 가까워도 상호작용은 순찰 시체를 조사한다', async ({ page }) => {
  await loadTutorial(page, game => {
    Object.assign(game.player, { x: 840, y: 470 });
    Object.assign(game.quests, { hunt: 'hunt', huntKills: 1 });
    game.drops.push(
      { id: 'wolf-normal', kind: 'wolf', x: 843, y: 470, coins: 2, lifetime: 40, questHunt: false },
      { id: 'wolf-patrol', kind: 'wolf', x: 873, y: 470, coins: 3, lifetime: 40, questHunt: true },
    );
  });
  await expect(page.locator('#interaction-hint')).toHaveAccessibleName('장작 줍기');
  await expect(page.getByText('E로 노란 표식의 장작 줍기')).toBeVisible();
  await page.keyboard.press('e');
  await expect(page.getByText('사냥 1 / 16 · 장작 1 / 16', { exact: true })).toBeVisible();
  await expect(page.locator('#coin-info')).toHaveText('동전 3');
  await expect(page.locator('#interaction-hint')).toHaveAccessibleName('시체 조사');
});

test('56 순찰 보고에 기본 확인을 적용하고 보상과 첫 기술 안내를 각각 표시한다', async ({ page }) => {
  await loadTutorial(page, game => {
    Object.assign(game.quests, { hunt: 'hunt', huntKills: 16, huntLoot: 16 });
  });
  await page.keyboard.press('e');
  const report = page.getByRole('dialog', { name: '우물지기 모아' });
  await expect(report.getByRole('button', { name: '순찰 보고하고 보상 받기' })).toBeFocused();
  await expect(report.getByRole('button', { name: '순찰 보고하고 보상 받기' })).toBeEnabled();
  await page.keyboard.press('e');
  const recap = page.getByRole('dialog', { name: '들판 순찰 완료' });
  await expect(recap.getByText(/동전 \+12 · 경험치 \+20/)).toBeVisible();
  await expect(page.locator('#coin-info')).toHaveText('동전 12');
  await recap.getByRole('button', { name: '훈련관 단 추적' }).click();
  await expect(page.locator('[data-quest="training"].tracked')).toHaveCount(1);
  await page.waitForTimeout(QUEST_READ_MS + 30);
  await page.keyboard.press('e');
  await expect(report.getByRole('button', { name: '우물 수리 의뢰 받기' })).toBeVisible();
});

test('61 순찰 보상에서 우물 이야기를 열고 직접 수락한다', async ({ page }) => {
  await loadTutorial(page, game => Object.assign(game.quests, { hunt: 'hunt', huntKills: 16, huntLoot: 16 }));
  await page.keyboard.press('e');
  await expect(page.getByRole('button', { name: '순찰 보고하고 보상 받기' })).toBeEnabled();
  await page.keyboard.press('e');
  const report = page.getByRole('dialog', { name: '들판 순찰 완료' });
  await expect(report.getByRole('button', { name: '계속하기' })).toBeFocused();
  await report.getByRole('button', { name: '우물 고장 이야기 듣기' }).click();
  const story = page.getByRole('dialog', { name: '우물지기 모아' });
  await expect(story.getByText(/바가지가 비었네/)).toBeVisible();
  await story.locator('#talk-all').click();
  await expect(story.getByText(/무릎에 묻은/)).toBeVisible();
  await expect(story.locator("#place-text").getByText(/손잡이가 헛돌아요/)).toBeVisible();
  await expect(story.getByText(/부품이 필요하면 작업장에/)).toBeVisible();
  await expect(page.locator('#world')).toHaveAttribute('data-well-state', 'available');
  await story.getByRole('button', { name: '우물 수리 의뢰 받기' }).click();
  await expect(page.locator('#world')).toHaveAttribute('data-well-state', 'inspect');
  await expect(page.locator('#coin-info')).toHaveText('동전 12');
});

test('63 우물만 수락하면 HUD와 큰 지도가 현재 조사 목표를 안내한다', async ({ page }) => {
  await loadTutorial(page, () => {});
  await page.keyboard.press('e');
  await page.getByRole('button', { name: '우물 수리 의뢰 받기' }).click();
  await expect(page.locator('#quest-list [data-quest="well"]')).toHaveClass(/tracked/);
  await page.keyboard.press('m');
  const map = page.getByRole('dialog', { name: '우물가와 회색 들판' });
  await expect(map.getByText('광장 우물의 손잡이 조사')).toBeVisible();
});

test('64 E 키는 더 가까운 대장장이와 겹친 퀘스트 작업장을 먼저 연다', async ({ page }) => {
  await loadTutorial(page, game => {
    Object.assign(game.player, { x: 447, y: 400 });
    game.quests.well = 'workshop';
  });
  await expect(page.locator('#interaction-name')).toHaveText('작업장');
  await page.keyboard.press('e');
  const workshop = page.getByRole('dialog', { name: '작업장' });
  await workshop.getByRole('button', { name: '고정쇠 받기' }).click();
  await expect(page.locator('#world')).toHaveAttribute('data-well-state', 'repair');
  await expect(page.locator('#interaction-name')).toHaveText('대장장이 한');
  await page.keyboard.press('e');
  await expect(page.getByRole('dialog', { name: '한의 대장간' })).toBeVisible();
});

test('57 직업 실습 입력을 안내하고, 완료 뒤 슬롯은 보고를 안내한다', async ({ page }) => {
  await loadTutorial(page, game => Object.assign(game.player, { x: 381, y: 676 }));
  await page.keyboard.press('e');
  await page.getByRole('button', { name: '직업 훈련 시작' }).click();
  const tracker = page.getByRole('region', { name: '퀘스트 추적' });
  await expect(tracker.getByText('1로 실습 기술 사용')).toBeVisible();
  await page.keyboard.press('1');
  await expect(tracker.getByText('단에게 대화해 기술 습득')).toBeVisible();
  await expect(page.locator('#skill-cooldown')).toHaveText('보고 대기');
  await page.keyboard.press('1');
  await expect(page.locator('#toast')).toHaveText('실습 완료 · 훈련관 단에게 보고하고 기술을 배우세요.');
  await page.keyboard.press('e');
  await page.getByRole('button', { name: '방패 도발 배우기' }).click();
  await expect(page.locator('#skill-cooldown')).toHaveText('');
});

test('70 정예 경계 밖에서 대상과 지역을 위험으로 구분한다', async ({ page }) => {
  await loadTutorial(page, game => {
    Object.assign(game.player, { x: 1300, y: 580 });
    for (const monster of game.monsters) {
      if (monster.kind === 'wolf' || monster.kind === 'boar') Object.assign(monster, { health: 0, respawn: 24 });
    }
  }, 'hunter');
  await expect(page.locator('#region')).toHaveText('회색 들판');
  await expect(page.locator('#zone-danger')).toHaveText('정예 접근');
  await expect(page.locator('#target-state')).toHaveText(/정예 · (조준 중|나를 주시|공격 준비)/);
  await page.keyboard.press('m');
  const map = page.getByRole('dialog', { name: '우물가와 회색 들판' });
  await expect(map.getByRole('list', { name: '지도 범례' })).toContainText('정예 위험 구역');
  await map.getByRole('button', { name: '큰 지도 닫기' }).click();
  await page.keyboard.press('f');
  // At +2 levels, 13 base damage becomes 12 before crushing and critical rolls.
  await expect(page.locator('#target-info')).toHaveText(/Lv\. 3 회색뿔 우두머리 · (163|157|151) \/ 175/,{timeout:12000});
});

test('69 성벽이 회피를 막으면 준비를 유지하고 다른 방향은 즉시 가능하다', async ({ page }) => {
  await loadTutorial(page, game => Object.assign(game.player, { x: 682, y: 566 }));
  await page.keyboard.down('d');
  await page.keyboard.press('Shift');
  await page.keyboard.up('d');
  await expect(page.locator('#toast')).toHaveText('길이 가로막혀 회피할 수 없어요. 다른 방향으로 움직이세요.');
  await expect(page.locator('#dodge-cooldown')).toBeEmpty();
  await page.keyboard.down('w');
  await page.keyboard.press('Shift');
  await page.keyboard.up('w');
  await expect(page.locator('#dodge-cooldown')).not.toBeEmpty();
  await expect(page.locator('#toast')).toBeHidden();
  await expect.poll(async () => Number(await page.locator('#world').getAttribute('data-position-y'))).toBeLessThan(550);
});

test('68 집중 정지 중 실제 교전이 이어지고 이탈 방법을 안내한다', async ({ page }) => {
  await loadTutorial(page, game => Object.assign(game.player, { x: 1046, y: 621, health: 41 }));
  await page.keyboard.press('r');
  await expect(page.locator('#auto-status')).toHaveText('집중 정지 · 체력 부족');
  await expect(page.locator('#auto-help')).toHaveText('적의 공격은 계속돼요. 이동해 거리를 벌리세요.');
  const hp = async () => Number((await page.locator('#health-number').textContent()).split('/')[0]);
  const atPause = await hp();
  await expect.poll(hp, { timeout: 3500 }).toBeLessThan(atPause);
  await page.keyboard.press('a', { delay: 180 });
  await expect(page.locator('#auto-help')).toBeHidden();
});

test('60 부활 안내가 사라져도 대장간 위치를 찾고 수리할 수 있다', async ({ page }) => {
  await loadTutorial(page, game => {
    Object.assign(game.player, { x: 835, y: 368, health: 1, coins: 12 });
    game.quests.hunt = 'hunt';
    game.pinnedQuest = 'hunt';
  });
  const death = page.getByRole('dialog', { name: '쓰러졌습니다' });
  await expect(death.getByText('내구도 무기 −15')).toBeVisible();
  await expect(death.locator('#death-repair')).toBeVisible();
  await death.getByRole('button', { name: /우물가 마을에서 부활/ }).click();
  await expect(page.locator('#revive-overlay')).toBeHidden();
  await expect(page.locator('#toast')).toBeHidden({ timeout: 7000 });
  const repair = page.getByRole('button', { name: '무기 내구도 85/100 · 대장간 찾기' });
  await expect(repair).toBeVisible();
  await page.reload();
  await repair.click();
  const map = page.getByRole('dialog', { name: '우물가와 회색 들판' });
  await expect(map.getByText(/주황 고리/)).toBeVisible();
  await map.getByRole('button', { name: '큰 지도 닫기' }).click();
  await expect(page.locator('[data-quest="hunt"].tracked')).toHaveCount(1);
  await page.keyboard.down('w');
  try {
    await expect.poll(async () => Number(await page.locator('#world').getAttribute('data-position-y'))).toBeLessThan(448);
  } finally {
    await page.keyboard.up('w');
  }
  await page.keyboard.press('e');
  const forge = page.getByRole('dialog', { name: '한의 대장간' });
  await forge.getByRole('button', { name: '모두 수리 · 동전 2개' }).click();
  await forge.getByRole('button', { name: '대장간 닫기' }).click();
  await expect(repair).toBeHidden();
  await expect(page.locator('[data-quest="hunt"].tracked')).toHaveCount(1);
});

test.describe('320px에서 새 캐릭터', () => {
  test.use({ viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true });

  test('67 전투 중 화면의 물약을 한 번 눌러 사용한다', async ({ page }) => {
    await loadTutorial(page, game => {
      Object.assign(game.player, { x: 1022, y: 488, health: 45, scraps: 1, materials: ['tonic'] });
    });
    const shortcut = page.getByRole('button', { name: /회복 물약 1개 사용/ });
    await expect(shortcut).toBeInViewport({ ratio: 1 });
    await shortcut.tap();
    await expect(page.locator('#toast')).toHaveText('회복 물약 사용 · 체력 28 회복');
    await expect(shortcut).toBeHidden();
    await expect(page.getByRole('dialog', { name: '가방' })).toBeHidden();
    await expect(page.locator('#loot-info')).toHaveText('가방 1 / 18칸');
  });

  test('66 일지에서 현재 성문 동선과 자동·고정 추적을 구별한다', async ({ page }) => {
    await loadTutorial(page, game => {
      Object.assign(game.player, { x: 590, y: 550 });
      game.quests.hunt = 'hunt';
    });
    await page.locator('#journal-toggle').tap();
    const journal = page.getByRole('dialog', { name: '퀘스트 일지' });
    await expect(journal.getByText('동쪽 성문 밖으로 이동')).toBeVisible();
    await expect(journal.getByText('북쪽 포석길에 올라서기')).toBeVisible();
    await expect(journal.getByText('자동 추적 중')).toBeVisible();
    const pin = journal.getByRole('button', { name: '현재 목표 고정' });
    expect((await pin.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await pin.tap();
    await expect(journal.getByText('고정 추적 중')).toBeVisible();
    await journal.getByRole('button', { name: '추적 고정 해제' }).tap();
    await expect(journal.getByText('자동 추적 중')).toBeVisible();
  });

  test('65 새로고침 후 실습을 이어가고 순찰 고정 중에도 기술과 보고를 안내한다', async ({ page }) => {
    await loadTutorial(page, game => {
      game.pinnedQuest = 'hunt';
      Object.assign(game.player, { x: 381, y: 676 });
    });
    await page.locator('#interact-button').tap();
    await page.getByRole('button', { name: '직업 훈련 시작' }).tap();
    await page.reload();
    const reminder = page.locator('#training-reminder');
    await expect(reminder).toHaveText('직업 실습 · 첫 기술 슬롯을 탭');
    await expect(reminder).toBeInViewport();
    await expect(page.locator('#quest-list [data-quest="hunt"]')).toHaveClass(/tracked/);
    await page.locator('#skill-button').tap();
    await expect(reminder).toHaveText('실습 완료 · 단에게 대화해 기술 습득');
    await page.reload();
    await expect(reminder).toHaveText('실습 완료 · 단에게 대화해 기술 습득');
    await page.locator('#interact-button').tap();
    await page.getByRole('button', { name: '방패 도발 배우기' }).tap();
    await expect(reminder).toBeHidden();
  });

  test('404 가방은 방금 얻은 재료를 보여 주고 직접 선택한 무기를 기억한다', async ({page})=>{
    await loadTutorial(page, game=>{
      Object.assign(game.player,{x:840,y:470});
      Object.assign(game.quests,{hunt:'hunt',huntKills:1});
      game.drops.push({id:'recent',kind:'wolf',x:821,y:470,coins:2,lifetime:50,questHunt:true});
    });
    await page.locator('#interaction-hint').tap();
    await page.locator('#bag-toggle').tap();
    const active=page.locator('#bag-grid [aria-pressed=true]');
    await expect(active).toHaveAccessibleName(/잿빛 털가죽/);
    await expect(page.locator('#item-title')).toContainText('잿빛 털가죽');
    await expect(page.locator('#destroy-confirm')).toBeHidden();
    await expect(page.locator('#destroy-item')).toBeHidden();
    await active.tap();
    await expect(page.locator('#destroy-item')).toBeVisible();
    await page.locator('#bag-grid [data-slot=weapon]').tap();
    await page.locator('#close-bag').tap();
    await page.locator('#bag-toggle').tap();
    await expect(active).toHaveAttribute('data-slot','weapon');
  });

  test('402 시체 바깥으로 나온 장작 표시도 직접 누른다', async ({page})=>{
    await loadTutorial(page, game=>{
      Object.assign(game.player,{x:840,y:470});
      Object.assign(game.quests,{hunt:'hunt',huntKills:1});
      game.drops.push({id:'logs',kind:'wolf',x:821,y:470,coins:2,lifetime:50,questHunt:true});
    });
    await expect(page.locator('#interaction-hint')).toHaveAccessibleName('장작 줍기');
    const card = page.locator('#quest-tracker');
    await expect(card).toContainText('노란 표식을 탭해 줍기');
    await expect(card.locator('.tracked .quest-count')).toHaveCount(2);
    expect((await card.boundingBox()).height).toBeLessThanOrEqual(54);
    expect((await card.locator('.objective-open').boundingBox()).height).toBeGreaterThanOrEqual(44);
    const wood = await page.locator('#interaction-art').evaluate(el=>el.toDataURL());
    await worldTap(page,792,454);
    await expect(page.locator('#loot-log canvas[data-loot-art=firewood]')).toBeVisible();
    expect(await page.locator('#loot-log canvas[data-loot-art=firewood]').evaluate(el=>el.toDataURL())).toBe(wood);
    await expect(page.locator('#loot-log [data-item=stitch]')).toContainText('1/16');
  });

  test('396 작업장 문짝을 터치한다', async ({page}) => {
    await loadTutorial(page, game => {
      Object.assign(game.player, {x:447,y:400});
      Object.assign(game.quests, {hunt:'done', well:'workshop', provisionStage:'active'});
    });
    await expect(page.locator('#interaction-art')).toHaveAttribute('data-landmark','workshop');
    await worldTap(page, 404, 307);
    await expect(page.getByRole('dialog', {name:'작업장'})).toBeVisible();
  });

  test('396 광장 우물 지붕을 터치한다', async ({page}) => {
    await loadTutorial(page, game => {
      Object.assign(game.player, {x:292,y:567});
      game.quests.well = 'inspect';
    });
    await worldTap(page, 292, 400);
    await expect(page.getByRole('dialog', {name:'광장 우물'})).toBeVisible();
  });

  test('62 화면에 그린 NPC 이름을 터치해 대화한다', async ({ page }) => {
    await loadTutorial(page, () => {});
    await worldTap(page, PLACES.caretaker.x, PLACES.caretaker.y - 72);
    await expect(page.getByRole('dialog', { name: '우물지기 모아' })).toBeVisible();
  });

  test('62 화면에 그린 우물 이름을 터치해 조사한다', async ({ page }) => {
    await loadTutorial(page, game => {
      Object.assign(game.player, { x: 292, y: 567 });
      game.quests.well = 'inspect';
    });
    await worldTap(page, PLACES.well.x, PLACES.well.y + 40);
    await expect(page.getByRole('dialog', { name: '광장 우물' })).toBeVisible();
  });

  test('59 무료 실습 수치와 실장비 수치가 각각 보인다', async ({ page }) => {
    await loadTutorial(page, game => {
      Object.assign(game.player, { x: PLACES.smith.x, y: PLACES.smith.y, coins: 12, durability: { weapon: 85 } });
    });
    await page.locator('#interact-button').tap();
    const forge = page.getByRole('dialog', { name: '한의 대장간' });
    await forge.getByRole('button', { name: '대장간 실습 받기' }).tap();
    await expect(forge.getByText('수리 미리보기 · 내구도 55/100 → 100/100')).toBeInViewport();
    await forge.getByRole('button', { name: '연습용 장비 수리' }).tap();
    await expect(forge.getByText('강화 미리보기 · 기본 공격력 10 → 12')).toBeInViewport();
    await forge.getByRole('button', { name: '연습용 장비 +1 강화' }).tap();
    await expect(forge.getByText(/강화 완료 · 기본 공격력 10 → 12/)).toBeInViewport();
    await expect(forge.getByText(/실습 보상 · 수리권 1장 · 경험치 \+8/)).toBeInViewport();
    await forge.getByRole('button', { name: '정비 실습 마치기' }).tap();
    await expect(forge.getByText('동전 12 · 수리권 1장', { exact: true })).toBeVisible();
    await expect(forge.getByRole('button', { name: /수습 기사의 검.*내구도 85/ })).toBeVisible();
  });

  test('58 스크롤하기 전에 구매 결과와 장비 창 바로가기가 보인다', async ({ page }) => {
    await loadTutorial(page, game => {
      Object.assign(game.player, { x: PLACES.merchant.x, y: PLACES.merchant.y, coins: 30, scraps: 12,
        materials: Array.from({ length: 12 }, (_, index) => index % 2 === 0 ? 'wolf' : 'boar') });
    });
    await page.locator('#interact-button').tap();
    const shop = page.getByRole('dialog', { name: '상인 류의 상점' });
    await shop.getByRole('button', { name: '길잡이 장갑 구매' }).tap();
    const shortcut = shop.getByRole('button', { name: '구매한 장비 보기' });
    await expect(shortcut).toBeInViewport({ ratio: 1 });
    await expect(shop.locator('#shop-feedback')).toBeInViewport({ ratio: 1 });
    const reachable = await shortcut.evaluate(button => {
      const box = button.getBoundingClientRect();
      return button.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
    });
    expect(reachable).toBe(true);
    await shortcut.tap();
    const gear = page.getByRole('dialog', { name: '캐릭터와 장비' });
    await expect(gear.locator('#equipment-slots')).toContainText('길잡이 장갑');
  });

  test('52 첫 대화의 터치 입력과 순찰·우물 의뢰를 보여준다', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('왼쪽 스틱으로 이동 · 주민 이름을 탭해 대화')).toBeVisible();
    await page.getByRole('button', { name: '기사', exact: true }).tap();
    await expect(page.locator('#arrival-speaker')).toHaveText('우물지기 모아');
    await page.waitForTimeout(800);
    await page.locator('#arrival-next').tap();
    await readArrival(page,1);
    await page.locator('#interact-button').tap();
    const dialog = page.getByRole('dialog', { name: '우물지기 모아' });
    await expect(dialog.getByRole('button', { name: '우물 수리 의뢰 받기' })).toHaveAccessibleDescription(/메인 퀘스트/);
  });

  test('51 각 직업의 사거리와 기술을 시작 전에 비교한다', async ({ page }) => {
    await page.goto('/');
    const selection = page.getByRole('dialog', { name: '나루' });
    await expect(selection.locator('.class-preview')).toHaveCount(6);
    await expect(selection.getByRole('button', { name: '기사', exact: true })).toHaveAccessibleDescription('근접 · 방패 도발');
    const hunter = selection.getByRole('button', { name: '사냥꾼', exact: true });
    await expect(hunter).toHaveAccessibleDescription('원거리 · 발목 사격');
    await hunter.tap();
    await expect(page.locator('#character-name')).toHaveText('사냥꾼 · 딜러');
  });
});

test.describe('181 고밀도 화면', () => {
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });

  test('화면 회전 후에도 마을 이름표의 터치 위치와 해상도가 맞는다', async ({page}) => {
    await loadTutorial(page, () => {});
    const world = page.locator('#world');
    for (const [width,height] of [[390,844],[844,390],[390,844]]) {
      await page.setViewportSize({width,height});
      await expect.poll(() => world.evaluate(el => [el.clientWidth, el.clientHeight, el.width, el.height]))
        .toEqual([Math.round(Math.min(width,height*16/9)),height,Math.round(Math.min(width,height*16/9))*2,height*2]);
    }
    await worldTap(page, PLACES.caretaker.x, PLACES.caretaker.y - 72);
    await expect(page.getByRole('dialog', {name:'우물지기 모아'})).toBeVisible();
  });

  test('들판에서 이름표는 13px 이상이며 파란 방향 안내만 그린다', async ({page}) => {
    await page.addInitScript(() => {
      const proto = CanvasRenderingContext2D.prototype;
      const {fillText,fill,ellipse}=proto;
      window.fieldCheck={tag:0,arrow:false,ring:false};
      proto.fillText=function(text,...args){
        if(String(text).startsWith('Lv. ')) {
          const px=Number(this.font.match(/([\d.]+)px/)?.[1]);
          window.fieldCheck.tag=px*this.getTransform().a;
        }
        return fillText.call(this,text,...args);
      };
      proto.fill=function(...args){
        if(this.fillStyle==='#75ceff')window.fieldCheck.arrow=true;
        return fill.apply(this,args);
      };
      proto.ellipse=function(x,y,rx,ry,...args){
        if(rx===19 && ry===8)window.fieldCheck.ring=true;
        return ellipse.call(this,x,y,rx,ry,...args);
      };
    });
    await loadTutorial(page, game=>{
      Object.assign(game.player,{x:780,y:465});
      game.quests.hunt='hunt';
    });
    await expect.poll(()=>page.evaluate(()=>window.fieldCheck.tag)).toBeGreaterThanOrEqual(26);
    await expect.poll(()=>page.evaluate(()=>window.fieldCheck.arrow)).toBe(true);
    expect(await page.evaluate(()=>window.fieldCheck.ring)).toBe(false);
  });
});

test('362 순찰 후 보급·훈련·우물 수리를 한 화면에서 고른다', async ({page})=>{
  await page.setViewportSize({width:320,height:568});
  await loadTutorial(page,g=>Object.assign(g.quests,{hunt:'hunt',huntKills:16,huntLoot:16}));
  await page.keyboard.press('e');
  await page.locator('[data-place-action="finish-hunt"]').click();
  const options=page.locator('#place-actions button');
  await expect(options).toHaveCount(4);
  for(const size of [{width:320,height:568},{width:568,height:320}]){
    await page.setViewportSize(size);
    await expect(page.locator('#close-dialog')).toBeVisible();
    for(const button of await options.all())await expect(button).toBeInViewport({ratio:0.99,timeout:5000});
  }
});

test('406 집중 사냥 대기 중 사거리 안의 재등장까지 남은 시간이 줄어든다',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await loadTutorial(page,game=>{
    Object.assign(game.player,{x:840,y:365});
    game.quests.hunt='hunt';
    for(const m of game.monsters){
      if(m.kind==='wolf') Object.assign(m,{health:0,respawn:18});
    }
  });
  await page.keyboard.press('r');
  const timer=page.locator('#attack-time');
  await expect(page.locator('#attack-button')).toContainText('대상 대기');
  await expect(timer).toHaveText(/재등장 \d+초/);
  const first=await timer.textContent();
  await expect(timer).not.toHaveText(first);
  await expect(timer).toBeInViewport({ratio:1});
  await page.keyboard.press('r');
  await expect(timer).not.toContainText('재등장');
  await expect(page.locator('#attack-button')).toContainText('기본 공격');
});

test('407 수동 공격과 집중 사냥에서 순찰 안내가 바뀐다',async({page})=>{
  await loadTutorial(page,g=>{
    Object.assign(g.player,{x:840,y:365});
    g.quests.hunt='hunt';
  });
  const tracker=page.locator('#quest-tracker');
  await expect(tracker).toContainText('기본 공격 시작');
  await page.keyboard.press('f');
  await expect(tracker).toContainText('연속 공격 중');
  await page.keyboard.press('r');
  await expect(tracker).toContainText('가까운 장작은 자동으로 주워요');
  await expect(tracker).not.toContainText('기본 공격 시작');
  await page.keyboard.press('r');
  await expect(tracker).toContainText('기본 공격 시작');
});

test('409 순찰 카드를 누른 채 집중 사냥을 시작해도 일지가 열린다', async({page})=>{
  await loadTutorial(page,g=>{
    Object.assign(g.player,{x:840,y:365});
    g.quests.hunt='hunt';
  });
  const open=page.locator('.tracked .objective-open');
  await expect(open).toBeVisible();
  const box=await open.boundingBox();
  await page.mouse.move(box.x+25,box.y+10);
  await page.mouse.down();
  await page.keyboard.press('r');
  await expect(page.locator('.tracked .objective-next')).toContainText('장작은 자동');
  await page.mouse.up();
  await expect(page.locator('#close-journal')).toBeVisible({timeout:3000});
});

for (const reduced of [false,true]) test('415 공격 명중 뒤 히트스톱과 연속 타격 '+(reduced?'동작 줄임':'일반'),async({page})=>{
  await page.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'});
  await loadTutorial(page,g=>{
    Object.assign(g.player,{x:840,y:365});
    g.quests.hunt='hunt';
  });
  await page.locator('#world').evaluate(canvas=>{
    window.holds=0;
    new MutationObserver(()=>{if(canvas.hasAttribute('data-hit-stop')) window.holds++})
      .observe(canvas,{attributes:true,attributeFilter:['data-hit-stop']});
  });
  await page.keyboard.press('f');
  await expect(page.locator('.combat-number[data-tone="hit"]').first()).toBeVisible();
  await expect.poll(async()=>page.locator('#target-info').textContent()).toMatch(/\s(?:[1-3]?\d|40) \/ 64/);
  if(reduced) expect(await page.evaluate(()=>window.holds)).toBe(0);
  else await expect.poll(()=>page.evaluate(()=>window.holds)).toBeGreaterThan(0);
  await page.keyboard.down('d');
  try {
    await expect.poll(()=>page.locator('#world').evaluate(c=>Number(c.dataset.positionX))).toBeGreaterThan(844);
    await expect(page.locator('#world')).not.toHaveAttribute('data-hit-stop','');
  } finally {await page.keyboard.up('d');}
});
