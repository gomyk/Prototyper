import {test,expect} from '@playwright/test';
import {arrivalLines} from '../../src/arrival.js';

test.use({viewport:{width:320,height:568},hasTouch:true,isMobile:true,deviceScaleFactor:2});
test('348 직업을 고르기 전 동문과 나루의 첫 배달을 본다',async({page})=>{
  await page.goto('/');
  const start=page.getByRole('dialog',{name:'나루'});
  await expect(start).toBeVisible();
  await expect(start.locator('.start-quote')).toHaveText(/다녀올게요/);
  const plate=start.locator('.start-image');
  await plate.locator('img').evaluate(el=>el.decode());
  for(const [width,height] of [[320,568],[568,320],[1280,800]]){
    await page.setViewportSize({width,height});
    await expect(plate).toBeInViewport({ratio:.95});
    expect(await start.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
  }
  await start.getByRole('button',{name:'기사',exact:true}).click();
  await expect(page.locator('#arrival-line')).toHaveText(arrivalLines[0][1]);
});

test('349 작은 화면에서 여섯 직업의 얼굴과 첫 기술을 한 번에 비교한다',async({page})=>{
  await page.goto('/');
  const roster=page.locator('#class-list');
  await expect(roster.locator('canvas[data-portrait]')).toHaveCount(6);
  for(const [width,height] of [[320,568],[568,320],[390,844]]){
    await page.setViewportSize({width,height});
    await expect(roster).toBeInViewport({ratio:.99});
    const clipping=await roster.locator('.class-choice').evaluateAll(buttons=>
      buttons.filter(b=>b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1).map(b=>b.ariaLabel));
    expect(clipping).toEqual([]);
  }
  await page.locator('#hero-name').fill('다온');
  await page.getByRole('button',{name:'사냥꾼',exact:true}).tap();
  await expect(page.locator('#arrival')).toBeVisible();
  await page.waitForTimeout(300);
  await page.locator('#arrival-next').tap();
  await expect(page.locator('#arrival-speaker')).toContainText('다온');
});

test('350 오늘 오후와 조금 전 도랑의 회상이 저장·이전·다음에 맞춰 바뀐다',async({page})=>{
  await page.goto('/?profile=level1-350');
  await page.getByRole('button',{name:'기사',exact:true}).tap();
  const caption=page.locator('#arrival-caption'),memory=page.locator('#arrival-memory');
  const turn=async(id='next')=>{await page.waitForTimeout(325);await page.locator('#arrival-'+id).tap();};
  await expect(caption).toContainText('오후');
  await expect(memory).toBeHidden();
  await turn();
  await expect(memory).toBeVisible();
  await expect(caption).toContainText('동문 밖');
  await page.reload();
  await expect(memory).toBeVisible();
  await expect(page.locator('#arrival-page')).toHaveText('2 / 10');
  await page.setViewportSize({width:568,height:320});
  await turn();
  await expect(memory).toBeHidden();
  await expect(caption).toBeHidden();
  await turn('prev');
  await expect(memory).toBeVisible();
});

test('350 수레 그림이 오지 않아도 여행자와 모아의 대화가 이어진다',async({page})=>{
  await page.route('**/lost-cart.png',route=>route.abort());
  await page.goto('/');
  await page.getByRole('button',{name:'야수',exact:true}).tap();
  const next=page.locator('#arrival-next');
  await expect(next).toBeVisible();
  await page.waitForTimeout(325);
  await next.tap();
  await expect(page.locator('#arrival-memory')).toBeHidden();
  await expect(page.locator('#arrival-line')).toContainText('도랑');
  await page.waitForTimeout(325);
  await next.tap();
  await expect(page.locator('#arrival-line')).toContainText('돌아왔어요');
});

test('351 사냥꾼은 한쪽만 깊은 발자국을 기억하고 나루가 심부름 값을 말한다',async({page})=>{
  await page.goto('/?profile=level1-351');
  await page.getByRole('button',{name:'사냥꾼',exact:true}).tap();
  const next=page.locator('#arrival-next');
  await expect(next).toBeVisible();
  for(let i=0;i<4;i++){await page.waitForTimeout(330);await next.tap();}
  await expect(page.locator('#arrival-line')).toContainText('발자국');
  await page.reload();
  await expect(page.locator('#arrival-line')).toContainText('발자국');
  await page.waitForTimeout(330);
  await next.tap();
  await expect(page.locator('#arrival-speaker')).toHaveText('나루');
  await expect(page.locator('#arrival-line')).toContainText('빵 하나');
});

import {createGame,SAVE_KEY,snapshot} from '../../src/state.js';
async function resume(page,g){
  await page.addInitScript(([k,data])=>{if(!localStorage[k])localStorage[k]=data;},[SAVE_KEY,JSON.stringify(snapshot(g))]);
  await page.goto('/');
}
async function stepPage(page,button='next'){
  await page.waitForTimeout(335);
  await page.locator('#arrival-'+button).tap();
}
test('352 나루에게 질문하고 답장을 다시 읽어도 순찰은 한 번만 시작한다',async({page})=>{
  const g=createGame('herbalist');
  g.arrival=7;
  await resume(page,g);
  await expect(page.locator('#arrival-ask')).toBeVisible();
  await stepPage(page,'ask');
  await expect(page.locator('#arrival-line')).toContainText('밤빵이요');
  await page.reload();
  await expect(page.locator('#arrival-line')).toContainText('밤빵이요');
  await page.setViewportSize({width:568,height:320});
  await stepPage(page,'prev');
  const ask=page.locator('#arrival-ask');
  await expect(ask).toBeInViewport({ratio:1});
  const before=await page.locator('#arrival-next').boundingBox();
  await ask.focus();
  await page.waitForTimeout(320);
  await page.keyboard.press('Enter');
  await expect(page.locator('#arrival-line')).toContainText('밤빵이요');
  await expect(page.locator('#arrival-next')).toBeFocused();
  expect(await page.locator('#arrival-next').boundingBox()).toEqual(before);
  await stepPage(page);
  await stepPage(page);
  await expect(page.locator('#arrival-line')).toContainText('밤빵');
  await stepPage(page);
  await expect(page.locator('#world')).toBeFocused();
  const q=await page.evaluate(k=>JSON.parse(localStorage[k]).quests,SAVE_KEY);
  expect(q).toMatchObject({askedNaru:true,hunt:'hunt',huntLoot:0});
});

test('353 밤빵 얘기 뒤 봉투 소리를 듣는 개 이야기가 이어진다',async({page})=>{
  const g=createGame('priest');
  Object.assign(g.quests,{hunt:'hunt',huntKills:16,huntLoot:16,askedNaru:true});
  await resume(page,g);
  await expect(page.locator('#world')).toBeFocused();
  await page.keyboard.press('e');
  const art=page.locator('#place-text .naru-cloth:visible');
  await expect(page.locator('#place-text span:visible')).toContainText('밤빵');
  await expect(art).toHaveCount(0);
  await page.locator('#talk-next').tap();
  await expect(page.locator('#place-text span:visible')).toContainText('봉투');
  for(let i=0;i<4;i++)await page.locator('#talk-next').tap();
  await expect(page.locator('#place-text span:visible')).toContainText('집까지 따라왔어요');
  await expect(art).toHaveCount(0);
  await page.locator('[data-place-action=finish-hunt]').tap();
  await expect(page.locator('#place-receipt')).toContainText('동전 +12 · 경험치 +20');
});

test('354 그림을 기다리면 덜 그린 길이 보이고 마지막 그림에서 수레까지 닿는다',async({page})=>{
  let gate, audio;
  const waitGate=new Promise(r=>gate=r), waitAudio=new Promise(r=>audio=r);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.route('**/land-gates.png',async route=>{await waitGate;await route.continue();});
  await page.route('**/hit.wav',async route=>{await waitAudio;await route.continue();});
  const thread=page.locator('#loading-thread');
  try{
    await page.goto('/',{waitUntil:'domcontentloaded'});
    await expect(page.locator('.loading-cover')).toBeInViewport({ratio:1});
    await expect(page.locator('#opening-seams use')).toHaveAttribute('stroke-linecap','butt');
    await expect.poll(async()=>Number(await thread.getAttribute('stroke-dashoffset'))).toBeLessThan(100);
    expect(Number(await thread.getAttribute('stroke-dashoffset'))).toBeGreaterThan(0);
    await page.setViewportSize({width:568,height:320});
    await expect(page.locator('.loading-cover')).toBeInViewport({ratio:1});
    await expect(page.locator('#opening-seams use')).toHaveAttribute('stroke-linecap','butt');
    gate();
    await expect(thread).toHaveAttribute('stroke-dashoffset','0');
    await expect(page.locator('#character-dialog')).toBeHidden();
  }finally{gate();audio();}
  await expect(page.locator('#character-dialog')).toBeVisible();
  await expect(page.locator('#scene-loading')).toBeHidden();
});

for(const muted of [false,true]){
  test('355 수레와 천을 처음 볼 때 효과음 설정을 지킨다 '+(muted?'음소거':'재생'),async({page})=>{
    if(muted)await page.addInitScript(()=>localStorage.setItem('prototyper-sound-muted','1'));
    await page.goto('/');
    await page.getByRole('button',{name:'사제',exact:true}).tap();
    const world=page.locator('#world');
    await expect(page.locator('#arrival-next')).toBeVisible();
    await stepPage(page);
    const sound=()=>world.getAttribute('data-last-sound');
    expect(await sound()).toBe(muted?null:'cart-wood');
    await world.evaluate(el=>el.removeAttribute('data-last-sound'));
    await stepPage(page,'prev');
    await stepPage(page);
    expect(await sound()).toBe(null);
    for(let i=0;i<4;i++)await stepPage(page);
    await expect(page.locator('#arrival-line')).toContainText('빵 하나');
    expect(await sound()).toBe(muted?null:'map-cloth');
  });
}

test('356 시작 화면과 도입의 효과음 버튼은 저장된 음량과 대화 진행을 구분한다',async({page})=>{
  await page.addInitScript(()=>{if(!localStorage['prototyper-sound-volume'])localStorage['prototyper-sound-volume']='0';});
  await page.goto('/');
  const button=page.locator('#title-sound');
  await expect(button).toHaveAttribute('aria-pressed','false');
  await button.tap();
  await expect(button).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:'기사',exact:true}).tap();
  const s=page.locator('#arrival-sound');
  await expect(s).toHaveAttribute('aria-pressed','true');
  await s.focus();
  await page.waitForTimeout(400);
  await page.keyboard.press('Space');
  await expect(s).toHaveAttribute('aria-pressed','false');
  await expect(page.locator('#arrival-page')).toHaveText('1 / 10');
  await stepPage(page);
  expect(await page.locator('#world').getAttribute('data-last-sound')).toBe(null);
  await page.reload();
  await expect(s).toHaveAttribute('aria-pressed','false');
  await page.setViewportSize({width:568,height:320});
  await s.tap();
  await expect(s).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#arrival-page')).toHaveText('2 / 10');
  expect(await page.evaluate(()=>localStorage['prototyper-sound-volume'])).toBe('85');
});

test('357 두 여행자 중 밤빵 얘기를 들은 캐릭터로 이어 읽는다',async({page})=>{
  const a=createGame('knight'),b=createGame('hunter');
  a.arrival=7;a.arrivalReply=true;b.arrival=1;
  await page.addInitScript(([key,slots])=>{
    for(const s of slots)localStorage.setItem(key+s.heroName,JSON.stringify(s));
  },[SAVE_KEY+':hero:',[{...snapshot(a),heroName:'달빛아래약초를캐던푸른숲의요정님'},{...snapshot(b),heroName:'겨울'}]]);
  await page.goto('/');
  const rows=page.locator('#hero-list button');
  await expect(rows.locator('canvas')).toHaveCount(2);
  await expect(rows.filter({hasText:'겨울'})).toContainText('동문 밖 수레 · 2/10');
  await page.setViewportSize({width:568,height:320});
  await expect(page.locator('#new-hero')).toBeInViewport({ratio:1});
  await rows.filter({hasText:'나루의 밤빵'}).click();
  await expect(page.locator('#arrival-line')).toContainText('밤빵이요');
});

for(const ask of [true,false]){
  test('358 가로 화면에서 순찰 수치와 배웅을 함께 읽는다 '+ask,async({page})=>{
    await page.setViewportSize({width:568,height:320});
    const g=createGame('hunter');
    g.arrival=arrivalLines.length-1;
    g.quests.askedNaru=ask;
    await resume(page,g);
    await expect(page.locator('#arrival')).toBeVisible();
    await stepPage(page);
    const toast=page.locator('#toast');
    await expect(toast).toBeVisible();
    await expect(toast).toContainText(ask?'밤빵':'동문');
    const [tracker,msg,talk]=await Promise.all(['quest-tracker','toast','interaction-hint'].map(id=>page.locator('#'+id).boundingBox()));
    expect(tracker.y+tracker.height).toBeLessThanOrEqual(msg.y);
    expect(msg.y+msg.height).toBeLessThanOrEqual(talk.y);
  });
}

test('359 순찰 중 우물 이야기를 읽어도 수락과 경험치가 잘리지 않는다',async({page})=>{
  const g=createGame('hunter');
  Object.assign(g.quests,{hunt:'hunt',huntKills:8,huntLoot:8});
  await resume(page,g);
  await expect(page.locator('#world')).toBeFocused();
  await page.keyboard.press('e');
  await page.getByRole('button',{name:'우물 이야기 읽기',exact:true}).tap();
  await page.locator('#talk-next').tap();
  await expect(page.locator('#place-text span:visible')).toContainText('물소리');
  await expect(page.locator('[data-place-action="accept-well"]')).toBeInViewport({ratio:1});
});

test('360 마을로 바로 복귀하면 캐릭터를 바꿀 때 시작 그림을 읽는다',async({page})=>{
  const images=[];
  page.on('request',req=>{
    if(req.url().endsWith('/first-delivery.png'))images.push(req.url());
  });
  await resume(page,createGame('hunter'));
  await expect(page.locator('#world')).toBeFocused();
  await page.locator('#sound-button').tap();
  await expect(page.locator('#switch-hero')).toBeVisible();
  expect(images).toHaveLength(0);
  await page.locator('#switch-hero').tap();
  const art=page.locator('.start-image img');
  await expect(art).toBeInViewport();
  await expect.poll(()=>art.evaluate(el=>el.naturalWidth)).toBeGreaterThan(0);
  expect(images).toHaveLength(1);
});

test('361 장작 네 개를 챙기고 쓰러지면 부활 전후로 수량을 보존한다',async({page})=>{
  const g=createGame('knight');
  Object.assign(g.player,{x:835,y:368,health:1});
  Object.assign(g.quests,{hunt:'hunt',huntKills:5,huntLoot:4,askedNaru:true});
  await resume(page,g);
  const note=page.locator('#death-thread');
  await expect(note).toContainText('4/16');
  await page.reload();
  await expect(note).toContainText('4/16');
  await page.setViewportSize({width:568,height:320});
  await expect(page.locator('#resurrect-button')).toBeInViewport({ratio:1});
  await page.locator('#resurrect-button').tap();
  await expect(page.locator('#death-dialog')).toBeHidden();
  await expect(page.locator('#region')).toHaveText('우물가 마을');
  await expect(page.locator('#revive-overlay')).toBeHidden();
  expect(await page.evaluate(key=>JSON.parse(localStorage[key]).quests,SAVE_KEY)).toMatchObject({huntLoot:4,askedNaru:true});
});
