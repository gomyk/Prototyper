import {test,expect} from '@playwright/test';
import {SAVE_KEY,createGame,snapshot} from '../../src/state.js';

test('Google 계정별 저장 · 다른 브라우저에서 이어하기',async({browser,baseURL})=>{
  const files=new Map();
  let id=0;
  async function device(){
    const page=await browser.newPage({baseURL,viewport:{width:360,height:720}});
    await page.route('**/google-config.js',route=>route.fulfill({contentType:'text/javascript',body:"export const clientId='test'"}));
    await page.route('https://accounts.google.com/gsi/client',route=>route.fulfill({contentType:'text/javascript',body:`window.google={accounts:{oauth2:{initTokenClient:options=>({requestAccessToken(){options.callback({access_token:'test',scope:options.scope})}})}}}`}));
    await page.route('https://www.googleapis.com/**',async route=>{
      const req=route.request(),url=new URL(req.url());
      expect(req.headers().authorization).toBe('Bearer test');
      const key=url.pathname.split('/').pop();
      if(req.method()==='GET'){
        const json=key==='files'?{files:[...files.values()].map(f=>f.meta)}:files.get(key)[url.searchParams.has('alt')?'record':'meta'];
        return route.fulfill({json});
      }
      const [meta,record]=req.postData().split('\r\n').filter(s=>s.startsWith('{')).map(s=>JSON.parse(s));
      meta.id=key==='files'?String(++id):key;
      files.set(meta.id,{meta,record});
      return route.fulfill({json:meta});
    });
    await page.goto('/');
    await page.locator('#google-login').click();
    await expect(page.locator('#hero-source')).toContainText('Google Drive');
    return page;
  }
  const first=await device();
  await first.locator('#hero-name').fill('달빛');
  await first.getByRole('button',{name:'기사',exact:true}).click();
  await expect(first.locator('#arrival')).toBeVisible();
  await first.waitForTimeout(400);
  await first.locator('#arrival-next').click();
  await first.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
  await expect.poll(()=>files.get('1')?.record.data.arrival).toBe(1);
  const second=await device();
  await expect(second.locator('#hero-list button').first()).toContainText('동문 밖 수레 · 2/10');
  await second.locator('#hero-list button').first().click();
  await expect(second.locator('#arrival-page')).toContainText('2');
  await first.close();await second.close();
});
test('기존 저장 유지하고 새 캐릭터 생성',async({page})=>{
  await page.goto('/');
  await page.evaluate(([k,g])=>localStorage.setItem(k,JSON.stringify(g)),[SAVE_KEY,snapshot(createGame('hunter'))]);
  await page.reload();
  await page.locator('#sound-button').click();
  await page.locator('#switch-hero').click();
  await page.locator('#new-hero').click();
  await page.locator('#hero-name').fill('모래');
  await page.getByRole('button',{name:'기사',exact:true}).click();
  await expect(page.locator('#arrival')).toBeVisible();
  await page.reload();
  await expect(page.locator('#hero-list button')).toHaveCount(2);
  await page.locator('#hero-list button').filter({hasText:'사냥꾼'}).click();
  await expect(page.locator('#character-name')).toContainText('사냥꾼');
});

test('283 다른 캐릭터로 바꾸면 앞선 가방 선택과 마을 기록이 남지 않는다',async({page})=>{
  const first=createGame('knight'),second=createGame('hunter');
  Object.assign(first.quests,{hunt:'done',provisionIndex:6,horn:'done'});
  await page.addInitScript(([prefix,slots])=>{
    for(const s of slots)if(!localStorage.getItem(prefix+s.heroName))localStorage.setItem(prefix+s.heroName,JSON.stringify(s));
  },[SAVE_KEY+':hero:',[{...snapshot(first),heroName:'바다'},{...snapshot(second),heroName:'하늘'}]]);
  await page.goto('/');
  const choose=async name=>{
    await page.locator('#hero-list button').filter({hasText:name}).click();
    await expect(page.locator('#character-name')).toContainText(name);
  };
  await choose('바다');
  await page.locator('#journal-toggle').click();
  await page.locator('#toggle-memory').click();
  await page.locator('#memory-search').fill('내가 늦으면');
  await expect(page.locator('#memory-pages blockquote')).toBeVisible();
  await page.locator('#close-journal').click();
  await page.locator('#bag-toggle').click();
  await page.locator('#bag-filter').selectOption('gear');
  await page.locator('#bag-grid .filled').first().click();
  await expect(page.locator('#item-title')).not.toHaveText('가방');
  await page.locator('#close-bag').click();
  await page.locator('#bag-toggle').click();
  await expect(page.locator('#bag-filter')).toHaveValue('gear');
  await expect(page.locator('#item-title')).not.toHaveText('가방');
  await page.locator('#close-bag').click();
  await page.locator('#sound-button').click();
  await page.locator('#switch-hero').click();
  await choose('하늘');
  await page.locator('#bag-toggle').click();
  expect(await page.locator('#bag-filter').inputValue()).toBe('');
  await expect(page.locator('#item-title')).toHaveText('가방');
  await page.locator('#close-bag').click();
  await page.locator('#journal-toggle').click();
  await page.locator('#toggle-memory').click();
  await expect(page.locator('#memory-search')).toHaveValue('');
  await expect(page.locator('#memory-pages blockquote')).toHaveCount(0);
  await expect(page.locator('#memory-pages')).toContainText('우물가의 사냥꾼');
});
