import { test, expect } from '@playwright/test';
import { createGame, SAVE_KEY, snapshot } from '../../src/state.js';
import { PLACES } from '../../src/world.js';
import { provisionQuests } from '../../src/provisions.js';

async function load(page, index=0, full=false) {
  const game=createGame('knight');
  Object.assign(game.quests,{hunt:'done',provisionIndex:index,provisionStage:'report'});
  const {x,y}=PLACES[provisionQuests[index].report];
  Object.assign(game.player,{x,y});
  if (full) {
    game.player.materials = [...Array(16*99).fill('wolf'),'boar'];
    game.player.scraps = game.player.materials.length;
  }
  await page.addInitScript(([key,data])=>{
    if (!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify(data));
  },[SAVE_KEY,snapshot(game)]);
  await page.goto('/');
  await expect(page.locator('#world')).toBeFocused();
}
const state=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),SAVE_KEY);

test('보급 보고에 엉뚱한 인사가 섞이지 않고 같은 대화에서 다음 의뢰를 수락한다',async({page})=>{
  await load(page);
  await page.keyboard.press('e');
  const report=page.locator('[data-place-action="provision-complete"]');
  await expect(report).toBeFocused();
  await expect(page.locator('#place-text')).toHaveText(provisionQuests[0].thanks);
  await expect(page.locator("#place-text .hero-speaker").first()).toHaveText("나");
  await expect(page.locator("#place-text .npc-speaker").first()).toHaveText("나루");
  await expect(page.locator("#place-text .npc-speaker").nth(1)).toHaveText("모아");
  await report.click();
  await page.keyboard.press('e');
  expect((await state(page)).quests.provisionStage).toBe('offer');
  await expect(page.locator('#place-receipt')).toContainText('장갑 획득');
  await expect(page.locator('#place-text')).toHaveText(provisionQuests[1].story);
  const next=page.locator('[data-place-action="provision-accept"]');
  await expect(next).toBeFocused();
  await expect(next).toBeEnabled();
  await page.keyboard.press('e');
  await expect(page.locator('#place-dialog')).not.toBeVisible();
  await page.reload();
  const data=await state(page);
  expect(data.quests.provisionStage).toBe('active');
  expect(data.quests.provisionIndex).toBe(1);
  expect(data.pinnedQuest).toBe('provision');
  await expect(page.locator('#quest-list [data-quest=provision]')).toHaveClass(/tracked/);
});

test.describe('세로 화면 연속 보급',()=>{
  test.use({viewport:{width:320,height:568},hasTouch:true,isMobile:true});
  test('단에게 보고하고 다음 의뢰를 취소해도 보상을 보존하며 중복 수령하지 않는다',async({page})=>{
    await load(page,2);
    await page.locator('#interaction-hint').tap();
    await page.locator('[data-place-action="provision-complete"]').tap();
    const offer=page.locator('[data-place-action="provision-accept"]');
    await expect(offer).toBeInViewport({ratio:1});
    await expect(page.locator('#place-text')).toHaveText(provisionQuests[3].story);
    const xp=(await state(page)).player.xp;
    await page.locator('#place-cancel').tap();
    await page.reload();
    await page.locator('#interaction-hint').tap();
    await expect(offer).toBeVisible();
    await expect(page.locator('[data-place-action="provision-complete"]')).toHaveCount(0);
    expect((await state(page)).player.xp).toBe(xp);
    expect((await state(page)).quests.provisionStage).toBe('offer');
  });
});

test('가방을 정리한 뒤 보고 대화로 돌아오며 보상은 확인 후 받는다', async ({page})=>{
  await load(page,0,true);
  await page.keyboard.press('e');
  const manage=page.getByRole('button',{name:'가방 정리하고 돌아오기'});
  await expect(manage).toHaveAccessibleDescription(/가방 한 칸/);
  await manage.click();
  const bag=page.locator('#bag-dialog');
  await bag.getByRole('button',{name:/칸 · 멧돼지 송곳니/}).click();
  await bag.getByRole('button',{name:'파괴',exact:true}).click();
  await bag.getByRole('button',{name:'파괴 확정'}).click();
  await bag.getByRole('button',{name:'가방 닫기'}).click();
  const report=page.getByRole('button',{name:'장부에 찍힌 발자국 완료'});
  await expect(report).toBeFocused();
  expect((await state(page)).quests.provisionIndex).toBe(0);
  await report.click();
  expect((await state(page)).quests.provisionIndex).toBe(1);
  await expect(page.locator('#place-receipt')).toContainText('장갑 획득');
});
test('보상창에서 장비만 착용하고 E 연타로 후속 의뢰가 수락되지 않는다',async({page})=>{
  await load(page);
  await page.keyboard.press('e');
  await page.locator('[data-place-action="provision-complete"]').click();
  await expect(page.locator('#place-receipt small')).toHaveText(/공격 간격.*→/);
  await page.keyboard.press('ArrowUp');
  const equip=page.locator('#place-receipt button');
  await expect(equip).toBeFocused();
  await expect(equip).toBeEnabled();
  await page.keyboard.press('e');
  await page.keyboard.press('e');
  await expect(equip).toHaveText('착용 중');
  expect((await state(page)).quests.provisionStage).toBe('offer');
  await page.keyboard.press('Escape');
  await page.reload();
  expect((await state(page)).player.gear.hands).toBe('equipped');
  expect((await state(page)).quests.provisionIndex).toBe(1);
});
test.describe('세로 화면 이야기',()=>{
  test.use({viewport:{width:320,height:568},hasTouch:true,isMobile:true});
  test('다른 선택지의 이유를 수락 전 읽고, 진행만 마을 기록에서 다시 본다',async({page})=>{
    const game=createGame('priest');
    await page.addInitScript(([k,g])=>{
      if(!localStorage.getItem(k)) localStorage.setItem(k,JSON.stringify(g));
    },[SAVE_KEY,snapshot(game)]);
    await page.goto('/');
    await expect(page.locator('#world')).toBeFocused();
    await page.locator('#interact-button').tap();
    await expect(page.locator('[data-place-action="accept-well"] .choice-story')).toContainText('오늘 아침부터');
    await page.locator('[data-place-action="accept-hunt"]').tap();
    await page.reload();
    await expect(page.locator('#world')).toBeFocused();
    await page.keyboard.press('j');
    await page.locator('#toggle-memory').tap();
    const pages=page.locator('#memory-pages');
    await expect(pages).toContainText('나루');
    await expect(pages).not.toContainText(/담비|색|신탁|버그|복원/);
    await expect(pages.locator('canvas')).toHaveCount(2);
    await page.locator('#toggle-memory').tap();
    await expect(page.locator('#journal-pages')).toBeVisible();
    await expect(pages).toBeHidden();
  });
});
