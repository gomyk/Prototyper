import {test,expect} from '@playwright/test';
import {ARMOR_SETS} from '../../src/sets.js';
import {createGame,SAVE_KEY,snapshot} from '../../src/state.js';
import {grantGear} from '../../src/items.js';
import {PLACES} from '../../src/world.js';
async function start(page,g){
  await page.addInitScript(([key,data])=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(data));},[SAVE_KEY,snapshot(g)]);
  await page.goto('/');
  await expect(page.locator('#world')).toBeFocused();
}
for(const width of [1280,320])test.describe('도감·장비 '+width,()=>{
  test.use({viewport:{width,height:width===320?568:800},hasTouch:width===320,isMobile:width===320});
  test('일지 도감에서 등급과 복원 상태를 바꾸고 항구를 읽은 뒤 일지로 돌아간다',async({page})=>{
    await start(page,createGame('knight'));
    await page.locator('#journal-toggle').click();
    await page.locator('#open-guide').click();
    const guide=page.frameLocator('#guide-frame');
    await expect(guide.locator('.row')).toHaveCount(38);
    await guide.locator('#grade').selectOption('legendary');
    await expect(guide.locator('#title')).toHaveText('잿불 용각');
    await expect(guide.locator('#pieces button')).toHaveCount(8);
    await guide.locator('#pieces button').first().click();
    await expect(guide.locator('#piece')).toContainText('잿불 용각 장갑');
    await guide.locator('#tint').click();
    expect(await guide.locator('#pieces .icon').first().evaluate(el=>getComputedStyle(el).backgroundImage)).toContain('sets-gray.png');
    await guide.locator('#field').click();
    for(const [key,n] of [['south',10],['east',9],['north',11]]){
      await guide.locator('[data-zone="'+key+'"]').click();
      await expect(guide.locator('#pins button')).toHaveCount(n);
      await expect.poll(()=>guide.locator('#plate').evaluate(a=>a.naturalWidth)).toBeGreaterThan(0);
      await guide.locator('#pins button').last().click();
      await expect(guide.locator('#pack')).toContainText('무리 '+n+' ·');
      expect(await guide.locator('body').evaluate(el=>el.scrollWidth<=innerWidth)).toBe(true);
    }
    await guide.locator('#trails').uncheck();
    await expect(guide.locator('#range-map svg')).toBeHidden();
    await guide.locator('#gear').click();
    await expect(guide.locator('#title')).toHaveText('잿불 용각');
    await guide.locator('#port').click();
    await guide.locator('#map [data-chapter="5"]').click();
    await expect(guide.locator('#chapter')).toContainText('세지 못한 한 사람');
    expect(await guide.locator('body').evaluate(el=>el.scrollWidth<=innerWidth)).toBe(true);
    await guide.locator('#close').click();
    await expect(page.locator('#journal-dialog')).toBeVisible();
    await page.locator('#close-journal').click();
    await expect(page.locator('#world')).toBeFocused();
  });
  test('실제 보유한 두 부위만 장착하고 36칸 가방과 세트 효과를 저장한다',async({page})=>{
    const g=createGame('knight');
    Object.assign(g.quests,{hunt:'done',provisionIndex:8,restore:'restored',forest:'done'});
    g.player.level=9;
    for(const key of ARMOR_SETS[0].pieces.slice(0,2))grantGear(g.player,key);
    await start(page,g);
    await page.locator('#bag-toggle').click();
    await expect(page.locator('#bag-grid .bag-cell')).toHaveCount(36);
    await expect(page.locator('#bag-grid .empty')).toHaveCount(33);
    for(const key of ARMOR_SETS[0].pieces.slice(0,2)){
      const icon=page.locator('#bag-grid canvas[data-set-item="'+key+'"]');
      expect(await icon.evaluate(c=>c.getContext('2d').getImageData(0,0,80,80).data.some((v,i)=>i%4===3&&v>0))).toBe(true);
      await icon.locator('..').click();
      await page.locator('#bag-gear-action').click();
    }
    await expect(page.locator('#item-grade')).toContainText('활성 2부위');
    await page.reload();await expect(page.locator('#world')).toBeFocused();
    await page.locator('#gear-menu-toggle').click();
    await page.locator('[data-gear-slot="hands"]').click();
    await expect(page.locator('#equipment-grade')).toContainText('연잎 정찰대 2/8');
  });
});
test('세 물길의 순서와 재접속 후 첫 잔상 안내',async({page})=>{
  const g=createGame('knight');
  Object.assign(g.quests,{hunt:'done',provisionIndex:8,restore:'trace',traceStep:2});
  Object.assign(g.player,PLACES.spring,{level:4});
  await start(page,g);
  await page.keyboard.press('e');
  await page.getByRole('button',{name:'흰꽃나무 샘에 귀 기울이기'}).click();
  await expect(page.locator('#quest-list')).toContainText('잔상 처치');
  await page.reload();
  await expect(page.locator('#quest-list')).toContainText('0/8');
});
test('세로 화면 시전 중 퀘스트 카드가 접히고 서리 낙인을 첫 기술로 차단한다',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  const g=createGame('hunter');
  const m=g.monsters.find(m=>m.spell==='frost');
  Object.assign(g.player,{x:m.x-44,y:m.y});
  g.quests.hunt='hunt';g.quests.training='learned';
  await start(page,g);
  await expect(page.locator('#world')).toHaveAttribute('data-enemy-cast','서리 낙인');
  await expect(page.locator('#quest-tracker')).toBeHidden();
  await expect(page.locator('#target-state')).toContainText('서리 낙인');
  await page.keyboard.press('1');
  await expect(page.locator('#toast')).toContainText('시전 차단');
  await expect(page.locator('.combat-number[data-outcome=interrupt]')).toHaveText('차단');
  await expect(page.locator('#world')).toHaveAttribute('data-enemy-cast','');
  await expect(page.locator('#quest-tracker .tracked .quest-count').first()).toBeVisible();
});


test('나루의 구조 신호는 틀려도 다시 답하고 수레로 돌아갈 수 있다',async({page})=>{
  const g=createGame('knight');
  Object.assign(g.quests,{hunt:'done',provisionIndex:6,horn:'answer'});
  g.pinnedQuest='horn';
  Object.assign(g.player,PLACES.hornEast);
  await start(page,g);
  await page.keyboard.press('e');
  await page.locator('[data-place-action="horn-wrong"]').click();
  await expect(page.locator('#toast')).toContainText('메아리가 돌아오지 않습니다');
  await page.waitForTimeout(500);
  await page.keyboard.press('e');
  await page.locator('[data-place-action="horn-right"]').click();
  await expect(page.locator('#quest-list')).toContainText('쓰러진 수레에서 답장 확인');
  await page.reload();
  await expect(page.locator('#quest-list')).toContainText('쓰러진 수레에서 답장 확인');
});

for (const width of [320, 1280]) {
  test('서식지 권역마다 마지막으로 선택한 무리를 기억한다 · ' + width, async ({page}) => {
    await page.setViewportSize({width, height: width === 320 ? 568 : 800});
    await page.goto('/src/guide.html#field');
    await page.locator('#pack-list button').first().click();
    await page.locator('[data-zone="north"]').click();
    await page.locator('#pins button').last().click();
    for (const [zone, number] of [['south', 1], ['north', 11]]) {
      await page.locator('[data-zone="' + zone + '"]').click();
      await expect(page.locator('#pins [aria-pressed="true"]')).toHaveText(String(number));
      await expect(page.locator('#pack-list [aria-pressed="true"]')).toHaveAttribute('data-pack', String(number - 1));
      await expect(page.locator('#pack')).toContainText('무리 ' + number + ' ·');
    }
  });
}
