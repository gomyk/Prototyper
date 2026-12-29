import { expect,test } from '@playwright/test';
import { createGame,SAVE_KEY,snapshot } from '../../src/state.js';

async function enter(page,open=false,position={x:292,y:296}) {
  const game=createGame('hunter');
  Object.assign(game.player,position,{level:5});
  Object.assign(game.quests,{hunt:'done',provisionIndex:8,restore:open?'restored':'trace',forest:'enter'});
  await page.addInitScript(([key,g])=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(g));
  },[SAVE_KEY,snapshot(game)]);
  await page.goto('/');
  await expect(page.locator('#world')).toBeFocused();
}

async function walk(page,key,axis,goal) {
  await page.keyboard.down(key);
  try {
    await page.waitForFunction(([axis,goal,sign])=>
      (Number(document.querySelector('#world').getAttribute('data-position-'+axis))-goal)*sign>=0,
      [axis,goal,['w','a'].includes(key)?-1:1],{timeout:6700});
  } finally {await page.keyboard.up(key)}
}

for (const viewport of [{width:1280,height:800},{width:320,height:568}]) {
  test.describe('방울다리 '+viewport.width,()=>{
    test.use({viewport,hasTouch:viewport.width===320,isMobile:viewport.width===320});
    test('복원 전에는 끊긴 다리를 보여 주고 지붕과 하천을 막는다',async({page})=>{
      await enter(page);
      await walk(page,'w','y',44);
      const world=page.locator('#world');
      expect(+await world.getAttribute('data-position-y')).toBeGreaterThanOrEqual(38);
      const [,top,zoom]=(await world.getAttribute('data-camera')).split(',').map(Number);
      expect((-110-top)*zoom).toBeGreaterThan(30);
      await page.keyboard.down('a');
      await page.waitForTimeout(380);
      await page.keyboard.up('a');
      expect(+await world.getAttribute('data-position-x')).toBeGreaterThanOrEqual(261);
    });
    test('복원 후에는 다리를 걸어서 솔을 만나고 지도와 마을에 돌아온다',async({page})=>{
      await enter(page,true);
      await walk(page,'w','y',-94);
      await expect(page.locator('#interaction-hint')).toContainText('솔');
      await expect(page.locator('#quest-list')).toContainText('다리 오른쪽');
      await page.locator('#map-toggle').click();
      await expect(page.locator('#map-dialog')).toBeVisible();
      expect(await page.locator('#map-title').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBeTruthy();
      const zoom=page.getByRole('button',{name:'주변 확대'});
      await expect(zoom).toBeInViewport({ratio:1});
      await zoom.click();
      await expect(page.locator('#large-map')).toHaveAttribute('data-detail','true');
      await expect(page.locator('#map-scale')).toHaveText('내 주변 지도');
      await page.getByRole('button',{name:'전체 보기'}).click();
      await expect(page.locator('#large-map')).toHaveAttribute('data-detail','false');
      await page.keyboard.press('Escape');
      await walk(page,'s','y',282);
      await expect(page.locator('#region')).toHaveText('우물가 마을');
      await page.reload();
      await expect(page.locator('#world')).toBeFocused();
      expect(+await page.locator('#world').getAttribute('data-position-y')).toBeGreaterThan(245);
    });
  });
}
test('동쪽 흰꽃나무 아랫길을 정예 구역 밖에서 양방향 통과한다',async({page})=>{
  await enter(page,false,{x:1385,y:583});
  await walk(page,'d','x',1620);
  await expect(page.locator('#region')).toContainText('동쪽 샘터');
  await walk(page,'a','x',1400);
  await expect(page.locator('#region')).toContainText('들판');
});


for (const [width,height] of [[320,568],[360,760]]) {
  test.describe('회전하는 지도 '+width,()=>{
    test.use({viewport:{width,height},hasTouch:true,isMobile:true});
    test('가로로 돌린 뒤에도 지도와 조작부가 완전히 보이고 닫은 뒤 이동한다',async({page})=>{
      await enter(page,true,{x:292,y:-65});
      await page.locator('#map-toggle').tap();
      const zoom=page.locator('#map-zoom');
      const before=await zoom.boundingBox();
      await zoom.tap();
      await expect(page.locator('#map-scale')).toHaveText('내 주변 지도');
      expect(await zoom.boundingBox()).toEqual(before);
      await page.setViewportSize({width:height,height:width});
      await expect(page.locator('#large-map')).toHaveAttribute('data-detail','true');
      for (const id of ['large-map','map-zoom','map-journal','map-title','close-map']) {
        await expect(page.locator('#'+id)).toBeInViewport({ratio:1});
      }
      await page.locator('#map-zoom').tap();
      await expect(page.locator('#map-scale')).toHaveText('전체 지도');
      await page.locator('#close-map').tap();
      await page.setViewportSize({width,height});
      await walk(page,'s','y',125);
      await expect(page.locator('#region')).toHaveText('우물가 마을');
    });
  });
}


test('계단 위 지명이 솔과 겹치지 않고 다리 가운데서 우회 지시가 사라진다',async({page})=>{
  await page.setViewportSize({width:1280,height:800});
  await enter(page,true,{x:287,y:200});
  await expect.poll(async()=>page.locator('#zone').evaluate(el=>el.getBoundingClientRect().right)).toBeLessThan(620);
  await walk(page,'w','y',-42);
  await expect(page.locator('#quest-list')).toContainText('솔');
  await expect(page.locator('#quest-list')).not.toContainText('장애물');
  await walk(page,'w','y',-95);
  await expect(page.locator('#interaction-hint')).toContainText('솔');
});


test('물가 모래길은 동서로 왕복하고 북쪽 샘 안으로 들어가지 않는다',async({page})=>{
  await enter(page,true,{x:2028,y:630});
  await walk(page,'d','x',2091);
  const world=page.locator('#world');
  await page.keyboard.down('w');
  await page.waitForTimeout(260);
  await page.keyboard.up('w');
  expect(+await world.getAttribute('data-position-y')).toBeGreaterThanOrEqual(627);
  await walk(page,'a','x',2030);
});
