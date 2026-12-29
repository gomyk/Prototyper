import {expect, test} from '@playwright/test';
import {createGame, SAVE_KEY, snapshot} from '../../src/state.js';
import {PLACES} from '../../src/world.js';

test.use({viewport:{width:320,height:568},isMobile:true,hasTouch:true});

async function enter(page, place) {
  const game=createGame('knight');
  const {x,y}=PLACES[place];
  Object.assign(game.player, {x,y,coins:63,gear:{hands:'equipped'},upgrades:{hands:2},
    durability:{weapon:55,hands:81},materials:['wolf','wolf','tonic','ether']});
  await page.addInitScript(([key,save])=>localStorage.setItem(key,save),[SAVE_KEY,JSON.stringify(snapshot(game))]);
  await page.goto('/');
  await expect(page.locator('#world')).toBeFocused();
  await page.locator('#interact-button').tap();
}

test('세로에서 착용 장비를 찾고 가로로 돌려 판매를 취소하거나 확정한다',async({page})=>{
  await enter(page,'merchant');
  const sale=page.getByRole('button',{name:'길잡이 장갑 판매'});
  await page.locator('#shop-jump').tap();
  await expect(sale).toBeInViewport({ratio:1});
  await sale.tap();
  await page.setViewportSize({width:568,height:320});
  await expect(page.locator('#shop-body')).toHaveJSProperty('inert',true);
  await expect(page.locator('#shop-sale-cancel')).toBeInViewport({ratio:1});
  await expect(page.locator('#shop-sale-accept')).toBeInViewport({ratio:1});
  await page.locator('#shop-sale-cancel').tap();
  await expect(page.locator('#shop-coins')).toHaveText('동전 63');
  await expect(sale).toBeFocused();
  await sale.tap();
  await page.locator('#shop-sale-accept').tap();
  await expect(page.locator('#shop-coins')).toHaveText('동전 68');
  await expect(sale).toHaveCount(0);
});

for(const [width,height] of [[320,568],[568,320]]) {
  test(`${width} 실습에서 내 장비로 옮겨 강화 취소 후 한 부위만 수리한다`,async({page})=>{
    await page.setViewportSize({width,height});
    await enter(page,'smith');
    await expect(page.locator("#forge-services")).toBeHidden();
    await page.locator('#forge-jump').tap();
    await page.locator('#forge-upgrade').tap();
    await expect(page.locator('#forge-confirm-action')).toBeInViewport({ratio:1});
    await expect(page.locator('#forge-cancel')).toBeInViewport({ratio:1});
    await expect(page.locator('#forge-coins')).toBeInViewport({ratio:1});
    await page.keyboard.press('Escape');
    await expect(page.locator('#forge-coins')).toHaveText('동전 63');
    await page.locator('#forge-repair-selected').tap();
    await expect(page.locator('#forge-coins')).toHaveText('동전 58');
    await expect(page.locator('[data-forge-slot=weapon]')).toContainText('100/100');
    await expect(page.locator('[data-forge-slot=hands]')).toContainText('81/100');
    await page.locator('#forge-jump').tap();
    await expect(page.locator('#forge-lesson-action')).toBeInViewport({ratio:1});
  });
}
