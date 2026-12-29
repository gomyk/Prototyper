import {test,expect} from '@playwright/test';
import {createGame, snapshot, SAVE_KEY, maxMana, maxHealth} from '../../src/state.js';

test.setTimeout(90000);
async function load(page,g){
  await page.addInitScript(([key,data])=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,data);
  },[SAVE_KEY,JSON.stringify(snapshot(g))]);
  await page.goto('/');
  await expect(page.locator('#world')).toHaveAttribute('data-camera',/.+/,{timeout:50000});
}

test('222 기력과 최대 기력 표시',async({page})=>{
  await load(page,createGame('hunter'));
  await expect(page.locator('#mana-meter')).toHaveAccessibleName('기력');
  await expect(page.locator('#mana-number')).toContainText('기력');
  await page.locator('#character-info-toggle').click();
  await expect(page.locator('#sheet-stats')).toContainText('최대 기력');
});

test('223 단에게 첫 수련을 수락해 일지와 저장에 반영',async({page})=>{
  const g=createGame('hunter');
  g.player.level=3;g.quests.training='learned';
  const {PLACES}=await import('../../src/world.js');
  Object.assign(g.player,{x:PLACES.trainer.x+10,y:PLACES.trainer.y});
  await load(page,g);
  await page.keyboard.press('e');
  await page.getByRole('button',{name:/첫 호위 수락/}).click();
  await expect.poll(()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).quests.lesson?.id,SAVE_KEY)).toBe('opener');
  await page.keyboard.press('j');
  await expect(page.locator('#journal-page')).toContainText('매의 일격');
});

for(const mobile of [true,false])test('224 기술서 배치와 재접속 '+(mobile?'터치':'PC'),async({page})=>{
  if(mobile)await page.setViewportSize({width:320,height:640});
  const g=createGame('hunter');
  g.quests.training='learned';g.player.level=6;
  g.player.learned=['opener','breath'];g.player.slots[2]='opener';
  await load(page,g);
  await expect(page.locator('.skill-slot:visible')).toHaveCount(mobile?5:10);
  await page.locator('#skill-book-toggle').click();
  await page.locator('[data-skill-id="breath"]').click();
  await page.locator('[data-bind-slot="7"]').click();
  await page.locator('#close-skills').click();
  await expect(page.locator('[data-index="7"]')).toContainText('고른 숨');
  await page.reload();
  await expect(page.locator('[data-index="7"]')).toBeVisible({timeout:30000});
  if(mobile){
    await page.locator('#skill-page').click();
    await expect(page.locator('[data-index="2"]')).toBeVisible();
  }
});

test('225 가로 화면에서 길 안내를 보며 담비 잔상 집중 사냥',async({browser})=>{
  const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:844,height:390}});
  const g=createGame('knight');
  Object.assign(g.quests,{restore:'hunt',echoCount:0,training:'learned'});
  const m=g.monsters.find(e=>e.kind==='echo'&&e.thread===0);
  Object.assign(g.player,m.home,{level:5});
  g.player.health=maxHealth(g.player);
  await load(p,g);
  const bar=await p.locator('#skill-bar').boundingBox();
  const tracker=await p.locator('#quest-tracker').boundingBox();
  expect(tracker.x+tracker.width<=bar.x || tracker.y+tracker.height<=bar.y).toBeTruthy();
  await p.locator('#auto-button').tap();
  await expect.poll(()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)).quests.echoCount,SAVE_KEY),{timeout:35000}).toBe(1);
  await expect(p.locator('#auto-count')).toContainText(/처치 [1-9]/);
  await p.close();
});

test('226 두 손가락으로 스틱을 유지하고 기술·전환·회피 후 뒤로가기',async({browser})=>{
  const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
  const g=createGame('knight');
  g.quests.training='learned';g.quests.secondSkill=true;
  Object.assign(g.player,{x:448,y:465}); // Open lane for a sustained two-finger gesture.
  await load(p,g);
  const cdp=await p.context().newCDPSession(p);
  const center=async (id,pointer)=>{
    const box=await p.locator('#'+id).boundingBox();
    return {x:box.x+box.width/2,y:box.y+box.height/2,id:pointer};
  };
  const stick=await center('touch-stick',1);
  stick.x+=7;
  const held=(type,...pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts});
  const tap=async id=>{
    const second=await center(id,2);
    await held('touchStart',stick,second);
    await held('touchEnd',second);
  };
  const camera=()=>p.locator('#world').getAttribute('data-camera');
  const start=await camera();
  await held('touchStart',stick);
  await expect.poll(camera).not.toBe(start);
  await tap('skill-page');
  await expect(p.locator('#slot-6-button')).toBeVisible();
  await tap('skill-page');
  await expect(p.locator('#skill-button')).toBeVisible();
  await tap('skill-two-button');
  await expect(p.locator('#skill-two-clock')).toBeVisible();
  await tap('dodge-button');
  await expect(p.locator('#dodge-clock')).toBeVisible();
  await held('touchEnd');
  await p.locator('#skill-book-toggle').tap();
  await expect(p.locator('#skills-dialog')).toBeVisible();
  await p.goBack();
  await expect(p.locator('#skills-dialog')).toBeHidden();
  await p.goBack();
  await expect(p.locator('#toast')).toContainText('뒤로');
  await expect(p.locator('#world')).toBeVisible();
  expect(await p.evaluate(()=>visualViewport.scale)).toBe(1);
  await p.close();
});

test('226 키보드 이동 중 기본 공격 버튼으로 즉시 타격',async({page})=>{
  const g=createGame('hunter');
  Object.assign(g.player,{x:790,y:350});
  await load(page,g);
  await page.keyboard.down('ArrowRight');
  await page.locator('#attack-button').click();
  await expect(page.locator('#attack-time')).toContainText(/초.*이동/);
  await page.keyboard.up('ArrowRight');
});

test('229 빈 칸 지정, 눌러서 편집과 즉시 교환, 쓸기 다음 누르기',async({browser})=>{
  const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:320,height:640}});
  const g=createGame('knight');
  g.quests.training='learned';
  g.quests.secondSkill=true;
  Object.assign(g.player,{level:6,learned:['opener','breath']});
  g.player.health=maxHealth(g.player);
  await load(p,g);
  await p.tap('#skill-page');
  await p.tap('#slot-7-button');
  await expect(p.locator('#bind-feedback')).toContainText('7번에');
  await expect(p.locator("#active-slots")).toHaveText("6~10번");
  await expect(p.locator("#bind-slots .field-page")).toHaveCount(5);
  await expect(p.locator("#bind-slots .destination")).toHaveAttribute("data-bind-slot","6");
  await p.tap('[data-skill-id="breath"]');
  await p.tap('#quick-bind');
  await expect(p.locator('#slot-7-button')).toContainText('고른 숨');
  const cdp=await p.context().newCDPSession(p);
  const press=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  const rect=await p.locator('#slot-7-button').boundingBox();
  const at={x:rect.x+rect.width*.5,y:rect.y+rect.height*.5,id:3};
  await press('touchStart',at);
  await expect(p.locator('#skills-dialog')).toBeVisible();
  await press('touchEnd');
  await expect(p.locator('#chosen-name')).toContainText('고른 숨');
  await p.tap('[data-skill-id="field"]');
  await expect(p.locator('#quick-bind')).toContainText('맞교환');
  await p.tap('#quick-bind');
  await expect(p.locator('#slot-7-button')).toContainText('돌버팀');
  await press('touchStart',at);
  await press('touchMove',{...at,x:at.x+64});
  await press('touchEnd');
  await expect(p.locator('#skill-two-button')).toContainText('고른 숨');
  await expect(p.locator('#skills-dialog')).toBeHidden();
  await p.tap('#slot-3-button');
  await expect(p.locator('#bind-feedback')).toContainText('3번에');
  await p.close();
});

test('230 수련 진행 저장, 재접속 후 복귀·첫 기술 다음 등급 비교',async({page})=>{
  const g=createGame('herbalist');
  Object.assign(g.player,{level:9,xp:20});
  Object.assign(g.quests,{training:'learned',lesson:{id:'opener',progress:2}});
  await load(page,g);
  await page.keyboard.press('k');
  await page.locator('[data-skill-id="first"]').click();
  await expect(page.locator('#skill-rank-preview')).toContainText('28 → 29');
  await page.locator('[data-skill-id="breath"]').click();
  await page.locator('#lesson-action').click();
  await page.reload();
  await expect(page.locator('#world')).toHaveAttribute('data-camera',/.+/,{timeout:50000});
  await page.keyboard.press('k');
  await expect(page.locator('[data-skill-id="opener"]')).toContainText('보관 · 2/3');
  await page.locator('[data-skill-id="opener"]').click();
  await page.locator('#lesson-action').click();
  await expect.poll(()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).quests.lesson,SAVE_KEY)).toEqual({id:'opener',progress:2});
});

test('232 차단 가능한 주문만 강조하고 기술로 시전 중단',async({page})=>{
  const g=createGame('rogue');
  const m=g.monsters.find(m=>m.spell==='frost');
  Object.assign(g.player,{x:m.x-45,y:m.y,level:18,learned:['cut']});
  g.player.slots[2]='cut';
  g.quests.training='learned';
  await load(page,g);
  await expect(page.locator('#slot-3-button')).toContainText('차단 가능');
  await page.keyboard.press('3');
  await expect(page.locator('#toast')).toContainText('시전 차단');
  await expect(page.locator('.combat-number[data-outcome=interrupt]')).toHaveText('차단');
  await expect(page.locator('#slot-3-clock')).toBeVisible();
  await expect(page.locator('#world')).toHaveAttribute('data-enemy-cast','');
});

test('233 기력 물약과 기술 소모 수치가 기력 직업에 맞는다',async({page})=>{
  const g=createGame('hunter');
  g.quests.training='learned';
  g.player.materials=['ether'];g.player.scraps=1;
  await load(page,g);
  await expect(page.locator('#skill-button .slot-cost')).toHaveText(/^[1-9]\d*$/);
  await page.keyboard.press('b');
  await page.getByRole('button',{name:/1번 칸 · 기력 물약/}).click();
  await expect(page.locator('#item-detail')).toContainText('기력을 최대 24');
  await expect(page.locator('#item-use-note')).toContainText('기력이 가득');
});

test('226 핀치·더블탭 확대 방지와 두 손가락 취소 뒤 정상 조작',async({browser})=>{
  const p=await browser.newPage({isMobile:true,hasTouch:true,deviceScaleFactor:2,viewport:{width:390,height:844}});
  try {
    const g=createGame('knight');
    Object.assign(g.player,{x:448,y:465});
    await load(p,g);
    const session=await p.context().newCDPSession(p);
    const send=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
    const pair=dx=>[{x:195-dx,y:390,id:1},{x:195+dx,y:390,id:2}];
    const viewport=()=>p.evaluate(()=>[visualViewport.scale,visualViewport.offsetLeft,visualViewport.offsetTop]);
    await send('touchStart',...pair(35));
    for(let dx=45;dx<=135;dx+=10)await send('touchMove',...pair(dx));
    await send('touchEnd');
    await p.touchscreen.tap(195,412);
    await p.touchscreen.tap(195,412);
    await p.waitForTimeout(400);
    expect(await viewport()).toEqual([1,0,0]);

    const center=async(selector,id)=>{
      const b=await p.locator(selector).boundingBox();
      return {x:b.x+b.width/2,y:b.y+b.height/2,id};
    };
    const stick=await center('#touch-stick',1);
    stick.x+=18;
    const pageButton=await center('#skill-page',2);
    const x=()=>p.locator('#world').getAttribute('data-position-x');
    const start=await x();
    await send('touchStart',stick);
    await expect.poll(x).not.toBe(start);
    await send('touchStart',stick,pageButton);
    await send('touchCancel');
    await expect(p.locator('#skill-button')).toBeVisible();
    await p.waitForTimeout(150);
    const stopped=await x();
    await p.tap('#skill-page');
    await expect(p.locator('#slot-6-button')).toBeVisible();
    await p.waitForTimeout(250);
    expect(await x()).toBe(stopped);
    expect(await viewport()).toEqual([1,0,0]);
  } finally {await p.close();}
});

test('234 브라우저 클릭이 없는 터치와 후속 클릭 모두 한 번만 처리',async({browser})=>{
  const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:320,height:640}});
  try {
    await load(p,createGame('rogue'));
    await p.evaluate(()=>{
      window.slotClicks=0;
      const slot=document.querySelector('#slot-3-button');
      slot.addEventListener('click',()=>window.slotClicks++);
      const r=slot.getBoundingClientRect();
      const options={bubbles:true,cancelable:true,pointerType:'touch',pointerId:3,isPrimary:true,
        clientX:r.left+r.width/2,clientY:r.top+r.height/2};
      for(const type of ['pointerdown','pointerup'])slot.dispatchEvent(new PointerEvent(type,options));
    });
    await expect(p.locator('#skills-dialog')).toBeVisible();
    await expect(p.locator('#bind-feedback')).toContainText('3번에');
    await p.keyboard.press('Escape');
    await p.tap('#slot-3-button');
    await expect(p.locator('#skills-dialog')).toBeVisible();
    expect(await p.evaluate(()=>window.slotClicks)).toBe(2);
  }finally{await p.close();}
});

for(const [hero,resource,color] of [['hunter','기력','rgb(255, 199, 36)'],['knight','마나','rgb(38, 119, 227)']]){
  test('245 '+resource+' 막대 색과 남은 양',async({page})=>{
    const game=createGame(hero);
    game.player.mana=Math.floor(maxMana(game.player)/2);
    await load(page,game);
    const meter=page.locator('#mana-meter');
    await expect(meter).toHaveAccessibleName(resource);
    await expect(meter).toHaveCSS('opacity','0');
    const fill=page.locator('#resource-fill');
    await expect(fill).toBeVisible();
    await expect(fill).toHaveCSS('background-image',new RegExp(color.replaceAll('(','\\(').replaceAll(')','\\)')));
    const [ratio,actual]=await fill.evaluate(el=>{
      const meter=document.querySelector('#mana-meter');
      return [el.getBoundingClientRect().width/el.offsetWidth,meter.value/meter.max];
    });
    expect(ratio).toBeCloseTo(actual,1);
    expect(ratio).toBeLessThan(1);
  });
}
