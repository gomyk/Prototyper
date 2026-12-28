import {test,expect} from '@playwright/test';
import {createGame,snapshot,SAVE_KEY} from '../../src/state.js';
import {PLACES} from '../../src/world.js';

async function visit(page,id='caretaker',quests={hunt:'hunt'},level=1){
  const game=createGame('hunter');
  Object.assign(game.quests,quests);
  game.player.level=level;
  if(id!=='caretaker')Object.assign(game.player,{x:PLACES[id].x+30,y:PLACES[id].y+8});
  await page.addInitScript(([key,data])=>localStorage.setItem(key,data),[SAVE_KEY,JSON.stringify(snapshot(game))]);
  await page.goto('/');
  await expect(page.locator('#world')).toBeFocused({timeout:50000});
}
test('246 대화 확대 중 이동 정지와 카메라 복귀',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await visit(page);
  const world=page.locator('#world');
  const zoom=async()=>Number((await world.getAttribute('data-camera')).split(',')[2]);
  const base=await zoom();
  const x=await world.getAttribute('data-position-x');
  await page.keyboard.press('e');
  await expect(page.locator('#game-hud')).toBeHidden();
  await page.keyboard.down('d');
  await expect.poll(zoom).toBeGreaterThan(base+.1);
  await page.keyboard.up('d');
  await expect(world).toHaveAttribute('data-position-x',x);
  await page.keyboard.press('Escape');
  await expect.poll(zoom).toBeCloseTo(base);
  await expect(page.locator('#game-hud')).toBeVisible();
});
test('247 한 쪽씩 대화하고 전체를 다시 읽어도 수락하지 않는다',async({page})=>{
  await visit(page);
  await page.keyboard.press('e');
  const line=page.locator('#place-text');
  await expect(line.locator(".npc-speaker:visible")).toHaveText("모아");
  await expect(page.locator('#talk-count')).toHaveText('1 / 5');
  await page.locator('#talk-next').click();
  await expect(line.locator('.hero-speaker:visible')).toHaveText('나');
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#talk-count')).toHaveText('1 / 5');
  await page.locator('#talk-all').click();
  await expect(line.locator('span:visible')).toHaveCount(5);
  await expect(page.locator('[data-place-action=accept-well]')).toBeVisible();
});

test('248 두 가지 의뢰를 번갈아 읽어도 수락하지 않는다',async({page})=>{
  await visit(page,'caretaker',{hunt:'done'});
  await page.keyboard.press('e');
  for(const id of ['accept-well','provision-accept']){
    const tab=page.locator('[data-preview="'+id+'"]');
    await tab.click();
    await expect(tab).toHaveAttribute('aria-pressed','true');
    await expect(page.locator('#place-actions button').first()).toHaveAttribute('data-place-action',id);
    const q=await page.evaluate(key=>JSON.parse(localStorage[key]).quests,SAVE_KEY);
    expect([q.well,q.provisionStage]).toEqual(['available','offer']);
  }
});

test('249 첫 방문 이전 대사로 돌아가 이어 읽기', async({page})=>{
  await page.goto('/?profile=level1-265');
  await page.getByRole('button',{name:'사냥꾼',exact:true}).click();
  const next=page.locator('#arrival-next');
  await expect(next).toBeVisible();
  for(let i=0;i<2;i++){await page.waitForTimeout(300);await next.click();}
  await page.waitForTimeout(300);
  await page.locator('#arrival-prev').click();
  await page.reload();
  await expect(page.locator('#arrival-page')).toHaveText('2 / 10');
});
