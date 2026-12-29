import {test,expect} from '@playwright/test';
import {createGame,SAVE_KEY,snapshot} from '../../src/state.js';

test.use({isMobile:true,hasTouch:true});
test('274 좁은 가로 화면의 대상 정보와 집중 사냥 표시가 조작을 가리지 않는다',async({page})=>{
  const g=createGame('knight');
  Object.assign(g.player,{x:815,y:362});
  g.quests.hunt='hunt';
  await page.setViewportSize({width:568,height:320});
  await page.addInitScript(([key,data])=>localStorage.setItem(key,data),[SAVE_KEY,JSON.stringify(snapshot(g))]);
  await page.goto('/');
  await expect(page.locator('#world')).toBeFocused();
  await page.locator('#auto-button').tap();
  await expect(page.locator('#target-banner')).toBeVisible();
  await expect(page.locator('#auto-status')).toBeVisible();
  for(const [width,height] of [[568,320],[640,360],[740,360],[844,390]]){
    await page.setViewportSize({width,height});
    const beat=page.locator("#attack-progress");
    await expect(beat).toHaveCSS("appearance","none");
    expect((await beat.boundingBox()).height).toBeGreaterThanOrEqual(7);
    expect((await page.locator("#attack-button").boundingBox()).height).toBeGreaterThanOrEqual(44);
    const overlaps=await page.evaluate(()=>{
      const bounds=selector=>document.querySelector(selector).getBoundingClientRect();
      const pairs=[['.vitals','#target-banner'],['.vitals','#zone'],['#zone','#target-banner'],
        ['#quest-tracker','#skill-bar'],['#quest-tracker','#toast'],['#target-banner','#map-toggle'],['#auto-status','.quick-menu'],['#auto-status','#skill-bar'],['#auto-status','#attack-time']];
      return pairs.filter(([a,b])=>{
        const x=bounds(a),y=bounds(b);
        return x.right>y.left && y.right>x.left && x.top<y.bottom && y.top<x.bottom;
      });
    });
    expect(overlaps, String(width)).toEqual([]);
  }
});

test('275 일지와 마을 기록의 마지막 항목에서도 헤더가 닿고 바로 닫힌다',async({page})=>{
  const g=createGame('hunter');
  g.player.level=8;
  Object.assign(g.quests,{hunt:'done',provisionIndex:8,restore:'restored',forest:'inspect',well:'restored',training:'learned'});
  await page.setViewportSize({width:568,height:320});
  await page.addInitScript(([key,data])=>localStorage.setItem(key,data),[SAVE_KEY,JSON.stringify(snapshot(g))]);
  await page.goto('/');
  await expect(page.locator('#world')).toBeFocused();
  for(const [width,height] of [[568,320],[320,568]]){
    await page.setViewportSize({width,height});
    await page.locator('#journal-toggle').tap();
    for(const panel of ['journal-pages','memory-pages']){
      if(panel==='memory-pages')await page.locator('#toggle-memory').tap();
      const visible=await page.locator('#'+panel).evaluate(el=>{
        el.scrollTop=el.scrollHeight;
        const close=document.querySelector('#close-journal');
        const box=close.getBoundingClientRect();
        return {close:document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)===close,
          overflow:el.closest('dialog').scrollHeight-el.closest('dialog').clientHeight,
          x:el.scrollWidth-el.clientWidth};
      });
      expect(visible).toEqual({close:true,overflow:0,x:0});
    }
    await page.locator('#close-journal').tap();
    await expect(page.locator('#world')).toBeFocused();
  }
});

test('278 작은 세로 화면에서 그린 몬스터 이름 전체가 대상창과 메뉴 밖에 놓인다',async({page})=>{
  const g=createGame('knight');
  Object.assign(g.player,{level:7,x:815,y:362,health:80});
  Object.assign(g.quests,{hunt:'hunt',huntLoot:15,huntKills:16});
  await page.setViewportSize({width:320,height:568});
  await page.addInitScript(([key,data])=>{
    localStorage.setItem(key,data);
    window.plates=[];
    const rect=CanvasRenderingContext2D.prototype.fillRect;
    CanvasRenderingContext2D.prototype.fillRect=function(x,y,w,h){
      if(this.fillStyle==='#292929' && w===30 && h===3){
        const t=this.getTransform(), scene=document.querySelector('#world').getBoundingClientRect();
        const left=scene.left+(t.a*x+t.e)*scene.width/this.canvas.width;
        const top=scene.top+(t.d*y+t.f)*scene.height/this.canvas.height;
        for(const name of this.drawnNames??[]){
          if(left<name.cx+name.w && left+w*t.a*scene.width/this.canvas.width>name.cx-name.w &&
            top<name.cy+name.h && top+h*t.d*scene.height/this.canvas.height>name.cy-name.h)name.cover.push('player HP');
        }
        this.drawnNames=[];
      }
      return rect.call(this,x,y,w,h);
    };
    const draw=CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText=function(text,x,y,...args){
      if(/^Lv\. \d+ /.test(text) && this.textBaseline==='middle' && x===0 && y===0){
        const t=this.getTransform(), scene=document.querySelector('#world').getBoundingClientRect();
        const sx=scene.width/this.canvas.width,sy=scene.height/this.canvas.height;
        const w=(this.measureText(text).width/2+9)*t.a*sx,h=9*t.d*sy;
        const cx=t.e*sx+scene.left,cy=t.f*sy+scene.top;
        const cover=[...document.querySelectorAll('.vitals,#target-banner,#zone,#map-toggle,.quick-menu,#quest-tracker,#skill-bar')].filter(el=>{
          const r=el.getBoundingClientRect();
          return r.width && getComputedStyle(el).visibility==='visible' &&
            cx+w>r.left && cx-w<r.right && cy+h>r.top && cy-h<r.bottom;
        }).map(el=>el.id||el.className);
        window.plates.push({text,cx,cy,cover});
        (this.drawnNames??=[]).push({cx,cy,w,h,cover});
      }
      return draw.call(this,text,x,y,...args);
    };
  },[SAVE_KEY,JSON.stringify(snapshot(g))]);
  await page.goto('/');
  await expect(page.locator('#world')).toBeFocused();
  await page.locator('#auto-button').tap();
  await expect(page.locator('#target-banner')).toBeVisible();
  await page.evaluate(()=>{window.plates=[];});
  await page.waitForFunction(()=>window.plates.length>=8);
  expect(await page.evaluate(()=>window.plates.filter(p=>p.cover.length))).toEqual([]);
});

test('285 포석길에서 자연 회복 시간이 줄어들고 체력이 가득 차면 사라진다',async({page})=>{
  const g=createGame('knight');
  Object.assign(g.player,{health:79,x:846,y:465});
  g.quests.hunt='hunt';
  await page.setViewportSize({width:320,height:568});
  await page.addInitScript(([key,data])=>localStorage.setItem(key,data),[SAVE_KEY,JSON.stringify(snapshot(g))]);
  await page.goto('/');
  const tag=page.locator('#combat-status');
  await expect(tag).toHaveText(/^회복 [1-7]초$/);
  await expect(tag).toBeInViewport({ratio:1});
  const initial=await tag.textContent();
  await expect(tag).not.toHaveText(initial);
  await expect(tag).toBeHidden({timeout:16000});
  await expect(page.locator('#health-meter')).toHaveAttribute('value','120');
});

test('286 상처 입은 첫 순찰자는 길에서 회복 후 다음 사냥 안내를 받는다',async({page})=>{
  const g=createGame('knight');
  Object.assign(g.player,{health:53,x:846,y:465});
  Object.assign(g.quests,{hunt:'hunt',huntKills:1,huntLoot:1});
  await page.setViewportSize({width:320,height:568});
  await page.addInitScript(([key,data])=>localStorage.setItem(key,data),[SAVE_KEY,JSON.stringify(snapshot(g))]);
  await page.goto('/');
  const tracker=page.locator('#quest-tracker');
  await expect(tracker).toContainText('포석길에서 체력 회복 중');
  await expect(tracker).toBeInViewport({ratio:1});
  await expect(tracker).toContainText('적 가까이에서 기본 공격 시작',{timeout:17000});
  await expect(page.locator('#combat-status')).toBeHidden();
  await expect(tracker).toContainText('장작 1 / 16');
});

test('288 포석길로 따라온 두 적과 멈춘 뒤 교전을 구분한다',async({page})=>{
  const g=createGame('knight');
  Object.assign(g.player,{x:846,y:465});
  for(const m of g.monsters.filter(m=>['wolf-west','wolf-north'].includes(m.id))){
    m.target='player';
    m.threat.player=1;
    m.y=265;
  }
  await page.setViewportSize({width:320,height:568});
  await page.addInitScript(([k,v])=>{
    localStorage.setItem(k,v);
    window.chase=[];
    new MutationObserver(()=>{
      const label=document.querySelector('#combat-status');
      if(label && !label.hidden && window.chase.at(-1)!==label.innerText)window.chase.push(label.innerText);
    }).observe(document,{childList:true,subtree:true});
  },[SAVE_KEY,JSON.stringify(snapshot(g))]);
  await page.goto('/');
  await expect.poll(()=>page.evaluate(()=>window.chase)).toContain('추격 ×2');
  await expect(page.locator('#combat-status')).toHaveText('전투 중');
});

test('295 늑대가 휘두르기 직전 회피하면 체력 손실 없이 회피 한 번',async({page})=>{
  const g=createGame('knight');
  const wolf=g.monsters.find(m=>m.id==='wolf-west');
  for(const m of g.monsters)if(m!==wolf)Object.assign(m,{health:0,respawn:25});
  Object.assign(g.player,{x:wolf.x+26,y:wolf.y});
  g.quests.hunt='hunt';
  Object.assign(wolf,{target:'player',threat:{player:1}});
  await page.setViewportSize({width:320,height:568});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.addInitScript(([k,v])=>{
    localStorage.setItem(k,v);
    // React to the visible windup rather than racing the short animation over CDP.
    const observer=new MutationObserver(()=>{
      if(document.getElementById('target-state')?.textContent==='공격 준비'){
        observer.disconnect();
        document.getElementById('dodge-button').click();
      }
    });
    observer.observe(document,{childList:true,subtree:true});
  },[SAVE_KEY,JSON.stringify(snapshot(g))]);
  await page.goto('/');
  const label=page.locator('.combat-number[data-outcome=evade]');
  await expect(label).toHaveText('회피');
  await expect(label).toBeInViewport({ratio:1});
  await expect(page.locator('#health-meter')).toHaveAttribute('value',String(g.player.health));
  await expect(label).toHaveCount(0);
});

test('301 작은 세로·가로의 메뉴 그림 아래 한 줄 제목과 터치 영역',async({page})=>{
  const g=createGame('knight');
  await page.setViewportSize({width:568,height:320});
  await page.addInitScript(([k,v])=>localStorage.setItem(k,v),[SAVE_KEY,JSON.stringify(snapshot(g))]);
  await page.goto('/');
  await expect(page.locator('#world')).toBeFocused();
  for(const [width,height] of [[568,320],[320,568]]){
    await page.setViewportSize({width,height});
    const checks=await page.locator('.quick-menu button').evaluateAll(buttons=>buttons.map(b=>{
      const rect=b.getBoundingClientRect();
      const icon=b.querySelector('canvas').getBoundingClientRect();
      const text=b.querySelector('span').getBoundingClientRect();
      const skills=document.getElementById('skill-bar').getBoundingClientRect();
      return icon.width>0 && icon.bottom<=text.top && text.height===14 && rect.height>=44 &&
        text.left>=rect.left && text.right<=rect.right && rect.bottom<=skills.top;
    }));
    expect(checks).toEqual(Array(5).fill(true));
    await page.locator('#journal-toggle').tap();
    await expect(page.locator('#journal-dialog')).toBeVisible();
    await page.locator('#close-journal').tap();
    await page.locator('#bag-toggle').tap();
    await expect(page.locator('#bag-dialog')).toBeVisible();
    await page.locator('#close-bag').tap();
  }
});

test('303 회전 후 작은 지도 경로가 두 배 해상도와 부드러운 축소를 유지한다',async({page})=>{
  const g=createGame('knight');
  g.quests.hunt='hunt';
  await page.setViewportSize({width:320,height:568});
  await page.addInitScript(([k,v])=>localStorage.setItem(k,v),[SAVE_KEY,JSON.stringify(snapshot(g))]);
  await page.goto('/');
  const map=page.locator('#mini-map');
  await expect(page.locator('#world')).toBeFocused();
  for(const [width,height] of [[320,568],[568,320]]){
    await page.setViewportSize({width,height});
    await expect(map).toHaveCSS('image-rendering','auto');
    await expect.poll(()=>map.evaluate(c=>[c.width/c.clientWidth,c.height/c.clientHeight])).toEqual([2,2]);
    await map.tap();
    await expect(page.locator('#large-map')).toBeVisible();
    await page.getByRole('button',{name:'큰 지도 닫기'}).tap();
    await expect(page.locator('#world')).toBeFocused();
  }
});

test('408 전투 중 세로 순찰 카드에 두 자리 수량과 조작이 함께 보인다',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  const g=createGame('knight');
  Object.assign(g.player,{x:840,y:365});
  Object.assign(g.quests,{hunt:'hunt',huntLoot:11,huntKills:11});
  await page.addInitScript(([key,data])=>localStorage.setItem(key,data),[SAVE_KEY,JSON.stringify(snapshot(g))]);
  await page.goto('/');
  await page.locator('#auto-button').tap();
  const cue=page.locator('.tracked .patrol-cue');
  await expect(cue).toBeVisible();
  await expect(cue).toHaveText('장작 자동 줍기');
  const button=page.locator('.tracked .objective-open');
  expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
  expect(await page.locator('.tracked p').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  await button.tap();
  await expect(page.locator('#close-journal')).toBeVisible();
});
