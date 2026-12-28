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
