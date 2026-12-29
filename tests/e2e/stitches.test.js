import {test,expect} from '@playwright/test';
import {createGame,SAVE_KEY,snapshot} from '../../src/state.js';

async function enter(page,g){
  await page.addInitScript(([key,data])=>localStorage.setItem(key,data),[SAVE_KEY,JSON.stringify(snapshot(g))]);
  await page.goto('/');
  await expect(page.locator('#world')).toBeFocused();
}

for(const auto of [false,true])test('271 '+(auto?'집중':'직접')+' 조사 후 장작 수와 아이콘 표시',async({page})=>{
  await page.setViewportSize(auto?{width:568,height:320}:{width:320,height:568});
  const g=createGame('knight');
  Object.assign(g.player,{x:850,y:465});
  Object.assign(g.quests,{hunt:'hunt',huntKills:16,huntLoot:auto?15:7});
  g.drops.push({id:'wolf-1',kind:'wolf',x:853,y:466,coins:2,charm:true,questHunt:true,lifetime:60});
  await enter(page,g);
  await page.keyboard.press(auto?'r':'e');
  const row=page.locator('#loot-log [data-item=stitch]');
  await expect(row).toHaveText('장작'+(auto?16:8)+'/16',{timeout:5000});
  await expect(row.locator('canvas')).toBeInViewport();
  if(auto){
    const toast=await page.locator('#toast').boundingBox();
    const log=await row.boundingBox();
    expect(log.y+log.height<toast.y || log.x+log.width<toast.x,
      JSON.stringify({log,toast})).toBe(true);
  }
  await expect(row).toHaveCount(0,{timeout:12000});
});
test('272 우물 이야기에서 나루와 장작 얘기를 한 뒤 의뢰를 수락한다',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  const g=createGame('hunter');
  Object.assign(g.quests,{hunt:'hunt',huntKills:9,huntLoot:8});
  await enter(page,g);
  await page.keyboard.press('e');
  const well=page.locator('[data-place-action="accept-well"]');
  await expect(well).toBeVisible();
  await page.locator('[data-preview=naru]').click();
  await expect(well).toBeHidden();
  await expect(page.locator('#place-chapter')).toHaveText('주운 장작 · 8 / 16');
  await page.keyboard.press('e');
  await expect(page.locator('#talk-count')).toHaveText('2 / 4');
  await page.locator('#talk-all').click();
  await expect(page.locator('#place-text')).toContainText('안 익은');
  await page.locator('[data-preview=accept-well]').click();
  await well.click();
  await expect(page.locator('#place-dialog')).toBeHidden();
  expect(await page.evaluate(k=>JSON.parse(localStorage[k]).quests.well,SAVE_KEY)).toBe('inspect');
});
test('273 길 그림은 순찰 일지에서 마을 기록으로 옮겨진다',async({page})=>{
  const g=createGame('hunter');
  Object.assign(g.quests,{hunt:'hunt',huntKills:16,huntLoot:16});
  await page.setViewportSize({width:320,height:568});
  await enter(page,g);
  await page.keyboard.press('j');
  const swatch=page.locator('.naru-cloth:visible');
  await expect(swatch).toHaveAccessibleName(/빵집까지/);
  await page.keyboard.press('Escape');
  await page.keyboard.press('e');
  await page.locator('[data-place-action=finish-hunt]').click();
  await page.locator('[data-place-action=close-report]').click();
  await page.keyboard.press('j');
  await expect(swatch).toHaveCount(0);
  await page.locator('#toggle-memory').click();
  await expect(swatch).toHaveAccessibleName(/잠든 개/);
});
test('276 사라진 시체에 미니맵과 일지가 계속 조사를 지시하지 않는다',async({page})=>{
  const g=createGame('knight');
  Object.assign(g.player,{x:850,y:465});
  Object.assign(g.quests,{hunt:'hunt',huntKills:16,huntLoot:15});
  g.drops.push({id:'wolf-1',kind:'wolf',x:853,y:466,coins:2,questHunt:true,lifetime:4});
  await enter(page,g);
  await page.keyboard.press('j');
  const tip=page.locator('#patrol-left');
  await expect(tip).toContainText('노란 표식이 남은 시체 1구');
  await page.keyboard.press('Escape');
  await expect(page.locator('#quest-tracker')).toContainText('다른 들짐승',{timeout:18000});
  await page.keyboard.press('j');
  await expect(tip).toContainText('다른 짐승을 잡고 주변 장작');
  await expect(tip).not.toContainText('노란 표식');
});

test('287 나루가 그림을 펼치고 지도를 고친 이유를 밝힐 때만 개가 나타난다',async({page})=>{
  const g=createGame('knight');
  Object.assign(g.quests,{hunt:'hunt',huntKills:16,huntLoot:16});
  await page.setViewportSize({width:320,height:568});
  await enter(page,g);
  await page.keyboard.press('e');
  const art=page.locator('#place-text .naru-cloth:visible');
  const report=page.locator('[data-place-action=finish-hunt]');
  await expect(art).toHaveCount(0);
  await page.locator('#talk-next').click();
  await expect(art).toHaveAccessibleName(/빵집까지/);
  await expect(art).toBeInViewport({ratio:1});
  await expect(report).toBeInViewport({ratio:1,timeout:4000});
  await page.setViewportSize({width:568,height:320});
  for(let i=0;i<4;i++)await page.locator('#talk-next').click();
  await expect(art).toHaveAccessibleName(/잠든 개/);
  await expect(art).toBeInViewport({ratio:1});
  await expect(report).toBeInViewport({ratio:1,timeout:4000});
  await page.locator('#talk-prev').click();
  await expect(art).toHaveCount(0);
  await page.locator('#talk-all').click();
  await expect(art).toHaveCount(2);
  expect(await page.evaluate(k=>JSON.parse(localStorage[k]).quests.hunt,SAVE_KEY)).toBe('hunt');
  await page.locator('[data-place-action=finish-hunt]').click();
  await expect(page.locator('#place-receipt')).toContainText('순찰 보상');
  await expect(art).toHaveCount(0);
});

test('323 나루가 한 번 그린 꼬리는 다시 읽거나 모션을 줄여도 완성된 채다',async({page})=>{
  const g=createGame('knight');
  Object.assign(g.quests,{hunt:'hunt',huntKills:16,huntLoot:16});
  await page.setViewportSize({width:320,height:568});
  await enter(page,g);
  await page.keyboard.press('e');
  const next=page.locator('#talk-next'),prev=page.locator('#talk-prev');
  await page.emulateMedia({reducedMotion:'no-preference'});
  for(let i=0;i<5;i++)await next.click();
  const tail=page.locator('#place-text .thread-tail');
  await expect(tail).toHaveCSS('animation-name','sew-tail');
  await expect(page.locator('#place-text .thread-turn')).toHaveCSS('animation-name','follow-bend');
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(tail).toHaveCSS('animation-name','none');
  await prev.click();
  await page.emulateMedia({reducedMotion:'no-preference'});
  await next.click();
  await expect(tail).toHaveCSS('animation-name','none');
  await page.locator('#talk-all').click();
  await expect(tail).toHaveCSS('animation-name','none');
  await page.locator('[data-place-action=finish-hunt]').click();
  await expect(page.locator('#place-receipt')).toContainText('순찰 보상');
});

test('410 귀환 일지에 보고와 길 안내가 한 번씩 보인다',async({page})=>{
  const g=createGame('knight');
  Object.assign(g.player,{x:846,y:465});
  Object.assign(g.quests,{hunt:'hunt',huntKills:16,huntLoot:16,askedNaru:true});
  g.pinnedQuest='hunt';
  await page.setViewportSize({width:568,height:320});
  await enter(page,g);
  await page.keyboard.press('j');
  const journal=page.locator('#journal-page');
  await expect(journal).toContainText('밤빵');
  await expect(journal).not.toContainText(/잠든 개|프롤로그|돌아가/);
  await expect(journal.locator('.current')).toContainText('모아에게 순찰 보고');
  await expect(journal.locator('.journal-route')).toContainText('포석길');
  await expect(journal.locator('.reward')).toBeInViewport({ratio:1});
  await expect(journal.locator('.journal-route')).toBeInViewport({ratio:1});
  await page.locator('#journal-map').click();
  await expect(page.locator('#map-dialog')).toBeVisible();
});

test('411 나루가 말하기 전에는 약도에 빵집과 다리, 수레만 있다',async({page})=>{
  const g=createGame('knight');
  Object.assign(g.quests,{hunt:'hunt',huntKills:16,huntLoot:16});
  await page.setViewportSize({width:320,height:568});
  const image=page.waitForResponse(r=>r.url().endsWith('/bakery-road.webp'));
  await enter(page,g);
  await page.keyboard.press('e');
  await page.locator('#talk-next').click();
  expect((await image).ok()).toBe(true);
  const map=page.locator('#place-text .naru-cloth:visible');
  const stamps=()=>map.locator('[data-stamp]').evaluateAll(tiles=>tiles.map(tile=>tile.dataset.stamp));
  expect(await stamps()).toEqual(['bakery','bridge','cart']);
  for(let n=0;n<4;n++) await page.locator('#talk-next').click();
  expect(await stamps()).toEqual(['bakery','bridge','cart','dog']);
  await expect(map).toBeInViewport({ratio:1});
  await page.locator('#talk-prev').click();
  await expect(map).toHaveCount(0);
});
