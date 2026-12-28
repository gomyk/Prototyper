import {test,expect} from '@playwright/test';
import {createGame,snapshot,SAVE_KEY} from '../../src/state.js';
import {PLACES} from '../../src/world.js';

async function visit(page,site,quests){
  const g=createGame('knight');
  Object.assign(g.player,{x:PLACES[site].x,y:PLACES[site].y+41});
  Object.assign(g.quests,quests);
  await page.addInitScript(([key,data])=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,data);
  },[SAVE_KEY,JSON.stringify(snapshot(g))]);
  await page.goto('/');
  await expect(page.locator('#world')).toBeFocused();
  await page.keyboard.press('e');
}

for(const [stage,action,n] of [['inspect','inspect-well',2],['repair','repair-well',1]]){
  test('289 손잡이 '+stage+' 자막과 효과음',async({page})=>{
    await page.setViewportSize({width:320,height:568});
    await page.emulateMedia({reducedMotion:'reduce'});
    await visit(page,'well',{well:stage});
    await page.evaluate(()=>{
      window.noises=[];
      const el=document.querySelector('#world');
      new MutationObserver(records=>{
        for(const change of records.slice(1))window.noises.push(change.oldValue);
        window.noises.push(el.dataset.lastSound);
      }).observe(el,{attributeOldValue:true,attributeFilter:['data-last-sound']});
    });
    await page.locator('[data-place-action='+action+']').click();
    const captions=page.locator('#toast .well-click');
    await expect(captions).toHaveCount(n);
    await expect(captions.first()).toHaveCSS('animation-name','none');
    await expect.poll(()=>page.evaluate(()=>window.noises),{timeout:6000}).toEqual(
      n===2?['well-pin','well-echo']:['well-pin','quest-complete']);
    await expect(page.locator('#world')).toHaveAttribute('data-well-state',n===2?'workshop':'restored');
    await expect(page.locator('#toast')).toBeInViewport({ratio:1});
  });
}

test('291 장부를 넘기고 돌아가면 작은 자국 두 개만 다시 가려진다',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await visit(page,'workshop',{hunt:'done',well:'restored',provisionStage:'active'});
  const drawing=page.locator('#place-text .ledger-prints:visible');
  const action=page.locator("[data-place-action=provision-inspect]");
  await expect(action).toBeInViewport({ratio:1});
  await expect(drawing).toHaveAccessibleName(/부스러기/);
  await expect(drawing.locator('g')).toHaveCount(4);
  await page.locator('#talk-next').click();
  await expect(drawing.locator('g')).toHaveCount(6);
  await expect(drawing).toHaveAccessibleName(/작은 앞발/);
  await page.setViewportSize({width:568,height:320});
  await expect(drawing).toBeInViewport({ratio:1});
  await expect(action).toBeInViewport({ratio:1});
  await page.locator('#talk-prev').click();
  await expect(drawing.locator('g')).toHaveCount(4);
  await page.locator('#talk-all').click();
  await expect(drawing).toHaveCount(2);
  await page.locator('[data-place-action=provision-inspect]').click();
  await expect(page.locator('#place-dialog')).toBeHidden();
  await expect(page.locator('#quest-list')).toContainText('모아');
});
