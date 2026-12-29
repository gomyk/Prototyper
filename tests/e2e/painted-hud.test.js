import {test,expect} from '@playwright/test';
import {createGame,SAVE_KEY,snapshot} from '../../src/state.js';

test.use({viewport:{width:568,height:320},hasTouch:true,isMobile:true});
test('가로에서 잠긴 기술을 누르면 그 기술의 원화와 설명만 열린다',async({page})=>{
  const game=createGame('knight');
  await page.addInitScript(([key,data])=>localStorage.setItem(key,data),[SAVE_KEY,JSON.stringify(snapshot(game))]);
  await page.goto('/');
  await expect(page.locator('#world')).toBeFocused();
  await expect(page.locator('#skill-icon')).toHaveAttribute('data-painted','true');
  await expect(page.locator('#attack-button canvas')).toHaveAttribute('data-painted','true');
  for(const id of ['skill','skill-two']){
    const slot=page.locator('#'+id+'-button');
    const name=await slot.locator('.slot-name').innerText();
    await slot.tap();
    await expect(page.locator('#skills-dialog')).toBeVisible();
    await page.waitForTimeout(350);
    await expect(page.locator('#chosen-name')).toContainText(name);
    const drawn=await page.locator('#chosen-icon').evaluate(canvas=>{
      const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
      return canvas.dataset.painted==='true' && pixels.filter((v,i)=>i%4===3&&v===255).length>10000;
    });
    expect(drawn).toBe(true);
    await page.keyboard.press('Escape');
  }
});

test('373 작은 화면에서 음향 상태와 취소 그림을 구별하고 회전 후에도 누를 수 있다',async({page})=>{
  const game=createGame('rogue');
  await page.addInitScript(([key,data])=>localStorage.setItem(key,data),[SAVE_KEY,JSON.stringify(snapshot(game))]);
  await page.goto('/');
  await expect(page.locator('#world')).toBeFocused();
  const sound=page.locator('#sound-button');
  await expect(sound.locator('canvas')).toHaveAttribute('data-painted','true');
  await expect(page.locator('#cancel-icon')).toHaveAttribute('data-painted','true');
  await expect(page.locator('#cancel-action i')).toBeHidden();
  for(const [width,height,muted] of [[568,320,true],[320,568,false]]){
    await page.setViewportSize({width,height});
    await sound.tap();
    const dialog=page.locator("#sound-dialog");
    await expect(dialog).toBeVisible();
    expect(await dialog.evaluate(d=>d.scrollHeight-d.clientHeight)).toBe(0);
    expect((await page.locator("#close-sound").boundingBox()).height).toBeGreaterThanOrEqual(44);
    await page.locator('#sound-mute').setChecked(muted);
    await page.locator('#close-sound').tap();
    await expect(sound).toHaveText(muted?'음소거':'음향');
    await expect(page.locator('#world')).toBeFocused();
    const sizes=await page.locator('.quick-menu canvas').evaluateAll(cs=>cs.map(c=>c.getBoundingClientRect().width));
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(26);
  }
});

test('377 도구 그림이 늦어도 일지 지도 버튼은 움직이지 않는다',async({page})=>{
  const game=createGame('knight');
  game.quests.hunt='hunt';
  await page.addInitScript(([key,data])=>localStorage.setItem(key,data),[SAVE_KEY,JSON.stringify(snapshot(game))]);
  let release;
  const held=new Promise(resolve=>{release=resolve});
  await page.route('**/field-tools.webp',async route=>{
    await held;
    await route.continue();
  });
  try{
    await page.goto('/',{waitUntil:'domcontentloaded'});
    await expect(page.locator('#world')).toBeFocused();
    await expect(page.locator('#cancel-action i')).toBeVisible();
    await page.locator('#journal-toggle').tap();
    const map=page.locator('#journal-map');
    await expect(map).toBeVisible();
    const before=await map.boundingBox();
    release();
    await expect(page.locator('#journal-compass')).toHaveAttribute('data-painted','true');
    await expect(page.locator('.journal-seal')).toHaveAttribute('data-painted','true');
    expect(await map.boundingBox()).toEqual(before);
    await map.tap();
    await expect(page.locator('#map-dialog')).toBeVisible();
  }finally{release()}
});
