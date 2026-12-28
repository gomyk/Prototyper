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
