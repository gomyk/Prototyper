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
