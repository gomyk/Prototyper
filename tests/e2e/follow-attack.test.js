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

test('236 작은 화면 치명타와 피격이 동시에 떠도 글자 영역 분리',async({page})=>{
  await page.setViewportSize({width:320,height:640});
  await page.goto('/src/guide.html');
  await page.addStyleTag({url:'/src/styles.css'});
  const failures=await page.evaluate(async()=>{
    const {createCombatTextLayer,showCombatText}=await import('/src/combat-text.js');
    const layer=document.createElement('div');
    layer.style='position:fixed;left:0;top:0;width:320px;height:640px';
    document.body.append(layer);
    const failures=[];
    for(const reduced of [true,false])for(const zoom of [1,1.25,1.75])for(const x of [18,160,302]){
      const g={effects:[],effectSerial:0};
      const draw=createCombatTextLayer(layer);
      const enemy={kind:'elite',x:x/zoom,y:350/zoom};
      const player={classId:'hunter',x:enemy.x+(x>160?-30:30),y:enemy.y};
      showCombatText(g,enemy,62,'skill','crit');
      showCombatText(g,player,15,'hurt','crush');
      showCombatText(g,enemy,23,'hit');
      for(const progress of [.01,.13,.35,.72,.98]){
        for(const e of g.effects)e.life=e.duration*(1-progress);
        draw(g.effects,{x:0,y:0,zoom},reduced);
        const rects=[...layer.children].map(el=>el.getBoundingClientRect());
        if(rects.length!==3)failures.push('missing');
        for(const [i,a] of rects.entries()){
          if(a.left<0||a.right>320)failures.push('edge');
          for(const b of rects.slice(i+1))
            if(a.left<b.right && a.right>b.left && a.top<b.bottom && a.bottom>b.top)
              failures.push({x,zoom,reduced,progress});
        }
      }
      layer.replaceChildren();
    }
    return failures;
  });
  expect(failures).toEqual([]);
});

test('237 방패 도발 거리 대기에서 같은 대상 첫 타격까지 이어진다',async({page})=>{
  const g=createGame('knight');
  g.quests.training='learned';
  Object.assign(g.player,{x:1266,y:685});
  for(const m of g.monsters)if(m.kind!=='elite')Object.assign(m,{health:0,respawn:25});
  await page.addInitScript(([key,data])=>localStorage.setItem(key,data),[SAVE_KEY,JSON.stringify(snapshot(g))]);
  await page.goto('/');
  await expect(page.locator('#target-info')).toContainText('우두머리',{timeout:30000});
  await page.evaluate(()=>{
    window.attackStates=[];
    const button=document.querySelector('#attack-button span');
    new MutationObserver(()=>attackStates.push(button.textContent)).observe(button,{childList:true});
  });
  await page.keyboard.press('1');
  await expect.poll(()=>page.evaluate(()=>attackStates)).toContain('거리 대기');
  await expect(page.locator('#attack-button')).toContainText('공격 중');
  await expect.poll(()=>page.locator('#target-health').evaluate(el=>el.value)).toBeLessThan(175);
  await page.keyboard.press('Escape');
  await expect(page.locator('#attack-button')).toContainText('기본 공격');
});

test('239 피격 피해가 확대된 우두머리 이름표를 가리지 않는다',async({page})=>{
  await page.goto('/src/guide.html');
  await page.addStyleTag({url:'/src/styles.css'});
  const conflicts=await page.evaluate(async()=>{
    const {createCombatTextLayer,showCombatText}=await import('/src/combat-text.js');
    const layer=document.createElement('div');
    layer.style='position:fixed;left:0;top:0;width:640px;height:520px';
    document.body.append(layer);
    const g={effects:[],effectSerial:0};
    const draw=createCombatTextLayer(layer);
    const player={classId:'hunter',x:1350,y:685};
    showCombatText(g,player,26,'hurt');
    const conflicts=[];
    for(const zoom of [1,1.5,2]){
      const y=player.y-g.effects[0].head-35/zoom;
      const camera={x:1200,y:y-210/zoom,zoom};
      const plate={left:1320,right:1440,top:y-10,bottom:y+10};
      draw(g.effects,camera,false,[plate]);
      const rect=layer.firstElementChild.getBoundingClientRect();
      if(rect.right>120*zoom && rect.left<240*zoom && rect.top<210+10*zoom && rect.bottom>210-10*zoom)
        conflicts.push(zoom);
    }
    return conflicts;
  });
  expect(conflicts).toEqual([]);
});
