import {test,expect} from '@playwright/test';
import {createGame,SAVE_KEY,snapshot} from '../../src/state.js';

async function start(page,x,y,stage='offer'){
  const g=createGame('hunter');
  Object.assign(g.player,{x,y,level:10});
  Object.assign(g.quests,{hunt:'done',provisionIndex:8,well:'restored',restore:'restored',forest:'done',apiary:stage});
  if(stage!=='offer')g.pinnedQuest='apiary';
  await page.addInitScript(([key,data])=>{if(!localStorage[key])localStorage[key]=JSON.stringify(data)},[SAVE_KEY,snapshot(g)]);
  await page.goto('/');
  await expect(page.locator('#world')).toBeFocused();
}

for(const [from,x,y,axis,key,goal] of [['바람목 초지',2110,3200,'x','ArrowRight',2570],['갈대 물길',3810,1980,'y','ArrowDown',2480]]){
  test(from+'에서 걸어서 들꽃 고개에 진입하고 위치를 저장한다',async({page})=>{
    test.setTimeout(110000);
    await page.setViewportSize({width:740,height:480});
    await start(page,x,y);
    await expect(page.locator('#region')).toContainText(from);
    await page.keyboard.down(key);
    try{
      await page.waitForFunction(({axis,goal})=>Number(document.querySelector('#world').getAttribute('data-position-'+axis))>=goal,{axis,goal},{timeout:30000});
    }finally{await page.keyboard.up(key)}
    await expect(page.locator('#region')).toContainText('들꽃 고개');
    await page.reload();
    await expect(page.locator('#world')).toBeFocused();
    await expect(page.locator('#region')).toContainText('들꽃 고개');
    await expect(page.locator('[data-quest="apiary"]').first()).toBeAttached();
  });
}

test('가판대 그림 클릭으로 시작하고 568×320에서도 의뢰 버튼 전체가 보인다',async({page})=>{
  await page.setViewportSize({width:568,height:320});
  await start(page,3250,3152);
  const world=page.locator('#world');
  const [x,y,zoom]=(await world.getAttribute('data-camera')).split(',').map(Number);
  const box=await world.boundingBox();
  await page.mouse.click(box.x+(3250-x)*zoom,box.y+(3020-y)*zoom);
  const button=page.locator('[data-place-action="apiary-accept"]');
  await expect(page.locator('#place-icon')).toHaveAttribute('data-landmark','apiary');
  await expect(button).toBeVisible();
  await expect(button).toBeInViewport({ratio:.99});
  await page.locator('#talk-all').click();
  await expect(page.locator('#place-text')).toHaveClass(/reading-all/);
  await expect(button).toBeInViewport({ratio:.99});
  expect(await button.evaluate(el=>{
    const box=el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(box.x+box.width/2,box.bottom-2));
  })).toBe(true);
  await button.click();
  await expect(page.locator('#quest-list .tracked strong')).toHaveText('벌들의 물그릇');
  await expect.poll(()=>page.evaluate(key=>JSON.parse(localStorage[key]).quests.apiary,SAVE_KEY)).toBe('water');
});

test('세로 도감에 들꽃 고개 지도와 네 무리의 정보가 있다',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await page.goto('/src/guide.html#field');
  await page.locator('[data-zone="meadow"]').click();
  await expect(page.locator('#pins button')).toHaveCount(4);
  await expect.poll(()=>page.locator('#plate').evaluate(img=>img.naturalWidth)).toBe(756);
  await page.locator('#pack-list button').last().click();
  await expect(page.locator('#pack')).toContainText('무리 4');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('들꽃 고개 타일의 접합, 회색 변환, 넓은 화면 재사용을 확인한다',async({page})=>{
  await page.goto('/src/meadow-art.js');
  const result=await page.evaluate(async()=>{
    const {meadowImages,meadowArt}=await import('/src/meadow-art.js');
    const images={};
    await Promise.all(Object.entries(meadowImages).map(async([key,src])=>{
      const img=images[key]=new Image();
      img.src=src;await img.decode();
    }));
    const art=meadowArt(images);
    const canvas=document.createElement('canvas');
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    let made=0;
    const create=document.createElement.bind(document);
    document.createElement=(tag,...args)=>{
      if(tag==='canvas')made++;
      return create(tag,...args);
    };
    function draw(w,h,zoom,lit,dx=0){
      canvas.width=w;canvas.height=h;
      const left=Math.round(2600*zoom)+dx,top=Math.round(2680*zoom);
      ctx.setTransform(zoom,0,0,zoom,-left,-top);
      art.floor(ctx,{left:left/zoom,top:top/zoom,right:(left+w)/zoom,bottom:(top+h)/zoom},lit,false);
      return ctx.getImageData(0,0,w,h).data;
    }
    const base=draw(1920,1080,.91,true);
    const before=made;
    const shifted=draw(1920,1080,.91,true,1);
    const redraws=made-before;
    let holes=0,changes=0,grayColor=0;
    for(let i=0;i<base.length;i+=4){
      if(base[i+3]<255)holes++;
      if(i%(1920*4)!==0 && Math.abs(base[i]-shifted[i-4])>2)changes++;
    }
    for(const scale of [1.3,1.75]){
      const gray=draw(940,800,scale,false);
      for(let i=0;i<gray.length;i+=4){
        if(gray[i+3]<255)holes++;
        if(Math.abs(gray[i]-gray[i+1])+Math.abs(gray[i]-gray[i+2])>2)grayColor++;
      }
    }
    return {redraws,holes,changes,grayColor};
  });
  expect(result).toEqual({redraws:0,holes:0,changes:0,grayColor:0});
});

test('383 바람뿔 샛길은 재접속 후에도 양쪽에서 걸어서 지나간다',async({page})=>{
  await page.setViewportSize({width:568,height:320});
  await start(page,2120,3640,'water');
  const world=page.locator('#world');
  for(const [key,goal] of [['ArrowRight',2620],['ArrowLeft',2140]]){
    await page.keyboard.down(key);
    try{
      await page.waitForFunction(({key,goal})=>{
        const x=Number(document.querySelector('#world').dataset.positionX);
        return key==='ArrowRight'?x>=goal:x<=goal;
      },{key,goal},{timeout:35000});
    }finally{await page.keyboard.up(key)}
    await page.waitForTimeout(650);
    await expect(page.locator('#region')).toContainText(key==='ArrowRight'?'들꽃 고개':'정예 구역');
    if(key==='ArrowRight'){
      await page.reload();
      await expect(world).toBeFocused();
      await expect(page.locator('#region')).toContainText('들꽃 고개');
      await expect(page.locator('#quest-list .tracked strong')).toHaveText('벌들의 물그릇');
    }
  }
});

test('384 물그릇을 탭해서 물을 붓고 재접속하면 가판대로 안내한다',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await start(page,3980,3826,'water');
  const world=page.locator('#world');
  const tapDish=async()=>{
    const [x,y,z]=(await world.getAttribute('data-camera')).split(',').map(Number);
    await world.click({position:{x:(3927-x)*z,y:(3781-y)*z}});
  };
  await tapDish();
  const action=page.locator('[data-place-action="apiary-water"]');
  await expect(page.locator('#place-icon')).toHaveAttribute('data-landmark','hive');
  await expect(action).toContainText('돌을 놓고 물 붓기');
  await page.setViewportSize({width:568,height:320});
  await expect(action).toBeInViewport({ratio:.99});
  await action.click();
  await expect.poll(()=>page.evaluate(key=>JSON.parse(localStorage[key]).quests.apiary,SAVE_KEY)).toBe('report');
  await page.reload();
  await expect(world).toBeFocused();
  await expect(page.locator('#quest-list')).toContainText('답장');
  await tapDish();
  await expect(page.locator('#place-text')).toContainText('물을 마시고');
  await expect(action).toHaveCount(0);
});

test('388 이동 중 남은 거리가 바뀌어도 누른 일지 버튼으로 바로 열린다',async({browser})=>{
  const page=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true});
  try{
    await start(page,2375,3640,'water');
    const button=page.locator('.objective-open');
    const hint=page.locator('.tracked .objective-hint');
    await expect(hint).toHaveText(/^남은 거리 약 [0-9]+m$/);
    const stick=await page.locator('#touch-stick').boundingBox();
    const rect=await button.boundingBox();
    const move={id:1,x:stick.x+stick.width*.84,y:stick.y+stick.height*.5};
    const finger={id:2,x:rect.x+rect.width*.5,y:rect.y+rect.height*.5};
    const session=await page.context().newCDPSession(page);
    const send=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
    await send('touchStart',move);
    await send('touchStart',move,finger);
    const before=await hint.textContent();
    await expect(hint).not.toHaveText(before,{timeout:5000});
    await send('touchEnd',finger);
    await send('touchEnd');
    await expect(page.locator('#journal-dialog')).toBeVisible();
    await expect(page.locator('#journal-dialog')).toContainText('벌들의 물그릇');
  }finally{await page.close()}
});

test('390 전체 지도에서 지역명과 선택 의뢰 목적지 하나를 함께 본다',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await page.addInitScript(()=>{
    const paint=CanvasRenderingContext2D.prototype.fillText;
    window.regionNames=[];
    CanvasRenderingContext2D.prototype.fillText=function(text,...args){
      if(this.canvas.id==='large-map' && !window.regionNames.includes(text))window.regionNames.push(text);
      return paint.call(this,text,...args);
    };
  });
  await start(page,2375,3640,'water');
  await page.locator('#map-toggle').click();
  await expect(page.locator('#map-goal')).toHaveAttribute('data-category','side');
  await expect(page.locator('.map-side')).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>window.regionNames)).toContain('들꽃 고개');
  // Count distinct purple clusters. The current leg is already a dotted line.
  const pins=await page.locator('#large-map').evaluate(el=>{
    const {width:w,height:h}=el;
    const buf=el.getContext('2d').getImageData(0,0,w,h).data;
    const columns=new Set();
    for(let i=0;i<buf.length;i+=4){
      if(buf[i]===224 && buf[i+1]===186 && buf[i+2]===255)columns.add((i/4)%w);
    }
    return (Math.max(...columns)-Math.min(...columns))*el.clientWidth/w;
  });
  expect(pins).toBeGreaterThan(8);
  expect(pins).toBeLessThan(22);
  await expect.poll(()=>page.evaluate(()=>window.regionNames)).toContain('100 m');
  await page.locator('#map-zoom').click();
  await expect.poll(()=>page.evaluate(()=>window.regionNames)).toContain('10 m');
});

test('393 벌통에서 물을 부으면 일지 그림도 가판대로 바뀐다',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await start(page,3980,3826,'water');
  const seal=page.locator('#journal-page .journal-seal');
  await page.locator('.objective-open').click();
  await expect(seal).toHaveAttribute('data-landmark','hive');
  await page.keyboard.press('Escape');
  await expect(page.locator('#world')).toBeFocused();
  await page.keyboard.press('e');
  await page.locator('[data-place-action="apiary-water"]:not([aria-disabled=true])').click();
  await page.locator('.objective-open').click();
  await expect(seal).toHaveAttribute('data-landmark','apiary');
  await expect(seal).toBeInViewport({ratio:1});
  await expect(page.locator('#journal-page')).toContainText('답장');
});
