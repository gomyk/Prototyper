import {test,expect} from '@playwright/test';
import {createGame,SAVE_KEY,snapshot} from '../../src/state.js';

async function load(page,hero){
  const g=createGame(hero);
  Object.assign(g.player,{x:3300,y:3185,level:10});
  Object.assign(g.quests,{hunt:'done',provisionIndex:8,well:'restored',training:'learned',restore:'restored',forest:'done',secondSkill:true,apiary:'water'});
  g.pinnedQuest='apiary';
  await page.addInitScript(([key,data])=>localStorage.setItem(key,JSON.stringify(data)),[SAVE_KEY,snapshot(g)]);
  await page.goto('/');
  await expect(page.locator('#world')).toBeFocused({timeout:60000});
}

test('367 가로 휴대폰의 기술서에서 수련을 읽고 등록 칸과 겹치지 않게 수락한다',async({browser})=>{
  const page=await browser.newPage({viewport:{width:568,height:320},hasTouch:true,isMobile:true});
  try{
    await load(page,'rogue');
    await page.locator('#skill-book-toggle').tap();
    await expect(page.locator('#lesson-action')).toBeVisible();
    const layout=await page.evaluate(()=>{
      const rect=selector=>document.querySelector(selector).getBoundingClientRect();
      const list=rect('#skill-list'),details=rect('.skill-info'),slots=rect('.skill-binding');
      return list.right<=details.left && details.bottom<=slots.top && slots.bottom<=innerHeight;
    });
    expect(layout).toBe(true);
    await expect(page.locator('#bind-slots button')).toHaveCount(10);
    await page.locator('#lesson-action').tap();
    await expect(page.locator('#quest-list .tracked')).toHaveAttribute('data-quest','lesson');
  }finally{await page.close()}
});

test('367 둥근 지도와 조작부는 화면 비율이 달라도 서로를 가리지 않는다',async({page})=>{
  await load(page,'knight');
  for(const [width,height] of [[1280,800],[1060,600],[844,390],[740,480],[568,320],[390,844],[320,568]]){
    await page.setViewportSize({width,height});
    await expect(page.locator('.skill-slot:visible')).toHaveCount(width>820&&height>460?10:5);
    const issues=await page.evaluate(()=>{
      const checks=['.vitals','#map-toggle','.quick-menu','#quest-tracker','#skill-bar','.action-rail'];
      const rect=s=>document.querySelector(s).getBoundingClientRect();
      const bad=[];
      const map=rect('#mini-map');
      if(Math.abs(map.width-map.height)>1)bad.push('map');
      for(const [index,s] of checks.entries()){
        const r=rect(s);
        if(r.left<0||r.right>innerWidth||r.bottom>innerHeight)bad.push(s);
        for(const other of checks.slice(index+1)){
          const b=rect(other);
          if(Math.min(b.right,r.right)>Math.max(b.left,r.left)+1 &&
             Math.min(b.bottom,r.bottom)>Math.max(b.top,r.top)+1)bad.push(s+' '+other);
        }
      }
      return bad;
    });
    expect.soft(issues,width+'x'+height).toEqual([]);
  }
});

test('368 추적 카드를 누르면 고정한 의뢰가 열리고 닫으면 이동으로 돌아간다',async({browser})=>{
  const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true});
  try{
    await load(page,'rogue');
    await expect(page.locator('#skill-two-label')).toBeVisible();
    expect(await page.locator('#skill-two-label').evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
    await page.getByRole('button',{name:'벌들의 물그릇 일지 열기'}).tap();
    await expect(page.locator('#journal-dialog')).toBeVisible();
    await expect(page.locator('[data-journal-quest=apiary]')).toHaveAttribute('aria-pressed','true');
    await expect(page.locator('#journal-page .journal-route')).not.toContainText('동전');
    await expect(page.locator('#journal-page .reward')).toContainText('동전 12개');
    await page.locator('#close-journal').tap();
    await expect(page.locator('#world')).toBeFocused();
  }finally{await page.close()}
});

test('374 의뢰를 읽는 동안 기존 추적을 유지하고 목표를 바꾼 뒤 지도에 표시한다',async({browser})=>{
  const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true});
  try{
    await load(page,'rogue');
    await page.locator('.objective-open').tap();
    const tabs=page.locator('#journal-tabs');
    const apiary=tabs.locator('[data-journal-quest=apiary]');
    await expect(apiary).toHaveAttribute('aria-current','true');
    const other=tabs.locator('[data-journal-quest]:not([data-journal-quest=apiary])').first();
    const id=await other.getAttribute('data-journal-quest');
    await other.tap();
    await expect(apiary).toHaveAttribute('aria-current','true');
    await expect(page.locator('#journal-map')).toBeHidden();
    await page.locator('#track-quest').tap();
    await expect(tabs.locator('[aria-current]')).toHaveAttribute('data-journal-quest',id);
    for(const [width,height] of [[320,568],[568,320]]){
      await page.setViewportSize({width,height});
      const buttons=page.locator('.journal-actions button');
      await expect(buttons).toHaveCount(2);
      const targets=await buttons.evaluateAll(nodes=>nodes.map(b=>{
        const r=b.getBoundingClientRect();
        return r.height>=44 && r.bottom<=innerHeight && b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      }));
      expect(targets).toEqual([true,true]);
      await page.locator('#journal-map').tap();
      await expect(page.locator('#map-goal')).toBeVisible();
      await page.locator('#map-journal').tap();
      await expect(tabs.locator('[aria-pressed=true]')).toHaveAttribute('data-journal-quest',id);
    }
  }finally{await page.close()}
});

test('374 순찰 일지 끝에서 닫고 회전해 다시 열면 제목이 보인다',async({page})=>{
  const game=createGame('knight');
  game.quests.hunt='hunt';
  await page.addInitScript(([key,data])=>localStorage.setItem(key,data),[SAVE_KEY,JSON.stringify(snapshot(game))]);
  await page.setViewportSize({width:320,height:568});
  await page.goto('/');
  await expect(page.locator('#world')).toBeFocused();
  await page.locator('#journal-toggle').click();
  const pages=page.locator('#journal-pages');
  await pages.evaluate(el=>el.scrollTop=el.scrollHeight);
  expect(await pages.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);
  await page.locator('#close-journal').click();
  await page.setViewportSize({width:568,height:320});
  await page.locator('#journal-toggle').click();
  await expect(pages).toHaveJSProperty('scrollTop',0);
  await expect(page.locator('#journal-page h3')).toBeInViewport({ratio:1});
});

test('379 메뉴를 접어도 지도, 추적 의뢰와 기술 칸은 남는다',async({browser})=>{
  const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true});
  try{
    await load(page,'rogue');
    const fold=page.locator('#fold-menu');
    const before=await fold.boundingBox();
    await fold.tap();
    await expect(page.locator('#quick-menu')).toBeHidden();
    await expect(fold).toHaveAttribute('aria-expanded','false');
    expect(await fold.boundingBox()).toEqual(before);
    await page.locator('.objective-open').tap();
    await expect(page.locator('#journal-page h3')).toHaveText('벌들의 물그릇');
    await page.locator('#close-journal').tap();
    for(const [width,height] of [[320,568],[390,844],[568,320],[844,390],[1024,768]]){
      await page.setViewportSize({width,height});
      await expect(page.locator('.skill-slot:visible')).toHaveCount(5);
      const a=await fold.boundingBox();
      const b=await page.locator('#map-toggle').boundingBox();
      expect(a.x+a.width).toBeLessThanOrEqual(b.x);
      await page.locator('#map-toggle').tap();
      await expect(page.locator('#map-dialog')).toBeVisible();
      await page.locator('#close-map').tap();
      await expect(page.locator('#quick-menu')).toBeHidden();
    }
    await fold.tap();
    await page.locator('#bag-toggle').tap();
    await expect(page.locator('#bag-dialog')).toBeVisible();
  }finally{await page.close()}
});

for(const restored of [false,true]){
  test('381 가방과 빠른 회복의 물약 그림이 일치한다 · '+(restored?'복원':'첫 순찰'),async({page})=>{
    const game=createGame('priest');
    Object.assign(game.player,{health:21,materials:['tonic','ether','tonic']});
    if(restored)Object.assign(game.quests,{well:'restored',hunt:'done',provisionIndex:8});
    await page.addInitScript(([key,data])=>localStorage.setItem(key,JSON.stringify(data)),[SAVE_KEY,snapshot(game)]);
    await page.setViewportSize({width:320,height:568});
    await page.goto('/');
    await expect(page.locator("#world")).toBeFocused({timeout:60000});
    const quick=page.locator('#quick-tonic-art');
    await expect(quick).toBeVisible({timeout:60000});
    await page.locator('#bag-toggle').click();
    const grid=page.locator('#bag-grid');
    const potion=grid.getByRole('button',{name:/회복 물약/});
    const mana=grid.getByRole('button',{name:/마나 물약/});
    const read=loc=>loc.evaluate(c=>c.toDataURL());
    await potion.click();
    const icon=await read(quick);
    expect(await read(potion.locator('canvas'))).toBe(icon);
    expect(await read(page.locator('#item-title canvas'))).toBe(icon);
    expect(await read(mana.locator('canvas'))).not.toBe(icon);
    for(const el of [quick,mana.locator('canvas')]){
      expect(await el.evaluate(c=>{
        const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
        return data.some((x,i)=>i%4===0 && data[i+3]>128 && Math.abs(x-data[i+2])>8);
      })).toBe(restored);
    }
    await page.locator('#close-bag').click();
    await page.locator('#quick-tonic').click();
    await expect(page.locator('#quick-tonic-count')).toHaveText('회복 물약 ×1');
  });
}

for(const [index,stage,clue] of [[0,'report','작은 발자국 두 개'],[7,'active','덧문을 다 닫아도']]){
  test('395 보급 보고 일지에서 모아에게 전할 일만 읽는다 '+(index+1),async({page})=>{
    await page.setViewportSize({width:320,height:568});
    const g=createGame('knight');
    Object.assign(g.quests,{hunt:'done',provisionStage:stage,provisionIndex:index});
    g.pinnedQuest='provision';
    await page.addInitScript(([key,data])=>localStorage.setItem(key,data),[SAVE_KEY,JSON.stringify(snapshot(g))]);
    await page.goto('/');
    await expect(page.locator('#world')).toBeFocused();
    await page.locator('#journal-toggle').click();
    const pageText=page.locator('#journal-page');
    await expect(pageText).toContainText(clue);
    await expect(pageText).toContainText('우물지기 모아에게 보고');
    await expect(pageText.locator('.journal-seal')).toHaveAttribute('data-portrait','caretaker');
    await expect(pageText.locator('.reward')).toBeInViewport({ratio:1});
    await expect(pageText).not.toContainText(/나루　/);
  });
}

test('399 수락한 우물을 읽고 고정했다 풀어도 일지와 버튼 위치가 유지된다',async({page})=>{
  const g=createGame('knight');
  Object.assign(g.quests,{hunt:'hunt',well:'inspect'});
  await page.addInitScript(([key,data])=>localStorage.setItem(key,data),[SAVE_KEY,JSON.stringify(snapshot(g))]);
  await page.setViewportSize({width:320,height:568});
  await page.goto('/');
  await expect(page.locator('#world')).toBeFocused();
  await page.locator('#journal-toggle').click();
  const pin=page.locator('#track-quest');
  const initial=await pin.boundingBox();
  await page.locator('[data-journal-quest=well]').click();
  await expect(page.locator('#journal-page')).toContainText('손바닥');
  await expect(page.locator('#journal-page')).not.toContainText('고정쇠');
  await pin.click();
  await expect(pin).toHaveAttribute('aria-pressed','true');
  await pin.click();
  await expect(page.locator('#journal-track-state')).toHaveText('들판 순찰 추적 중');
  const final=await pin.boundingBox();
  expect(final.x).toBeCloseTo(initial.x,0);
  expect(final.y).toBeCloseTo(initial.y,0);
});

test('400 우물 일지에는 조사한 단계의 그림만 남는다',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  const g=createGame('knight');
  Object.assign(g.player,{x:292,y:567});
  Object.assign(g.quests,{hunt:'hunt',well:'inspect'});
  g.pinnedQuest='well';
  await page.addInitScript(([key,data])=>{if(!localStorage[key])localStorage[key]=data},[SAVE_KEY,JSON.stringify(snapshot(g))]);
  await page.goto('/');
  await expect(page.locator('#world')).toBeFocused();
  const art=page.locator('#journal-page .well-drawing');
  await page.keyboard.press('j');
  await expect(art).toHaveAccessibleName(/물통 세 개/);
  await expect(art).toBeInViewport({ratio:1});
  await expect(page.locator('#journal-page .reward')).toBeInViewport({ratio:1});
  await page.keyboard.press('Escape');
  await page.keyboard.press('e');
  await page.locator('[data-place-action=inspect-well]').click();
  await page.keyboard.press('j');
  await expect(art).toHaveAccessibleName(/빈 구멍/);
  await expect(art).toHaveAttribute('data-step','workshop');
  await expect(page.locator('#journal-page')).not.toContainText('둥근 쪽');
  await page.setViewportSize({width:568,height:320});
  await expect(page.locator('#journal-page .current')).toBeInViewport({ratio:1});
  await expect(page.locator('#journal-page .reward')).toBeInViewport({ratio:1});
  await expect(page.locator('#journal-page .journal-route')).toBeInViewport({ratio:1});
  await expect(art).toBeInViewport({ratio:1});
});

test('417 재접속 때 메뉴 상태를 복원하고 저장 차단 시에도 누를 수 있다',async({browser})=>{
  const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true});
  try {
    await load(page,'rogue');
    const fold=page.locator('#fold-menu');
    await expect(fold).toHaveAttribute('aria-expanded','true');
    for(const label of ['#health-number','#mana-number']){
      expect(await page.locator(label).evaluate(el=>parseFloat(getComputedStyle(el).fontSize)>=10 && el.scrollWidth<=el.clientWidth)).toBe(true);
    }
    await fold.tap();
    await page.setViewportSize({width:568,height:320});
    await page.reload();
    await expect(page.locator('#world')).toBeFocused({timeout:60000});
    await expect(fold).toHaveAccessibleName('바로가기 펼치기');
    await expect(page.locator('#quick-menu')).toBeHidden();
    await fold.tap();
    await page.reload();
    await expect(page.locator('#world')).toBeFocused({timeout:60000});
    await expect(fold).toHaveAccessibleName('바로가기 접기');
    await page.evaluate(()=>{
      const write=Storage.prototype.setItem;
      Storage.prototype.setItem=function(key,value){
        if(key==='prototyper-menu-folded') throw new DOMException('Blocked','SecurityError');
        return write.call(this,key,value);
      };
    });
    await fold.tap();
    await expect(page.locator('#quick-menu')).toBeHidden();
    await fold.tap();
    await expect(page.locator('#bag-toggle')).toBeVisible();
  }finally{await page.close()}
});
