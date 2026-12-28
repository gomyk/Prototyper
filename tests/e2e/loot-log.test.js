import {test,expect} from '@playwright/test';
import {createGame,snapshot,SAVE_KEY} from '../../src/state.js';

for(const auto of [true,false])test('240 '+(auto?'집중 사냥':'직접 조사')+' 획득 아이콘과 이름, 수량, 만료',async({page})=>{
  await page.setViewportSize(auto?{width:320,height:640}:{width:1280,height:800});
  const g=createGame('knight');
  Object.assign(g.player,{x:850,y:465});
  g.drops.push({id:'wolf-1',kind:'wolf',x:853,y:466,coins:2,charm:true,lifetime:60});
  await page.addInitScript(([key,data])=>localStorage.setItem(key,data),[SAVE_KEY,JSON.stringify(snapshot(g))]);
  await page.goto('/');
  await expect(page.locator('#world')).toBeFocused({timeout:40000});
  await page.keyboard.press(auto?'r':'e');
  const rows=page.locator('#loot-log li');
  await expect(rows).toHaveText(['잿빛 털가죽+1','낡은 부적+1','동전+2']);
  await expect(rows.locator('canvas')).toHaveCount(3);
  expect((await rows.first().boundingBox()).x).toBeLessThan(24);
  await expect(rows).toHaveCount(0,{timeout:10000});
});
