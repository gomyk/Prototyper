import {test,expect} from '@playwright/test';
import {createGame, snapshot, SAVE_KEY, maxHealth} from '../../src/state.js';

async function encounter(page,id='hunter') {
  const g=createGame(id);
  Object.assign(g.quests,{training:'learned',secondSkill:true});
  Object.assign(g.player,{level:10,x:1338,y:685,learned:['opener','breath','sweep']});
  g.player.health=maxHealth(g.player);
  g.player.slots[2]='opener';
  g.player.slots[5]='breath';
  await page.addInitScript(([key,data])=>localStorage.setItem(key,data),[SAVE_KEY,JSON.stringify(snapshot(g))]);
  await page.goto('/');
  await expect(page.locator('#target-health')).toBeVisible({timeout:30000});
}
for(const touch of [true,false])test('235 '+(touch?'터치 수련':'PC 직업')+' 공격 기술만 누르면 연속 타격, 취소 후 중지',async({browser})=>{
  const p=await browser.newPage({isMobile:touch,hasTouch:touch,viewport:touch?{width:320,height:640}:{width:1280,height:800}});
  try{
    await encounter(p);
    const health=()=>p.locator('#target-health').evaluate(el=>el.value);
    const button=p.locator('#attack-button');
    await expect(button).toHaveAttribute('aria-pressed','false');
    const before=await health();
    if(touch)await p.tap('#slot-3-button');
    else await p.keyboard.press('1');
    await expect(button).toHaveAttribute('aria-pressed','true');
    await expect(button).toContainText('공격 중');
    const first=await health();
    expect(first).toBeLessThan(before);
    await expect.poll(health).toBeLessThan(first);
    const second=await health();
    await expect.poll(health).toBeLessThan(second);
    if(touch)await p.tap('#cancel-action');
    else await p.keyboard.press('Escape');
    await expect(button).toHaveAttribute('aria-pressed','false');
    const end=await health();
    await p.waitForTimeout(2600);
    expect(await health()).toBe(end);
  }finally{await p.close();}
});
