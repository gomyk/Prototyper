import {test,expect} from '@playwright/test';
import {createGame,snapshot,SAVE_KEY} from '../../src/state.js';

test.use({viewport:{width:320,height:568},deviceScaleFactor:2,hasTouch:true,isMobile:true});
async function enter(page,g){
  await page.addInitScript(([key,data])=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,data);
  },[SAVE_KEY,JSON.stringify(snapshot(g))]);
  await page.goto('/');
  await expect(page.locator('#world')).toBeFocused();
}

function betweenFlocks(){
  const g=createGame('knight');
  Object.assign(g.quests,{hunt:'hunt',huntKills:2,huntLoot:2});
  Object.assign(g.player,{x:882,y:329});
  for(const m of g.monsters){
    const id=m.habitat?.habitatId;
    if(id==='wolf-west')Object.assign(m,{health:0,respawn:32});
    if(id==='wolf-south')m.level=1;
    if(id==='boar-path')m.level=3;
  }
  return g;
}

test('334 북쪽 무리가 비면 남쪽 중심을 안내하고 자동 이동하지 않는다',async({page})=>{
  const g=betweenFlocks();
  await enter(page,g);
  const tracker=page.locator('#quest-tracker');
  await expect(tracker).toContainText(/들짐승 무리 중심까지 34m/);
  await expect(page.locator('#world')).toHaveAttribute('data-position-y','329');
  await page.reload();
  await expect(tracker).toContainText(/들짐승 무리 중심까지 34m/);
});

test('335 첫 보급에서 우물을 돌아 작업장까지 안내한다',async({page})=>{
  const g=createGame('knight');
  Object.assign(g.player,{x:372,y:602});
  Object.assign(g.quests,{hunt:'done',provisionStage:'active'});
  g.pinnedQuest='provision';
  await enter(page,g);
  const tracker=page.locator('#quest-tracker');
  await expect(tracker).toContainText('북동쪽 화살표');
  const world=page.locator('#world');
  for(const [key,axis,sign,goal] of [['d','X',1,406],['w','Y',-1,405]]){
    await page.keyboard.down(key);
    try{
      await page.waitForFunction(({axis,sign,goal})=>
        sign*(Number(document.querySelector('#world').dataset['position'+axis])-goal)>=0,
        {axis,sign,goal},{timeout:5000});
    }finally{await page.keyboard.up(key);}
  }
  await expect(world).toBeFocused();
  await page.keyboard.press('e');
  await expect(page.locator('[data-place-action=provision-inspect]')).toBeVisible();
});

test('336 서쪽 통로 아래에 걸린 위치에서 장터로 나갈 수 있다',async({page})=>{
  const g=createGame('knight');
  Object.assign(g.player,{x:33.43,y:517.15,level:3});
  Object.assign(g.quests,{hunt:'done',provisionIndex:3,provisionStage:'active',provisionStep:1});
  g.pinnedQuest='provision';
  await enter(page,g);
  const tracker=page.locator('#quest-tracker');
  await expect(tracker).toContainText('장터');
  await expect(tracker).toContainText('북쪽으로 조금');
  // Release on the first in-lane game frame, even on a busy browser.
  await page.evaluate(()=>{
    const world=document.querySelector('#world');
    const release=new MutationObserver(()=>{
      if(Number(world.dataset.positionY)>507)return;
      release.disconnect();
      window.dispatchEvent(new KeyboardEvent('keyup',{key:'w',code:'KeyW'}));
    });
    release.observe(world,{attributes:true,attributeFilter:['data-position-y']});
  });
  await page.keyboard.down('w');
  await page.waitForFunction(()=>Number(document.querySelector('#world').dataset.positionY)<=507);
  await page.keyboard.up('w');
  await page.keyboard.down('a');
  try{
    await page.waitForFunction(()=>Number(document.querySelector('#world').dataset.positionX)<-15,null,{timeout:4500});
  }finally{await page.keyboard.up('a');}
  await expect(tracker).toContainText('장터');
});

test('337 보급 도중 사제 실습과 보고를 마치면 장부 안내로 복귀한다',async({page})=>{
  const g=createGame('priest');
  Object.assign(g.player,{x:351,y:706});
  Object.assign(g.quests,{hunt:'done',huntLoot:16,huntKills:16,provisionStage:'active'});
  Object.assign(g,{pinnedQuest:'provision',autoSupplyPin:true});
  await enter(page,g);
  const tracker=page.locator('#quest-tracker');
  await expect(tracker).toContainText('작업장');
  await page.keyboard.press('e');
  await page.locator('[data-place-action=begin-training]').click();
  await expect(tracker).toContainText('직업 기술');
  await page.reload();
  await expect(page.locator('#world')).toBeFocused();
  await expect(tracker).toContainText('직업 기술');
  await page.keyboard.press('1');
  await expect(tracker).toContainText('실습 보고');
  await page.keyboard.press('e');
  await page.locator('[data-place-action=learn-skill]').click();
  await expect(tracker).toContainText('작업장');
});

test('338 여덟 번째 장작으로 레벨이 오르고 일지에 두 묶음이 남는다',async({page})=>{
  const g=createGame('knight');
  Object.assign(g.player,{x:850,y:465,xp:54});
  Object.assign(g.quests,{hunt:'hunt',huntKills:8,huntLoot:7});
  g.drops.push({id:'wolf-west-8',kind:'wolf',x:852,y:466,coins:2,questHunt:true,lifetime:60});
  await enter(page,g);
  await page.keyboard.press('e');
  const saved=()=>page.evaluate(k=>JSON.parse(localStorage[k]).player.level,SAVE_KEY);
  await expect.poll(saved).toBe(2);
  await page.reload();
  await expect(page.locator('#world')).toBeFocused();
  await page.keyboard.press('j');
  await expect(page.locator('#thread-note')).toHaveText(/장작 묶음 2\/4.*두 묶음.*4개 더 주우면 경험치 \+4/);
  expect(await page.evaluate(k=>JSON.parse(localStorage[k]).player.xp,SAVE_KEY)).toBe(0);
});

test('339 두 번째 보급으로 3레벨이 되면 가죽과 첫 호위를 함께 수락할 수 있다',async({page})=>{
  const g=createGame('knight');
  Object.assign(g.player,{level:2,xp:74});
  Object.assign(g.quests,{hunt:'done',provisionIndex:1,provisionStage:'report'});
  await enter(page,g);
  await page.keyboard.press('e');
  await page.locator('[data-place-action=provision-complete]').click();
  const joint=page.locator('[data-place-action=provision-escort]');
  await expect(joint).toContainText('방패 밀치기');
  await expect(page.locator('[data-place-action=provision-accept]')).toBeVisible();
  for(const [width,height] of [[320,568],[568,320]]){
    await page.setViewportSize({width,height});
    await expect(joint,String(width)).toBeInViewport({ratio:1,timeout:4000});
  }
  await joint.click();
  await expect(page.locator('#place-dialog')).not.toBeVisible();
  await page.reload();
  await expect(page.locator('#world')).toBeFocused();
  const state=await page.evaluate(k=>JSON.parse(localStorage[k]),SAVE_KEY);
  expect(state.quests.lesson).toEqual({id:'opener',progress:0});
  expect(state.quests.provisionStage).toBe('active');
  expect(state.quests.provisionIndex).toBe(2);
});

test('340 단에게 첫 호위를 보고한 뒤 같은 대화에서 가죽을 건넨다',async({page})=>{
  const g=createGame('knight');
  Object.assign(g.player,{x:351,y:706,level:3});
  Object.assign(g.quests,{hunt:'done',training:'learned',provisionIndex:2,provisionStage:'report',
    provisionLoot:8,lesson:{id:'opener',progress:3}});
  g.pinnedQuest='provision';
  await enter(page,g);
  await expect(page.locator('#quest-tracker')).toContainText('첫 호위와 가죽');
  await page.keyboard.press('e');
  await page.locator('[data-place-action=lesson-report]').click();
  await expect(page.locator('#place-receipt')).toContainText('방패 밀치기 습득');
  await page.locator('[data-place-action=provision-complete]').click();
  await expect(page.locator('#place-receipt')).toContainText('허리띠 획득');
  const saved=await page.evaluate(k=>JSON.parse(localStorage[k]),SAVE_KEY);
  expect(saved.quests.provisionIndex).toBe(3);
  expect(saved.player.learned).toEqual(['opener']);
});

test('341 가죽과 호위를 함께 진행할 때 가까운 다음 무리의 중심을 찾는다',async({page})=>{
  const g=betweenFlocks();
  g.player.level=3;
  Object.assign(g.quests,{hunt:'done',provisionIndex:2,provisionStage:'active',provisionLoot:2,
    lesson:{id:'opener',progress:2}});
  g.pinnedQuest='provision';
  await enter(page,g);
  const tracker=page.locator('#quest-tracker');
  await expect(tracker).toContainText('가죽 조사 2/8 · 첫 호위 2/3');
  await expect(tracker).toContainText('들짐승 무리 중심까지 34m');
});

test('342 자루 조각이 부족하면 샘터 쪽 무리로 안내하고 집중 사냥은 제자리에 남는다',async({page})=>{
  const g=createGame('hunter');
  Object.assign(g.player,{x:1121,y:625,level:3});
  Object.assign(g.quests,{hunt:'done',training:'learned',provisionIndex:6,provisionStage:'active',provisionLoot:2});
  g.pinnedQuest='provision';
  for(const m of g.monsters)if(m.habitat?.habitatId==='boar-path')Object.assign(m,{health:0,respawn:36});
  await enter(page,g);
  const tracker=page.locator('#quest-tracker');
  await expect(tracker).toContainText(/멧돼지 무리까지 · 약 10\dm/);
  await page.keyboard.press('r');
  await expect(tracker).toContainText('재등장 대기');
  await expect(page.locator('#world')).toHaveAttribute('data-position-x','1121');
});

test('343 여섯 번째 천에 수놓인 풍차와 나루의 길을 재접속 뒤에도 읽는다',async({page})=>{
  const g=createGame('hunter');
  Object.assign(g.player,{x:850,y:465,level:3});
  Object.assign(g.quests,{hunt:'done',training:'learned',provisionIndex:6,provisionStage:'active',provisionLoot:5});
  g.pinnedQuest='provision';
  g.drops.push({id:'boar-path-6',kind:'boar',x:852,y:466,coins:2,provision:6,lifetime:60});
  await enter(page,g);
  await page.keyboard.press('e');
  await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage[k]).quests.provisionLoot,SAVE_KEY)).toBe(6);
  await page.reload();
  await expect(page.locator('#world')).toBeFocused();
  await page.keyboard.press('j');
  await expect(page.locator('#cloth-note')).toHaveText(/6\/8.*풍차.*나루의 배달길/);
});

test('344 겹빛 숲의 가시등 무리가 비면 이끼뿔 쪽으로 길을 바꾼다',async({page})=>{
  const g=createGame('hunter');
  Object.assign(g.player,{x:446,y:-242,level:6});
  Object.assign(g.quests,{hunt:'done',training:'learned',well:'restored',provisionIndex:8,restore:'restored',forest:'scout',forestKills:2});
  g.pinnedQuest='forest';
  for(const m of g.monsters)if(['forest-briar','grove-briar'].includes(m.id))Object.assign(m,{health:0,respawn:37});
  await enter(page,g);
  const tracker=page.locator('#quest-tracker');
  await expect(tracker).toContainText('이끼뿔 무리 중심까지 30m');
  await page.keyboard.press('r');
  await expect(tracker).toContainText('가시등 무리 · 재등장 대기');
});

test('345 열두 번째 숲 조사에서 나루의 답장을 떠올린다',async({page})=>{
  const g=createGame('hunter');
  Object.assign(g.player,{x:293,y:-121,level:6});
  Object.assign(g.quests,{hunt:'done',training:'learned',well:'restored',provisionIndex:8,restore:'restored',forest:'scout',forestKills:12,horn:'done'});
  g.pinnedQuest='forest';
  await enter(page,g);
  await page.keyboard.press('j');
  await expect(page.locator('#scout-note')).toContainText('나루의 답장');
});

test('346 가시등 쪽에서 시계탑으로 갈 때 먼저 가운데 숲길에 합류한다',async({page})=>{
  const g=createGame('beast');
  Object.assign(g.player,{x:446,y:-242,level:7});
  Object.assign(g.quests,{hunt:'done',training:'learned',well:'restored',provisionIndex:8,restore:'restored',forest:'inspect',forestKills:16});
  g.pinnedQuest='forest';
  for(const m of g.monsters)if(m.habitat?.habitatId==='forest-briar')Object.assign(m,{health:0,respawn:28});
  await enter(page,g);
  await expect(page.locator('#quest-tracker')).toContainText('가운데 숲길에 합류');
});

test('347 빈 무리에서 재등장까지의 시간을 표시하고 돌아오면 지운다',async({page})=>{
  const g=createGame('knight');
  Object.assign(g.player,{x:1121,y:625,level:3});
  Object.assign(g.quests,{hunt:'done',training:'learned',provisionIndex:6,provisionStage:'active',provisionLoot:3});
  g.pinnedQuest='provision';
  for(const m of g.monsters)if(m.habitat?.habitatId==='boar-path')Object.assign(m,{health:0,respawn:m.id==='boar-path'?9:32});
  await enter(page,g);
  const tracker=page.locator('#quest-tracker');
  await expect(tracker).toContainText(/재등장 대기 \d+초\s이내/);
  await expect(tracker).not.toContainText('재등장 대기',{timeout:30000});
  await expect(tracker).toContainText('자루 조각');
});
