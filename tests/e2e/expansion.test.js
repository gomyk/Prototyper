import { expect, test } from '@playwright/test';
import { grantGear } from '../../src/items.js';
import { createGame, SAVE_KEY, snapshot } from '../../src/state.js';

async function load(page, game) {
  await page.addInitScript(({ key, data }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(data));
  }, { key: SAVE_KEY, data: snapshot(game) });
  await page.goto('/');
  await expect(page.locator('#world')).toBeFocused();
}

function setCampaign(game, fields) {
  Object.assign(game.quests, { hunt: 'done', provisionIndex: 8, ...fields });
}

async function saved(page, property) {
  return page.evaluate(({ key, property }) => JSON.parse(localStorage.getItem(key))?.quests[property], { key: SAVE_KEY, property });
}

test('124 샘터에서 담비를 쓰러뜨린 뒤 씨앗을 조사하며 재접속 후에도 남는다', async ({ page }) => {
  const game = createGame('knight');
  setCampaign(game, { restore: 'hunt',echoCount:7 });
  Object.assign(game.player, { level: 4, x: 1896, y: 527 });
  game.monsters.find(enemy => enemy.id === 'echo').health = 1;
  await load(page, game);
  await expect(page.locator('#target-info')).toHaveText(/Lv\. 4 빛실 담비/);
  await page.keyboard.press('f');
  await expect(page.locator('#interaction-hint')).toHaveAccessibleName('빛실 씨앗 조사');
  await page.keyboard.press('e');
  await expect.poll(() => saved(page, 'restore')).toBe('seed');
  await page.reload();
  await expect(page.locator('#world')).toBeFocused();
  await page.keyboard.press('b');
  await expect(page.locator('#echo-pocket')).toBeVisible();
  await expect(page.locator('#use-echo-seed')).toBeDisabled();
  await expect(page.locator('#echo-pocket-note')).toHaveText(/광장 우물 가까이/);
});

test('124 우물 물길에 씨앗을 심어 레벨 5와 색을 되찾고 보상은 한 번 지급된다', async ({ page }) => {
  const game = createGame('knight');
  setCampaign(game, { restore: 'seed' });
  Object.assign(game.player, { level: 4, x: 300, y: 563 });
  await load(page, game);
  await page.keyboard.press('b');
  await expect(page.locator('#use-echo-seed')).toBeEnabled();
  await page.locator('#use-echo-seed').click();
  await expect(page.locator('#level-info')).toHaveText('Lv. 5');
  await expect(page.locator('#story-result-title')).toHaveText('우물가에 돌아온 빛');
  await expect.poll(() => saved(page, 'restore')).toBe('restored');
  await page.keyboard.press('b');
  await expect(page.locator('#echo-pocket')).toBeHidden();
  await expect(page.getByRole('button', { name: /우물빛 어깨덮개/ })).toHaveCount(1);
  await page.reload();
  await expect(page.locator('#quest-list [data-quest="forest"]')).toHaveClass(/tracked/);
  await page.keyboard.press('m');
  await expect(page.getByRole('dialog', { name: /여덟 물길의 땅/ })).toBeVisible();
});

test.describe('320px 겹빛 숲', () => {
  test.use({ viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true });
  test('124 실제 스틱으로 북쪽 숲에 들어가 두 번째 기술을 같은 화면에서 쓴다', async ({ page }) => {
    const game = createGame('knight');
    setCampaign(game, { restore: 'restored' });
    Object.assign(game.player, { level: 5, x: 292, y: 59 });
    await load(page, game);
    const stick = page.getByRole('group', { name: '이동 스틱' });
    const box = await stick.boundingBox();
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
    try {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - 34, id: 1 }] });
      await expect.poll(async () => Number(await page.locator('#world').getAttribute('data-position-y'))).toBeLessThan(-74);
    } finally {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
    await expect(page.locator('#region')).toHaveText('겹빛 숲');
    await expect(page.locator('#zone-level')).toHaveText('Lv. 5–6');
    await page.locator('#interaction-hint').tap();
    await page.getByRole('button', { name: '숲의 의뢰 받고 두 번째 기술 배우기' }).tap();
    await expect(page.locator('#level-info')).toHaveText('Lv. 6');
    const skill = page.getByRole('button', { name: /돌버팀/ });
    await expect(skill).toBeInViewport({ ratio: 1 });
    await skill.tap();
    await expect(page.locator('#skill-two-clock')).toBeVisible();
    await expect.poll(() => saved(page, 'secondSkill')).toBe(true);
  });
});

test('124 가방에 레벨 제한과 획득처·색·아이콘을 함께 표시한다', async ({ page }) => {
  const game = createGame('knight');
  setCampaign(game, { restore: 'restored', forest: 'scout' });
  game.player.level = 7;
  for (const gear of ['spring-bracers', 'moss-grips', 'keeper-shell']) grantGear(game.player, gear);
  await load(page, game);
  await page.keyboard.press('b');
  for (const [name, description, color] of [
    ['샘터 가죽 손목띠', '일반 · 필요 레벨 2 · 동쪽 샘터 일반 적 · 18%', 'rgb(199, 200, 206)'],
    ['이끼실 장갑', '희귀 · 필요 레벨 5 · 겹빛 숲 일반 적 · 18%', 'rgb(140, 219, 136)'],
    ['그늘뿔 수호갑', '전승 · 필요 레벨 8 · 그늘뿔 수호수 · 32%', 'rgb(137, 187, 255)'],
  ]) {
    const cell = page.getByRole('button', { name: new RegExp(name) });
    await cell.click();
    await expect(page.locator('#item-grade')).toHaveText(description);
    await expect(page.locator('#item-title')).toHaveCSS('color', color);
    expect(await cell.locator('canvas').evaluate(canvas => {
      const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
      return data.some((byte, index) => index % 4 === 3 && byte > 0);
    })).toBe(true);
  }
  await expect(page.locator('#bag-gear-action')).toBeDisabled();
});


test('146 장비와 재료 아홉 종은 흑백과 컬러에서 윤곽이 일치한다',async({page})=>{
  await load(page,createGame('knight'));
  const results=await page.evaluate(async()=>{
    const imgs=await Promise.all(['gray','restored'].map(async phase=>{
      const image=new Image();
      image.src='/src/art/trail-'+phase+'.png';
      await image.decode();
      const ctx=document.createElement('canvas').getContext('2d');
      ctx.canvas.width=ctx.canvas.height=288;
      ctx.drawImage(image,0,0);
      return ctx;
    }));
    return Array.from({length:9},(_,i)=>{
      const [a,b]=imgs.map(ctx=>ctx.getImageData((i%3)*96,Math.floor(i/3)*96,96,96).data);
      let count=0,diff=0,chromatic=0,gray=0;
      for(let j=0;j<a.length;j+=4){
        if(a[j+3]!==b[j+3])diff++;
        if(a[j+3]<180)continue;
        count++;
        if(Math.abs(b[j]-b[j+2])>10)chromatic++;
        if(Math.abs(a[j]-a[j+2])>1)gray++;
      }
      return {count,chromatic,diff,gray};
    });
  });
  for(const sprite of results){
    expect(sprite.count).toBeGreaterThan(1350);
    expect(sprite.chromatic).toBeGreaterThan(400);
    expect(sprite.diff+sprite.gray).toBe(0);
  }
});

test('146 시체 옆 희귀 아이콘 가장자리를 누르면 그 장비를 얻는다',async({page})=>{
  const game=createGame('hunter');
  Object.assign(game.player,{level:6,x:292,y:-291});
  setCampaign(game,{restore:'restored',forest:'scout'});
  game.drops.push({x:325,y:-291,id:'forest-hare-1',kind:'moss',coins:3,gear:'moss-grips',lifetime:60});
  await load(page,game);
  const target=await page.locator('#world').evaluate(el=>{
    const [x,y,z]=el.dataset.camera.split(',').map(Number);
    const rect=el.getBoundingClientRect();
    return {x:rect.left+(360-x)*z,y:rect.top+(-304-y)*z};
  });
  await page.mouse.click(target.x,target.y);
  await page.keyboard.press('b');
  await expect(page.locator('#bag-grid canvas[data-trail-item=moss-grips]')).toBeVisible();
  await expect(page.locator('#bag-grid canvas[data-trail-item=moss-fiber]')).toBeVisible();
});

import {PLACES} from '../../src/world.js';
for(const [step,site,detail,next] of [
  [0,'mill','꼬리가 끼었구나','난파선의 뱃머리'],
  [1,'skiff','물에선 왜 멀쩡했지','흰꽃나무'],
  [2,'spring','늦게 따라 움직이는','담비 잔상'],
]){
  test('365 나루가 만난 담비의 길 '+site+' 조사 전후 저장',async({page})=>{
    await page.setViewportSize({width:320,height:568});
    const game=createGame('hunter');
    Object.assign(game.player,{x:PLACES[site].x,y:PLACES[site].y+36,level:4});
    setCampaign(game,{well:'restored',restore:'trace',traceStep:step});
    game.pinnedQuest='restore';
    await load(page,game);
    await page.keyboard.press('e');
    const action=page.locator('[data-place-action="exp-trace"]');
    await expect(action).toBeInViewport({ratio:.98,timeout:5000});
    await page.locator('#talk-next').click();
    if(site==='spring')await page.locator('#talk-next').click();
    await expect(page.locator('#place-text span:visible')).toContainText(detail,{timeout:4000});
    await page.keyboard.press('Escape');
    expect(await saved(page,'traceStep')).toBe(step);
    expect(await saved(page,'restore')).toBe('trace');
    await page.setViewportSize({width:568,height:320});
    await page.keyboard.press('e');
    await expect(action).toBeInViewport({ratio:.98,timeout:5000});
    await action.click();
    await expect(page.locator('#quest-list')).toContainText(next,{timeout:5000});
    await page.reload();
    await expect(page.locator('#world')).toBeFocused();
    expect(await saved(page,'restore')).toBe(step===2?'hunt':'trace');
    expect(await saved(page,'traceStep')).toBe(Math.min(2,step+1));
  });
}
