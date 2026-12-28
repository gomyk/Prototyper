import {test,expect} from '@playwright/test';
import {createGame,SAVE_KEY,snapshot} from '../../src/state.js';
import {PLACES} from '../../src/world.js';

async function atSite(page,id,stage){
  const g=createGame('knight');
  g.player.level=6;
  Object.assign(g.quests,{hunt:'done',provisionIndex:5,provisionStage:'active',...stage});
  Object.assign(g.player,PLACES[id]);
  await page.addInitScript(([key,data])=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,data);
  },[SAVE_KEY,JSON.stringify(snapshot(g))]);
  await page.goto('/');
  await expect(page.locator('#world')).toBeFocused();
  await page.keyboard.press('e');
}
test('277 수레에 남긴 발자국과 긴 꼬리가 쪽지와 일지에 이어진다',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await atSite(page,'cart',{});
  const mark=page.locator('#place-text .signal-mark');
  await expect(mark).toBeHidden();
  await page.locator('#talk-next').click();
  await page.locator('#talk-next').click();
  await expect(mark).toHaveAccessibleName(/발자국 둘/);
  await expect(mark).toBeInViewport();
  await page.locator('#talk-prev').click();
  await expect(mark).toBeHidden();
  await page.locator('#talk-all').click();
  await expect(mark).toBeVisible();
  await page.locator('[data-place-action="provision-inspect"]').click();
  await page.keyboard.press('j');
  await page.locator('[data-journal-quest=horn]').click();
  await expect(page.locator('#journal-page .signal-mark')).toHaveAccessibleName(/긴 꼬리/);
});

test('277 가로 수레 답장과 보상이 스크롤 없이 보인다',async({page})=>{
  await page.setViewportSize({width:568,height:320});
  await atSite(page,'cart',{provisionStep:1,horn:'report'});
  await page.locator('#talk-next').click();
  await expect(page.locator('#place-text .signal-mark')).toBeInViewport();
  await expect(page.locator('[data-place-action="horn-finish"]')).toBeInViewport({ratio:1});
  await page.locator('#close-dialog').click();
  await expect(page.locator('#place-dialog')).toBeHidden();
});

test('279 보낸 순서로 울린 뒤 오답을 다시 보낼 수 있다',async({page})=>{
  await page.addInitScript(()=>{
    window.pulls=[];
    new MutationObserver(changes=>{
      for(const change of changes){
        const name=change.target.dataset.lastSound;
        if(name?.startsWith('horn-'))window.pulls.push(name);
      }
    }).observe(document,{subtree:true,attributes:true,attributeFilter:['data-last-sound']});
  });
  await atSite(page,'hornEast',{provisionIndex:6,horn:'answer'});
  await page.locator('[data-place-action=horn-wrong]').click();
  const cord=page.locator('#toast .horn-cord');
  await expect(cord).toHaveAccessibleName('보낸 신호 · 길게, 짧게, 짧게');
  await expect.poll(()=>page.evaluate(()=>window.pulls)).toEqual(['horn-long','horn-short','horn-short']);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.keyboard.press('e');
  await page.locator('[data-place-action=horn-right]').click();
  await expect(cord).toHaveAccessibleName('보낸 신호 · 짧게, 짧게, 길게');
  await expect(cord.locator('i').first()).toHaveCSS('animation-name','none');
  await expect.poll(()=>page.evaluate(()=>window.pulls.slice(3))).toEqual(['horn-short','horn-short','horn-long']);
});

test.describe('가로 터치',()=>{
  test.use({viewport:{width:568,height:320},isMobile:true,hasTouch:true});
  test('279 짧은 가로 화면의 두 신호 선택지가 함께 보인다',async({page})=>{
    await atSite(page,'hornEast',{provisionIndex:6,horn:'answer'});
    for(const answer of ['wrong','right']){
      await expect(page.locator('[data-place-action=horn-'+answer+']')).toBeInViewport({ratio:1});
    }
    await page.locator('[data-place-action=horn-wrong]').tap();
    await expect(page.locator('#toast .horn-cord')).toBeInViewport();
    await expect(page.locator('#quest-tracker')).toBeHidden();
    await expect(page.locator('#quest-tracker')).toBeVisible();
  });
});

test('280 수레에서 간직한 답장은 재접속 뒤에도 원문으로 검색된다',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await atSite(page,'cart',{provisionStep:1,horn:'report'});
  await page.locator('#talk-next').click();
  const note=await page.locator('#place-text .cart-letter').innerText();
  await page.locator('[data-place-action=horn-finish]').click();
  await expect(page.locator('#toast')).toContainText('마을 기록');
  await page.reload();
  await expect(page.locator('#world')).toBeFocused();
  await page.keyboard.press('j');
  await page.locator('#toggle-memory').click();
  await page.locator('#memory-search').fill('내가 늦으면');
  await expect(page.locator('#memory-count')).toHaveText('기록 1건');
  const quote=page.locator('#memory-pages blockquote');
  await expect(quote).toBeVisible();
  expect(note).toContain(await quote.innerText());
  expect(await quote.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
});
