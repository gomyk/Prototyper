import {test,expect} from '@playwright/test';
import {createGame,snapshot,SAVE_KEY} from '../../src/state.js';
import {PLACES} from '../../src/world.js';

async function visit(page,site,quests){
  const g=createGame('knight');
  if(quests.forest)g.player.level=10;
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

const forest={hunt:'done',well:'restored',restore:'restored',provisionIndex:8,
  forest:'inspect',secondSkill:true,mantleClaimed:true};

test('292 시계탑의 탁본을 뜨면 세 자국이 마을 기록에 남는다',async({page})=>{
  await page.setViewportSize({width:568,height:320});
  await visit(page,'tower',forest);
  const drawing=page.locator('#place-text .rubbing:visible');
  await expect(drawing).toHaveCount(0);
  await page.locator('#talk-next').click();
  await expect(drawing.locator('.cut')).toHaveCount(1);
  await expect(drawing).toHaveAccessibleName(/집 여덟 채/);
  await expect(drawing.locator('.house-mark')).toHaveCount(8);
  const action=page.locator('[data-place-action=exp-tower]');
  await expect(action).toBeInViewport({ratio:1});
  await page.locator('#talk-next').click();
  await expect(drawing.locator('.cut')).toHaveCount(3);
  await page.setViewportSize({width:320,height:568});
  await expect(action).toBeInViewport({ratio:1});
  await action.click();
  await page.locator('#journal-toggle').click();
  await page.locator('#toggle-memory').click();
  await expect(page.locator('#memory-pages .rubbing .cut')).toHaveCount(3);
});

test('293 탁본과 같은 자국이 갈라진 나무 안쪽에 남아 있다',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await visit(page,'graytree',{...forest,towerRead:true});
  const cuts=page.locator('#place-text .rubbing:visible .cut');
  const shape=()=>cuts.evaluateAll(nodes=>nodes.map(c=>c.getAttribute('d')));
  await expect(cuts).toHaveCount(3);
  const paper=await shape();
  await page.locator('#talk-next').click();
  await page.locator('#talk-next').click();
  await expect(page.locator('#place-text .rubbing:visible')).toHaveAccessibleName(/나이테/);
  expect(await shape()).toEqual(paper);
  const action=page.locator('[data-place-action=exp-tree]');
  await expect(action).toBeInViewport({ratio:1});
  await page.setViewportSize({width:568,height:320});
  await expect(action).toBeInViewport({ratio:1});
  await action.click();
  await expect(page.locator('#quest-list')).toContainText('솔');
});

test('294 나루가 읽어 주는 마지막 쪽에서만 이름이 드러난다',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await visit(page,'caretaker',{...forest,forest:'done',towerRead:true});
  const sheet=page.locator('#place-text .household-list:visible');
  const next=page.locator('#talk-next');
  const read=()=>page.evaluate(key=>!!JSON.parse(localStorage.getItem(key)).quests.homecomingRead,SAVE_KEY);
  for(let i=1;i<8;i++)await next.click();
  await expect(sheet.locator('.house')).toHaveCount(8);
  await expect(sheet.locator('.signature')).toHaveCount(0);
  await next.click();
  await expect(sheet).toHaveAccessibleName(/눌린 종이/);
  expect(await read()).toBe(false);
  await page.setViewportSize({width:568,height:320});
  await next.click();
  await expect(sheet).toHaveAccessibleName(/나루 두 글자/);
  await expect(sheet).toBeInViewport({ratio:1});
  await expect(sheet.locator('.signature')).toHaveCount(1);
  expect(await read()).toBe(true);
  await page.locator('#talk-prev').click();
  await expect(sheet.locator('.signature')).toHaveCount(0);
  await page.locator('#close-dialog').click();
  await page.setViewportSize({width:844,height:320});
  await expect(page.locator("#skill-keys button:visible")).toHaveCount(5);
  await page.locator("#journal-toggle").click({trial:true});
  await page.setViewportSize({width:568,height:320});
  await page.locator('#journal-toggle').click();
  await page.locator('#toggle-memory').click();
  await expect(page.locator('#memory-pages .signature')).toHaveCount(1);
});

for(const ask of [true,false])test('363 순찰 뒤 모아의 밤빵 이야기 '+(ask?'질문함':'건너뜀'),async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await visit(page,'caretaker',{hunt:'hunt',huntKills:16,huntLoot:16,askedNaru:ask});
  const receipt=page.locator('#place-receipt');
  await expect(page.locator('[data-place-action=finish-hunt]')).toBeEnabled();
  await page.locator('[data-place-action=finish-hunt]').click();
  await expect(receipt).toContainText('동전 +12');
  await expect(page.locator('#place-text span:visible')).toContainText(ask?'밤을 주겠대요':'소매');
  await page.locator('#talk-all').click();
  await expect(page.locator('#place-text')).toContainText('줄자');
  await expect(page.locator('#place-text').getByText(/없어서 못 먹죠/)).toHaveCount(ask?1:0);
  await page.locator('#close-dialog').click();
  await page.reload();
  await expect(page.locator('#world')).toBeFocused();
  await page.keyboard.press('e');
  await expect(page.locator('[data-place-action=finish-hunt]')).toHaveCount(0);
});

test('363 우물과 장부를 함께 의뢰할 때 두 선택지가 모두 보인다',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await visit(page,'caretaker',{hunt:'done'});
  for(const size of [{width:320,height:568},{width:568,height:320}]){
    await page.setViewportSize(size);
    await page.locator('[data-preview=accept-well]').click();
    for(const id of ['accept-well','provision-accept']){
      await expect(page.locator('[data-place-action='+id+']')).toBeInViewport({ratio:.99,timeout:4000});
    }
  }
});

test('365 나루와 밤빵을 나눈 뒤 귀환 마지막 쪽과 이름을 저장한다',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await visit(page,'caretaker',{...forest,forest:'done',towerRead:true,askedNaru:true});
  const next=page.locator('#talk-next');
  await next.click();
  await expect(page.locator('#place-text span:visible')).toContainText('밤이 더 많은 쪽');
  const read=()=>page.evaluate(k=>Boolean(JSON.parse(localStorage[k]).quests.homecomingRead),SAVE_KEY);
  for(let i=2;i<=8;i++)await next.click();
  await expect(page.locator('.household-list:visible .signature')).toHaveCount(0);
  expect(await read()).toBe(false);
  await page.setViewportSize({width:568,height:320});
  await next.click();
  await expect(page.locator('.household-list:visible .signature')).toHaveCount(1);
  await expect.poll(read).toBe(true);
  await page.reload();
  await expect(page.locator('#world')).toBeFocused();
  await page.keyboard.press('j');
  await page.locator('#toggle-memory').click();
  await expect(page.locator('#memory-pages .signature')).toHaveCount(1);
});

test('389 우물에서 전체 읽기 중 회전해도 지붕과 발끝, 수리 버튼을 함께 본다',async({page})=>{
  await page.setViewportSize({width:568,height:320});
  await page.emulateMedia({reducedMotion:'reduce'});
  await visit(page,'well',{well:'repair',hunt:'done'});
  await page.locator('#talk-all').click();
  const button=page.locator('[data-place-action="repair-well"]');
  for(const [width,height] of [[568,320],[320,568]]){
    await page.setViewportSize({width,height});
    await expect(button).toBeInViewport({ratio:1});
    await expect.poll(()=>page.evaluate(()=>{
      const world=document.querySelector('#world');
      const [x,y,z]=world.dataset.camera.split(',').map(Number);
      const box=document.querySelector('#place-dialog').getBoundingClientRect();
      const foot=Number(world.dataset.positionY);
      return (352-y)*z>0 && (foot-y)*z<(innerWidth===320?box.top:innerHeight) &&
        (198-x)*z>0 && (375-x)*z<(innerWidth===320?innerWidth:box.left);
    })).toBe(true);
  }
  await button.click();
  await expect(page.locator('#place-dialog')).toBeHidden();
});

test('397 두 의뢰를 번갈아 읽어도 장부와 고정쇠 위치가 바뀌지 않는다', async ({page})=>{
  await page.setViewportSize({width:320,height:568});
  await visit(page,'workshop',{hunt:'done',well:'workshop',provisionStage:'active'});
  const pin = page.locator('[data-place-action=take-pin]');
  const book = page.locator('[data-place-action=provision-inspect]');
  for(const viewport of [{width:320,height:568},{width:568,height:320},{width:1280,height:800}]) {
    await page.setViewportSize(viewport);
    for(const id of ['take-pin','provision-inspect']) {
      await page.locator('[data-preview='+id+']').click();
      await page.locator('#talk-next').click();
      if(id==='provision-inspect') {
        await expect(page.locator('.ledger-prints:visible')).toBeInViewport({ratio:1});
        const y = (await book.boundingBox()).y;
        await page.locator('#talk-next').click();
        if(viewport.width < 600) expect(Math.abs((await book.boundingBox()).y - y)).toBeLessThan(2);
      }
      await expect(pin).toBeInViewport({ratio:1});
      await expect(book).toBeInViewport({ratio:1});
      expect((await pin.boundingBox()).x).toBeLessThan((await book.boundingBox()).x);
    }
  }
  await expect(book).toHaveAttribute('aria-disabled','false');
  await book.click();
  await expect(page.locator('#place-dialog')).toBeHidden();
  await expect(page.locator('#world')).toHaveAttribute('data-well-state','workshop');
});
