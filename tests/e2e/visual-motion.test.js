import {test,expect} from '@playwright/test';
import {createGame,snapshot,SAVE_KEY} from '../../src/state.js';

test.use({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true});
test('304 동문으로 달릴 때 배경만 움직이고 발밑은 흔들리지 않는다',async({page})=>{
  const game=createGame('hunter');
  Object.assign(game.player,{x:440,y:465});
  game.quests.hunt='hunt';
  await page.addInitScript(([key,data])=>{
    localStorage.setItem(key,data);
    window.footfalls=[];
    const proto=CanvasRenderingContext2D.prototype,original=proto.drawImage;
    proto.drawImage=function(image,x,y,...rest){
      if(image.width===128 && image.height===128 && rest.length===2 && x<0 && y<0){
        const t=this.getTransform();
        const dx=t.e-this.canvas.width*.39,dy=t.f-this.canvas.height*.49;
        if(Math.abs(dx)<6 && Math.abs(dy)<6)window.footfalls.push([Math.round(t.e),Math.round(t.f)]);
      }
      return original.call(this,image,x,y,...rest);
    };
  },[SAVE_KEY,JSON.stringify(snapshot(game))]);
  await page.goto('/');
  const world=page.locator('#world');
  await expect(world).toBeFocused();
  const before=await world.getAttribute('data-camera');
  await page.keyboard.down('d');
  try{
    await page.waitForFunction(()=>+document.querySelector('#world').dataset.positionX>573);
  }finally{await page.keyboard.up('d');}
  expect(await world.getAttribute('data-camera')).not.toBe(before);
  const samples=await page.evaluate(()=>window.footfalls);
  expect(samples.length).toBeGreaterThan(5);
  expect([...new Set(samples.map(String))]).toEqual(['304,827']);
});
