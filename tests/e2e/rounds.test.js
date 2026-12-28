import {grantGear} from '../../src/items.js';
import {ARMOR_SETS} from '../../src/sets.js';
import {test,expect} from '@playwright/test';
import {createGame,snapshot,SAVE_KEY} from '../../src/state.js';

async function openJournal(page,setup=()=>{},menu='journal') {
  const g=createGame('knight');
  setup(g);
  await page.addInitScript(([k,s])=>localStorage.setItem(k,s),[SAVE_KEY,JSON.stringify(snapshot(g))]);
  await page.goto('/');
  await page.locator('#'+menu+'-toggle').click();
}


test('161 검색 결과가 없을 때 복구', async ({page}) => {
  const el = selector => page.locator(selector);
  await page.setViewportSize({width:320,height:720});
  await page.goto('/src/guide.html');
  await el('#search').fill('없는이름');
  await expect(el('#detail')).toBeHidden();
  await el('#reset-filters').click();
  await expect(el('.row')).toHaveCount(38);
  await expect(el('#detail')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('162 역할과 획득처를 함께 검색', async ({page}) => {
  const el = selector => page.locator(selector);
  await page.setViewportSize({width:1280,height:720});
  await page.goto('/src/guide.html');
  await el('#search').fill('회랑 딜러 연잎');
  await expect(el('#title')).toHaveText('연잎 정찰대');
  await expect(el('.row')).toHaveCount(1);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('163 부위 검색과 상세 그림 일치', async ({page}) => {
  const el = selector => page.locator(selector);
  await page.setViewportSize({width:320,height:720});
  await page.goto('/src/guide.html');
  await el('#search').fill('연잎 장갑');
  await expect(el('#piece')).toContainText('연잎 정찰대 장갑');
  await expect(el('#pieces [aria-pressed=true]')).toHaveText('손');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('164 착용 효과가 있는 계열 찾기', async ({page}) => {
  const el = selector => page.locator(selector);
  await page.setViewportSize({width:1280,height:720});
  await page.goto('/src/guide.html');
  await el('#bonus-only').check();
  await expect(el('.row')).toHaveCount(18);
  await el('#live').check();
  await expect(el('.row')).toHaveCount(3);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('165 착용 가능한 레벨 범위 좁히기', async ({page}) => {
  const el = selector => page.locator(selector);
  await page.setViewportSize({width:320,height:720});
  await page.goto('/src/guide.html');
  await el('#max-level').fill('6');
  await expect(el('.row')).toHaveCount(1);
  await el('#reset-filters').click();
  await expect(el('#max-level')).toHaveValue('');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('166 부위별 능력치 선별', async ({page}) => {
  const el = selector => page.locator(selector);
  await page.setViewportSize({width:1280,height:720});
  await page.goto('/src/guide.html');
  await el('#stat').selectOption('power');
  await expect(el('#piece')).toContainText('공격력');
  await el('#pieces button').first().click();
  await expect(el('#stat-label')).toContainText('손');
  await expect(el('#piece')).toContainText('공격력');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('167 계열 간 같은 부위 비교', async ({page}) => {
  const el = selector => page.locator(selector);
  await page.setViewportSize({width:320,height:720});
  await page.goto('/src/guide.html');
  await el('#compare').click();
  await el('.row').nth(1).click();
  await el('#pieces button').first().click();
  await expect(el('#comparison')).toContainText('엇갈린 등끈 장갑');
  await expect(el('#comparison')).toContainText('연잎 정찰대 장갑');
  await el('#compare').click();
  await expect(el('#comparison')).toBeHidden();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('168 관심 장비를 다시 찾기', async ({page}) => {
  const el = selector => page.locator(selector);
  await page.setViewportSize({width:1280,height:720});
  await page.goto('/src/guide.html');
  await el('.row').nth(1).click();
  await el('#favorite').click();
  await page.reload();
  await el('#favorites-only').check();
  await expect(el('#title')).toHaveText('엇갈린 등끈');
  await el('#favorite').click();
  await expect(el('.row')).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('169 주문에 맞는 사냥터 찾기', async ({page}) => {
  const el = selector => page.locator(selector);
  await page.setViewportSize({width:320,height:720});
  await page.goto('/src/guide.html');
  await el('#field').click();
  await el('#spell-filter').selectOption('bloom');
  await expect(el('#pack')).toContainText('없습니다');
  await el('[data-zone=north]').click();
  await expect(el('#pins button')).toHaveCount(5);
  await expect(el('#pack')).toContainText('꽃가루');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('170 작은 지도 핀을 누르기 어려울 때 무리 탐색', async ({page}) => {
  const el = selector => page.locator(selector);
  await page.setViewportSize({width:1280,height:720});
  await page.goto('/src/guide.html');
  await el('#field').click();
  await el('#spell-filter').selectOption('frost');
  await el('#prev-pack').click();
  await expect(el('#pack')).toContainText('무리 9 ·');
  await el('#next-pack').click();
  await expect(el('#pack')).toContainText('무리 2 ·');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('171 무리별 획득 장비 상세 연결', async ({page}) => {
  const el = selector => page.locator(selector);
  await page.setViewportSize({width:320,height:720});
  await page.goto('/src/guide.html');
  await el('#grade').selectOption('legendary');
  await el('#field').click();
  await el('[data-zone=north]').click();
  await el('#pack-list button').nth(2).click();
  await el('#pack-gear').click();
  await expect(el('#title')).toHaveText('엇갈린 등끈');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('172 장비 획득처에서 지도 열기', async ({page}) => {
  const el = selector => page.locator(selector);
  await page.setViewportSize({width:1280,height:720});
  await page.goto('/src/guide.html');
  await el('.row').nth(1).click();
  await el('#find-pack').click();
  await expect(el('[data-zone=north]')).toHaveAttribute('aria-pressed','true');
  await expect(el('#pack')).toContainText('가시등');
  await el('#gear').click();
  await el('#grade').selectOption('legendary');
  await expect(el('#find-pack')).toBeHidden();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('173 주문별 회피 안내와 일반 무리 전환', async ({page}) => {
  const el = selector => page.locator(selector);
  await page.setViewportSize({width:320,height:720});
  await page.goto('/src/guide.html');
  await el('#field').click();
  await el('#spell-filter').selectOption('crack');
  await expect(el('#pack')).toContainText('바짝 붙거나');
  await el('#spell-filter').selectOption('normal');
  await expect(el('#spell-diagram')).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('174 지도 번호를 방위로 안내', async ({page}) => {
  const el = selector => page.locator(selector);
  await page.setViewportSize({width:1280,height:720});
  await page.goto('/src/guide.html');
  await el('#field').click();
  await el('#pack-list button').first().click();
  await expect(el('#pack')).toContainText('북서쪽');
  await el('#pack-list button').last().click();
  await expect(el('#pack')).toContainText('남동쪽');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('175 추적 지도와 일지 왕복', async ({page}) => {
  const el = selector => page.locator(selector);
  await page.setViewportSize({width:320,height:720});
  await openJournal(page);
  await el('#track-quest').click();
  await el('#journal-map').click();
  await expect(el('#map-dialog')).toBeVisible();
  await el('#map-journal').click();
  await expect(el('#track-quest')).toHaveAttribute('aria-pressed','true');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('176 마을 기록에서 단서 다시 찾기', async ({page}) => {
  const el = selector => page.locator(selector);
  await page.setViewportSize({width:1280,height:720});
  await openJournal(page);
  await el('#toggle-memory').click();
  await el('#memory-search').pressSequentially('jbm');
  await expect(el('#memory-count')).toHaveText('결과 없음');
  await el('#memory-search').fill('동쪽 문');
  await expect(el('#memory-pages article:visible')).toContainText('광장에 들어서자');
  await expect(el('#memory-pages article:visible')).toHaveCount(1);
  await el('#toggle-memory').click();
  await expect(el('#journal-page')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('177 순찰 중 남은 처치와 조사 구분', async ({page}) => {
  const el = selector => page.locator(selector);
  await page.setViewportSize({width:320,height:720});

  await openJournal(page,g=>Object.assign(g.quests,{hunt:'hunt',huntKills:16,huntLoot:14}));
  await expect(el('#patrol-left')).toContainText('남은 사냥 0회 · 시체 조사 2회');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('178 가방에서 수리가 필요한 장비 식별', async ({page}) => {
  const el = selector => page.locator(selector);
  await page.setViewportSize({width:1280,height:720});

  await openJournal(page,g=>{g.player.durability.weapon=0;},'bag');
  await expect(el('.wear-label')).toHaveText('파손');
  await el('.bag-damaged').click();
  await expect(el('#bag-gear-meta')).toContainText('대장장이 한');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('179 칸을 옮기지 않고 가방 분류별 강조', async ({page}) => {
  const el = selector => page.locator(selector);
  await page.setViewportSize({width:320,height:720});

  await openJournal(page,g=>{g.player.materials=['wolf'];},'bag');
  await el('#bag-filter').selectOption('gear');
  await expect(el('#bag-matches')).toHaveText('1칸 일치');
  await expect(el('#bag-grid .bag-cell')).toHaveCount(18);
  await el('#bag-filter').selectOption('potion');
  await expect(el('#bag-matches')).toHaveText('0칸 일치');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('180 가방의 세트 장비에서 도감 바로 열기', async ({page}) => {
  const el = selector => page.locator(selector);
  await page.setViewportSize({width:1280,height:720});

  const key=ARMOR_SETS[0].pieces[1];
  await openJournal(page,g=>grantGear(g.player,key),'bag');
  await el('[data-set-item="'+key+'"]').first().click();
  await el('#bag-guide').click();
  const frame=page.frameLocator('#guide-frame');
  await expect(frame.locator('#piece')).toContainText('연잎 정찰대 장화');
  await frame.locator('#close').click();
  await expect(el('#bag-dialog')).toBeVisible();
  await expect(el('#item-title')).toContainText('장화');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
