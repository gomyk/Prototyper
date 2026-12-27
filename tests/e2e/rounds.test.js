import {test,expect} from '@playwright/test';
import {createGame,snapshot,SAVE_KEY} from '../../src/state.js';

async function openJournal(page) {
  const g=createGame('knight');
  await page.addInitScript(([k,s])=>localStorage.setItem(k,s),[SAVE_KEY,JSON.stringify(snapshot(g))]);
  await page.goto('/');
  await page.locator('#journal-toggle').click();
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
