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

import {KNIGHT_MOTION} from '../../src/presentation-atlases.js';
test('305 스틱 1/3과 전속력으로 같은 거리를 걸으면 같은 순서로 발을 디딘다',async({page})=>{
  const g=createGame('knight');
  Object.assign(g.player,{x:444,y:465});
  await page.addInitScript(([key,data,frames])=>{
    localStorage.setItem(key,data);
    window.steps=[];
    const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage;
    proto.drawImage=function(img,x,y,w,h,...args){
      if(args.length===4){
        const frame=frames.findIndex(f=>f[0]===x && f[1]===y && f[2]===w && f[3]===h);
        if(frame>=0 && window.steps.at(-1)!==frame)window.steps.push(frame);
      }
      return draw.call(this,img,x,y,w,h,...args);
    };
  },[SAVE_KEY,JSON.stringify(snapshot(g)),KNIGHT_MOTION]);
  await page.goto('/');
  const world=page.locator('#world');
  await expect(world).toBeFocused();
  const box=await page.locator('#touch-stick').boundingBox();
  const cdp=await page.context().newCDPSession(page);
  for(const amount of [1/3,1]){
    const start=Number(await world.getAttribute('data-position-x'));
    await page.evaluate(()=>window.steps=[]);
    const touch={x:box.x+box.width*(.5+.34*amount),y:box.y+box.height/2,id:1};
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[touch]});
    try{
      await page.waitForFunction(x=>Number(document.querySelector('#world').dataset.positionX)>=x+82,start);
    }finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
    await page.waitForFunction(()=>window.steps.at(-1)===11);
    const frames=await page.evaluate(()=>window.steps.filter(f=>f!==11));
    expect(frames.slice(0,5)).toEqual([0,1,2,3,0]);
    const end=Number(await world.getAttribute('data-position-x'));
    expect(Math.abs(frames.length-1-(end-start)/20)).toBeLessThan(2);
  }
});

test('306 복원 전후 원화에서 보행 경계는 두 발 사이의 투명한 틈을 지난다',async({page})=>{
  await page.goto('/src/walk-cycle.js');
  const cuts=await page.evaluate(async()=>{
    const {bootCuts}=await import('/src/walk-cycle.js');
    const {SPRITES}=await import('/src/scene-art-layout.js');
    const peaks={};
    for(const file of ['village-people','people-restored']){
      const image=new Image();
      image.src='/src/art/'+file+'.png';
      await image.decode();
      const strip=document.createElement('canvas');
      strip.width=3;
      const ctx=strip.getContext('2d',{willReadFrequently:true});
      for(const [key,[depth,split]] of Object.entries(bootCuts)){
        const [x,y,,h]=SPRITES[key].source;
        strip.height=depth;
        ctx.drawImage(image,x+split-1,y+h-depth,3,depth,0,0,3,depth);
        peaks[file+'/'+key]=Math.max(...ctx.getImageData(0,0,3,depth).data.filter((_,i)=>i%4===3));
      }
    }
    return peaks;
  });
  expect(Object.keys(cuts)).toHaveLength(10);
  for(const [key,peak] of Object.entries(cuts))expect(peak,key).toBeLessThan(16);
});

test('307 상태창 초상화는 레벨 위에 정사각형으로 남는다',async({page})=>{
  const game=createGame('knight');
  game.quests.hunt='hunt';
  await page.addInitScript(([key,data])=>localStorage.setItem(key,data),[SAVE_KEY,JSON.stringify(snapshot(game))]);
  await page.goto('/');
  await expect(page.locator('#world')).toBeFocused();
  const portrait=page.locator('#hud-portrait');
  await expect(portrait).toHaveAttribute('data-portrait','knight');
  for(const [width,height] of [[320,568],[390,844],[568,320],[1280,800]]){
    await page.setViewportSize({width,height});
    const face=await portrait.boundingBox();
    const level=await page.locator('#level-info').boundingBox();
    expect(face.width).toBeGreaterThanOrEqual(32);
    expect(Math.abs(face.width-face.height)).toBeLessThan(1);
    expect(face.y+face.height).toBeLessThanOrEqual(level.y+.1);
    expect(Math.abs(face.x+face.width/2-level.x-level.width/2)).toBeLessThan(1);
  }
});

test('308 사격 불꽃은 명중한 화살이 도착할 때만 나타난다',async({page})=>{
  await page.goto('/src/renderer.js');
  const result=await page.evaluate(async()=>{
    const {drawEffects}=await import('/src/renderer.js');
    const {basicAttack}=await import('/src/combat.js');
    const {createGame}=await import('/src/state.js');
    const canvas=document.createElement('canvas');
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    return [0,.99].map(roll=>{
      const game=createGame('hunter'),m=game.monsters[0];
      Object.assign(game.player,{x:m.x-90,y:m.y});
      m.level=6;
      game.accuracyRandom=()=>roll;
      basicAttack(game,m);
      return [.05,.18,.4].map(age=>{
        ctx.clearRect(0,0,300,150);
        ctx.save();
        ctx.translate(200-m.x,100-m.y);
        drawEffects(ctx,game.effects.map(e=>({...e,life:e.life-age})).filter(e=>e.life>0));
        ctx.restore();
        return ctx.getImageData(185,52,40,46).data.some(v=>v>0);
      });
    });
  });
  expect(result).toEqual([[false,true,false],[false,false,false]]);
});

test('309 직업별 기본 사격 실루엣과 모션 감소 성광탄',async({page})=>{
  await page.goto('/src/renderer.js');
  const shapes=await page.evaluate(async()=>{
    const {drawEffects}=await import('/src/renderer.js');
    const {basicAttack}=await import('/src/combat.js');
    const {createGame}=await import('/src/state.js');
    const canvas=document.createElement('canvas');
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    return ['hunter','herbalist','priest'].map(role=>{
      const g=createGame(role),m=g.monsters[0];
      Object.assign(g.player,{x:m.x-110,y:m.y});
      basicAttack(g,m);
      return [false,true].map(reduce=>{
        ctx.clearRect(0,0,300,150);
        ctx.save();
        ctx.translate(220-m.x,100-m.y);
        drawEffects(ctx,g.effects.map(e=>({...e,life:e.life-.08})),reduce);
        ctx.restore();
        return ctx.getImageData(130,30,70,60).data.filter((v,i)=>i%4===3&&v>0).length;
      });
    });
  });
  expect(new Set(shapes.map(([size])=>size)).size).toBe(3);
  for(const [size,quiet] of shapes)expect(Math.min(size,quiet)).toBeGreaterThan(0);
  expect(shapes[2][1]).toBeLessThan(shapes[2][0]);
});

test('310 첫 대화를 읽을 때만 월드 그림을 재사용하고 화자와 회전에 맞춰 갱신한다',async({page})=>{
  await page.addInitScript(()=>{
    window.worldPaints=0;
    new MutationObserver(records=>{
      for(const change of records)if(change.target.id==='world')window.worldPaints++;
    }).observe(document,{subtree:true,attributes:true,attributeFilter:['data-camera']});
  });
  await page.goto('/');
  await page.getByRole('button',{name:'기사',exact:true}).click();
  await expect(page.locator('#arrival')).toBeVisible();
  const paints=()=>page.evaluate(()=>window.worldPaints);
  await page.waitForTimeout(2200);
  const before=await paints();
  await page.waitForTimeout(1000);
  const after=await paints();
  console.log('settled world paints per second',after-before);
  expect(after).toBe(before);
  await page.locator('#arrival-next').click();
  await expect.poll(paints).toBeGreaterThan(after);
  const world=page.locator('#world');
  const old=await world.getAttribute('data-camera');
  await page.setViewportSize({width:568,height:320});
  await expect.poll(()=>world.getAttribute('data-camera')).not.toBe(old);
  await expect(page.locator('#arrival-page')).toHaveText('2 / 10');
});

test('314 늑대는 화살이 날아오는 동안 중립, 닿은 순간 반동과 섬광',async({page})=>{
  await page.goto('/src/scene-art.js');
  const result=await page.evaluate(async()=>{
    const art=await (await import('/src/scene-art.js')).loadSceneArt();
    const {basicAttack}=await import('/src/combat.js');
    const {createGame}=await import('/src/state.js');
    const g=createGame('hunter'),m=g.monsters.find(m=>m.kind==='wolf');
    Object.assign(g.player,{x:m.x-110,y:m.y});
    g.accuracyRandom=()=>0;
    const ctx=document.createElement('canvas').getContext('2d');
    const frames=[];
    ctx.translate(100-m.x,100-m.y);
    const draw=ctx.drawImage;
    ctx.drawImage=function(...args){
      if(args.length===9)frames.push([this.getTransform().e,this.filter]);
      return draw.apply(this,args);
    };
    basicAttack(g,m);
    for(const t of [.06,.15,.4])art.actor(ctx,m.kind,m,false,g.time+t);
    return frames;
  });
  expect(result[0]).toEqual([100,'none']);
  expect(result[1][0]).toBeGreaterThan(100);
  expect(result[1][1]).toContain('brightness');
  expect(result[2]).toEqual(result[0]);
});

test('315 나루의 대사를 다시 보면 배경 타일과 조명이 같은 픽셀로 돌아온다',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  const game=createGame('knight');
  game.arrival=3;
  await page.addInitScript(([key,data])=>localStorage.setItem(key,data),[SAVE_KEY,JSON.stringify(snapshot(game))]);
  await page.goto('/');
  await expect(page.locator('#arrival-speaker')).toHaveText('나루');
  const scene=async()=>{
    await page.waitForTimeout(460);
    return page.screenshot({clip:{x:0,y:0,width:390,height:460}});
  };
  const first=await scene();
  for(let i=0;i<3;i++){
    await page.locator('#arrival-next').click();
    await page.waitForTimeout(420);
  }
  for(let i=0;i<3;i++){
    await page.locator('#arrival-prev').click();
    await page.waitForTimeout(420);
  }
  await expect(page.locator('#arrival-speaker')).toHaveText('나루');
  const back=await scene();
  console.log('scene bytes',first.length,back.length);
  expect(first.equals(back)).toBe(true);
});

test('317 연속 사격 시 불꽃이 피격 자세보다 먼저 터지지 않는다',async({page})=>{
  await page.goto('/src/renderer.js');
  const frames=await page.evaluate(async()=>{
    const {createGame}=await import('/src/state.js');
    const {drawEffects}=await import('/src/renderer.js');
    const {step}=await import('/src/game.js');
    const game=createGame('hunter'),m=game.monsters[0];
    Object.assign(game.player,{x:m.x-110,y:m.y});
    game.attackIntent=m.id;
    game.accuracyRandom=()=>0;
    const ctx=document.createElement('canvas').getContext('2d');
    const fill=ctx.fillRect;
    let sparks=0;
    ctx.fillRect=function(...args){
      if(this.fillStyle==='#f6dea9')sparks++;
      return fill.apply(this,args);
    };
    return Array.from({length:5},()=>{
      step(game,.05);
      sparks=0;
      drawEffects(ctx,game.effects);
      return [game.time>=m.impact.time,sparks];
    });
  });
  expect(frames).toEqual([[false,0],[false,0],[false,0],[true,5],[true,5]]);
});

test('318 늑대가 천천히 걸을 때 발밑과 체력바 중심은 같은 픽셀에 있다',async({page})=>{
  await page.goto('/src/scene-art.js');
  const result=await page.evaluate(async()=>{
    const art=await (await import('/src/scene-art.js')).loadSceneArt();
    const {monsterHealth,plateStyle}=await import('/src/monster-plate.js');
    const ctx=document.createElement('canvas').getContext('2d');
    const image=ctx.drawImage,fill=ctx.fillRect;
    let foot,bar;
    ctx.drawImage=function(img,...args){
      if(img.width===128 && args.length===4)foot=this.getTransform().e;
      return image.call(this,img,...args);
    };
    ctx.fillRect=function(x,y,w,h){
      if(this.fillStyle==='#211821')bar=this.getTransform().e+x+w/2;
      return fill.call(this,x,y,w,h);
    };
    const frames=[];
    for(const scale of [1,1.35,2,3,3.9]){
      ctx.setTransform(scale,0,0,scale,-21,7);
      let gap=0,jump=0,prev;
      for(let i=0;i<=60;i++){
        const m={kind:'wolf',x:32+i/8,y:36,facing:{x:1,y:0}};
        art.actor(ctx,'wolf',m,true,i/60);
        monsterHealth(ctx,m.x,10,.5,plateStyle(false,false));
        gap=Math.max(gap,Math.abs(foot-bar));
        if(prev!==undefined)jump=Math.max(jump,Math.abs(foot-prev));
        prev=foot;
      }
      frames.push({scale,gap,jump});
    }
    return frames;
  });
  console.log(result);
  for(const {jump,gap} of result){
    expect(gap).toBeLessThanOrEqual(.5);
    expect(jump).toBeLessThanOrEqual(1);
  }
});

test('319 동문 사냥터에서 멀리 떨어진 주민과 몬스터의 원화는 그리지 않는다',async({page})=>{
  const game=createGame('knight');
  Object.assign(game.player,{x:815,y:362});
  game.quests.hunt='hunt';
  await page.addInitScript(([key,data])=>{
    localStorage.setItem(key,data);
    const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage;
    window.shadows={near:0,far:0};
    proto.drawImage=function(image,x,y,...rest){
      if(image.width===128 && image.height===128 && rest.length===2 && x<0 && y<0){
        const {a,d,e,f}=this.getTransform();
        const far=e< -130*a || e>this.canvas.width+130*a || f< -70*d || f>this.canvas.height+150*d;
        window.shadows[far?'far':'near']++;
      }
      return draw.call(this,image,x,y,...rest);
    };
  },[SAVE_KEY,JSON.stringify(snapshot(game))]);
  await page.goto('/');
  await expect(page.locator('#world')).toBeFocused();
  await page.evaluate(()=>{window.shadows={near:0,far:0};});
  await expect.poll(()=>page.evaluate(()=>window.shadows.near)).toBeGreaterThan(12);
  expect(await page.evaluate(()=>window.shadows.far)).toBe(0);
});

test('320 체력 위험과 회복 시간이 얼굴이나 체력 숫자를 덮지 않는다',async({page})=>{
  const game=createGame('hunter');
  game.player.health=8;
  game.quests.hunt='hunt';
  await page.addInitScript(([key,data])=>localStorage.setItem(key,data),[SAVE_KEY,JSON.stringify(snapshot(game))]);
  await page.goto('/');
  await expect(page.locator('#health-warning')).toBeVisible();
  for(const [width,height] of [[320,568],[568,320],[1280,800]]){
    await page.setViewportSize({width,height});
    const status=page.locator('.combat-player-status:visible');
    await expect(status).toHaveCount(1);
    const badge=await status.boundingBox();
    const face=await page.locator('#hud-portrait').boundingBox();
    const health=await page.locator('#health-number').boundingBox();
    expect(badge.x).toBeGreaterThan(face.x+face.width);
    expect(badge.y+badge.height).toBeLessThanOrEqual(health.y);
    expect(badge.x+badge.width).toBeLessThanOrEqual(health.x+health.width+1);
    if(width<=620)await expect(page.locator('#character-name')).toHaveJSProperty('innerText','사냥꾼');
  }
});

test('322 보스 뿔의 겹침만 줄이고 몸통과 그림자는 그대로 유지한다',async({page})=>{
  await page.goto('/src/boss-layer.js');
  const result=await page.evaluate(async()=>{
    const {bossLayer}=await import('/src/boss-layer.js');
    const render=bossLayer();
    return [1,2.75,1.5].map(scale=>{
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=400;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      ctx.setTransform(scale,0,0,scale,200-60*scale,200-80*scale);
      ctx.fillStyle='#ffffff';
      ctx.fillRect(-160,-140,500,500);
      render(ctx,{x:60,y:80},g=>{
        g.fillStyle='#000000';
        g.fillRect(30,50,60,90);
      });
      const red=y=>ctx.getImageData(200,200+(y-80)*scale,1,1).data[0];
      return [red(80),red(96),red(115),red(136),red(150)];
    });
  });
  for(const [eyes,edge,body,feet,ground] of result){
    expect(eyes).toBeGreaterThan(220);
    expect(edge).toBeGreaterThan(0);
    expect(edge).toBeLessThan(eyes);
    expect([body,feet,ground]).toEqual([0,0,255]);
  }
});

test('326 근접 궤적 세 종류와 정지 모션을 픽셀로 구분한다',async({page})=>{
  await page.goto('/src/renderer.js');
  const result=await page.evaluate(async()=>{
    const {drawEffects}=await import('/src/renderer.js');
    const canvas=document.createElement('canvas');
    canvas.width=120;canvas.height=110;
    const ctx=canvas.getContext('2d');
    function paint(role,p,reduced=false,missed=false){
      ctx.clearRect(0,0,120,110);
      drawEffects(ctx,[{type:'slash',x:49,y:80,tx:70,ty:80,life:1-p,duration:1,role,missed}],reduced);
      return Array.from(ctx.getImageData(0,0,120,110).data).flatMap((v,i)=>i%4===3 && v>8?[i]:[]);
    }
    const roles=['knight','beast','rogue'];
    return roles.map(role=>({
      pixels:paint(role,.3).length,miss:paint(role,.3,false,true).length,
      still:String(paint(role,.2,true))===String(paint(role,.05,true)),
      moves:String(paint(role,.2))!==String(paint(role,.05))
    }));
  });
  expect(new Set(result.map(r=>r.pixels)).size).toBe(3);
  for(const r of result){
    expect(r.miss).toBeGreaterThan(0);
    expect(r.pixels).toBeGreaterThan(r.miss);
    expect(r.still && r.moves).toBeTruthy();
  }
});

test('327 회피하는 발을 따르는 먼지는 모션 감소에서 사라진다',async({page})=>{
  await page.goto('/src/renderer.js');
  const frames=await page.evaluate(async()=>{
    const {createGame}=await import('/src/state.js');
    const {startDodge,step}=await import('/src/game.js');
    const {drawEffects}=await import('/src/renderer.js');
    const game=createGame('knight'),canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    ctx.translate(40-game.player.x,70-game.player.y);
    startDodge(game,{x:1});
    for(let i=0;i<10;i++)step(game,.02);
    return [true,false].map(reduced=>{
      drawEffects(ctx,game.effects,reduced);
      return [0,68].map(x=>ctx.getImageData(x,0,68,150).data.some(Boolean));
    });
  });
  expect(frames).toEqual([[false,false],[false,true]]);
});

test('332 도입 축소 중 대화가 이어져도 나루는 한 번만 그린다',async({page})=>{
  await page.goto('/src/renderer.js');
  const frames=await page.evaluate(async()=>{
    const {createGame}=await import('/src/state.js');
    const {createRenderer}=await import('/src/renderer.js');
    const art=await (await import('/src/scene-art.js')).loadSceneArt();
    document.body.innerHTML='<div id="combat-text"></div><canvas width="320" height="568"></canvas><dialog><canvas></canvas></dialog>';
    const canvas=document.querySelector('canvas'),seen=[];
    const renderer=createRenderer(canvas,document.createElement('canvas'),canvas,document.querySelector('dialog canvas'),{
      ...art,actor(ctx,id,...args){
        if(id==='child')seen.push(ctx.globalAlpha);
        art.actor(ctx,id,...args);
      }
    });
    const game=createGame('knight');
    Object.assign(game,{talkChild:true,talkPlace:'caretaker',talkSpeaker:'child'});
    return [0,.25,.5,.75,1].map(t=>{
      seen.length=0;
      Object.assign(game,{talkZoom:t,arrivalZoom:1-t});
      renderer.render(game,null);
      return [...seen];
    });
  });
  expect(frames).toEqual([[1],[1],[1],[1],[1]]);
});

test('333 시전 중 미세 이동은 글자와 진행 막대의 경계를 흔들지 않는다',async({page})=>{
  await page.goto('/src/enemy-spells.js');
  const result=await page.evaluate(async()=>{
    const {drawIncantation,INCANTATIONS}=await import('/src/enemy-spells.js');
    const c=document.createElement('canvas');
    c.width=400;c.height=120;
    const ctx=c.getContext('2d',{willReadFrequently:true});
    return [.6,1.125,2.3].map(zoom=>{
      ctx.setTransform(zoom,0,0,zoom,200,60);
      const draw=offset=>{
        ctx.clearRect(-200/zoom,-60/zoom,400/zoom,120/zoom);
        drawIncantation(ctx,{...INCANTATIONS.crack,remaining:.85},offset/zoom,offset/zoom,zoom);
        return ctx.getImageData(0,0,400,120).data;
      };
      const a=draw(-.42),b=draw(.42);
      if(!a.some(Boolean))throw Error('시전 누락');
      return b.reduce((n,v,i)=>n+(v!==a[i]),0);
    });
  });
  expect(result).toEqual([0,0,0]);
});
