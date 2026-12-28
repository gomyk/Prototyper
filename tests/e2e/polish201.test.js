import {test, expect} from '@playwright/test';

async function field(page) {
  await page.goto('/src/guide.html');
}
async function settings(page) {
  await page.goto('/');
  await page.locator('.class-choice').first().click();
  await page.locator('#sound-button').click();
}

test('182 일반 공격 바닥 표시 제거', async ({page}) => {
  await field(page);
  const hp=await page.evaluate(async()=>{
    const {createGame}=await import('/src/state.js');
    const {updateCombat}=await import('/src/combat.js');
    const game=createGame('knight'),m=game.monsters.find(m=>m.kind==='wolf');
    game.monsters=[m];
    Object.assign(game.player,{x:m.x,y:m.y+12});
    m.threat.player=10;
    const start=game.player.health;
    updateCombat(game,.02);
    if(!m.windup)return 0;
    updateCombat(game,.5);
    return start-game.player.health;
  });
  expect(hp).toBeGreaterThan(0);
});

test('183 주문 범위와 거리 판정 표시 정리', async ({page}) => {
  await field(page);
  const hints=await page.evaluate(async()=>{
    const spells=await import('/src/enemy-spells.js');
    return [typeof spells.drawWarning, spells.INCANTATIONS.frost.hint, spells.INCANTATIONS.crack.hint];
  });
  expect(hints[0]).toBe('undefined');
  expect(hints.join('')).not.toMatch(/고리|푸른 원/);
});

test('184 도감과 실제 회피 안내 일치', async ({page}) => {
  await field(page);
  await page.locator('#field').click();
  await expect(page.locator('#pack')).toContainText('처음 서 있던 자리');
  await expect(page.locator('#spell-diagram')).toHaveCount(0);
});

test('185 모바일 시전명과 남은 시간', async ({page}) => {
  await field(page);
  const text=await page.evaluate(async()=>{
    const {drawIncantation,INCANTATIONS}=await import('/src/enemy-spells.js');
    const ctx=document.createElement('canvas').getContext('2d');
    let result;
    ctx.fillText=t=>result=[t,ctx.font,ctx.getTransform().a];
    drawIncantation(ctx,{...INCANTATIONS.frost,remaining:.01},30,30,.6);
    return result;
  });
  expect(text[0]).toContain('0.1초');
  expect(text[1]).toContain('13px');
  expect(text[2]).toBeGreaterThan(1.6);
});
