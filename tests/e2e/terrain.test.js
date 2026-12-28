import {test,expect} from '@playwright/test';

test('228 복원 전후 경계 타일을 이동해도 같은 지점은 같은 픽셀로 남는다',async({page})=>{
  await page.goto('/src/landscape.js');
  const result=await page.evaluate(async()=>{
    const {terrainCache}=await import('/src/terrain-cache.js');
    const canvas=document.createElement('canvas');
    canvas.width=710;canvas.height=560;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    let direct=0;
    const draw=terrainCache((g,lit)=>{
      if(g===ctx)direct++;
      g.fillStyle=lit?'#e4a350':'#aaaaaa';
      g.fillRect(-1000,-1000,2000,2000);
      g.fillStyle='#363636';
      for(let x=-500;x<620;x+=7)g.fillRect(x,14,2,263);
    });
    const report=[];
    for(const lit of [false,true]){
      ctx.setTransform(1.74,0,0,1.74,47,44);
      for(let frame=0;frame<200;frame++){
        const before=direct;
        draw(ctx,lit);
        if(before===direct)break;
        if(frame===199)throw Error('타일 생성 시간 초과');
        await new Promise(resolve=>setTimeout(resolve,30));
      }
      const base=ctx.getImageData(0,0,697,560).data;
      ctx.setTransform(1.74,0,0,1.74,60,44);
      draw(ctx,lit);
      const moved=ctx.getImageData(13,0,697,560).data;
      report.push({equal:moved.every((v,i)=>v===base[i]),color:base[0]!==base[1]});
    }
    return report;
  });
  expect(result).toEqual([{equal:true,color:false},{equal:true,color:true}]);
});

test('298 마을과 동문 길의 축소 타일이 이동 중 같은 픽셀을 유지한다',async({page})=>{
  await page.goto('/src/landscape.js');
  const results=await page.evaluate(async()=>{
    const {terrainCache}=await import('/src/terrain-cache.js');
    const image=new Image();
    image.src='/src/art/panorama.png';
    await image.decode();
    const ctx=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
    ctx.canvas.width=320;
    ctx.canvas.height=320;
    let paints=0;
    const draw=terrainCache(g=>{
      if(g===ctx)paints++;
      g.drawImage(image,-300,-1000);
    });
    const out=[];
    for(const scale of [.6,1.2]){
      for(const x of [308,807]){
        const tx=160-Math.round(x*scale),ty=160-Math.round(460*scale);
        async function move(offset){
          ctx.setTransform(scale,0,0,scale,tx+offset,ty);
          for(let i=0;i<240;i++){
            const start=paints;
            draw(ctx,false);
            if(paints===start)return ctx.getImageData(offset,0,292,320).data;
            await new Promise(resolve=>setTimeout(resolve,25));
          }
          throw Error('배경 타일 준비 실패');
        }
        const base=await move(0),shifted=await move(28);
        out.push(base.some(v=>v>0) && base.every((v,i)=>v===shifted[i]));
      }
    }
    return out;
  });
  expect(results).toEqual([true,true,true,true]);
});

test('302 화면 경계를 넘는 첫 프레임부터 진행 방향 타일을 쓴다',async({page})=>{
  await page.goto('/src/landscape.js');
  const result=await page.evaluate(async()=>{
    const {terrainCache}=await import('/src/terrain-cache.js');
    const ctx=document.createElement('canvas').getContext('2d');
    ctx.canvas.width=320;
    ctx.canvas.height=320;
    const keys=[];
    window.Worker=class extends Worker {
      constructor(...args){
        super(...args);
        this.addEventListener('message',e=>keys.push(e.data.key));
      }
    };
    let direct=0;
    const draw=terrainCache(g=>{
      if(g===ctx)direct++;
      g.fillStyle='#333333';
      g.fillRect(0,0,448,448);
      g.fillStyle='#eeeeee';
      g.fillRect(448,0,448,448);
    });
    async function prepare(x,n){
      ctx.setTransform(1,0,0,1,x,0);
      for(let i=0;i<250 && keys.length<n;i++){
        draw(ctx,true);
        await new Promise(r=>setTimeout(r,25));
      }
    }
    await prepare(0,1);
    await prepare(-12,2);
    const before=direct;
    ctx.setTransform(1,0,0,1,-145,0);
    draw(ctx,true);
    return {paints:direct-before,keys,gray:ctx.getImageData(318,40,1,1).data[0]};
  });
  expect(result).toEqual({paints:0,keys:['1/1/true/0/0','1/1/true/448/0'],gray:238});
});

test('312 우물 위 가림 그림도 보정된 배경과 같은 픽셀을 쓴다',async({page})=>{
  await page.goto('/src/scene-art.js');
  const result=await page.evaluate(async()=>{
    const art=await (await import('/src/scene-art.js')).loadSceneArt();
    const c=document.createElement('canvas');
    c.width=288;c.height=288;
    const g=c.getContext('2d',{willReadFrequently:true});
    g.setTransform(2,0,0,2,-416,-756);
    const read=()=>g.getImageData(56,72,205,195).data;
    const diff=(a,b)=>a.reduce((count,v,i)=>count+(i%4===1 && v!==b[i]),0);
    const rows=[];
    for(const phase of ['gray','color']){
      art.landscape(g,phase);
      const raw=read();
      for(let n=0;n<24;n++){
        await new Promise(resolve=>setTimeout(resolve,35));
        art.landscape(g,phase);
      }
      const processed=read();
      const cover=player=>art.foreground(g,phase,player).find(layer=>layer.y===542).draw();
      cover({x:600,y:400});
      const changed=diff(processed,read());
      g.fillStyle='#ff00ff';
      g.fillRect(276,445,12,12);
      cover({x:280,y:450});
      const near=g.getImageData(146,146,1,1).data[1];
      cover({x:600,y:400});
      const far=g.getImageData(146,146,1,1).data[1];
      rows.push({phase,detail:diff(raw,processed),changed,near,far});
    }
    return rows;
  });
  console.log(result);
  for(const {detail,changed,near,far} of result){
    expect(detail).toBeGreaterThan(1000);
    expect(changed).toBe(0);
    expect(near).toBeGreaterThan(0);
    expect(near).toBeLessThan(far);
  }
});

test('312 지형 워커가 없어도 서쪽 건물 위에 연결부 밝기를 유지한다',async({page})=>{
  await page.goto('/src/scene-art.js');
  const error=await page.evaluate(async()=>{
    window.Worker=undefined;
    const art=await (await import('/src/scene-art.js')).loadSceneArt();
    const c=document.createElement('canvas');
    c.width=c.height=144;
    const g=c.getContext('2d',{willReadFrequently:true});
    const read=()=>g.getImageData(52,52,40,40).data;
    let peak=0;
    for(const phase of ['gray','color']){
      for(let dx=-6;dx<=6;dx++){
        g.setTransform(1.5,0,0,1.5,72-132+dx,72-1035);
        art.landscape(g,phase);
        const before=read();
        art.foreground(g,phase,{x:440,y:465}).find(layer=>layer.y===817).draw();
        const after=read();
        for(let i=0;i<after.length;i++)peak=Math.max(peak,Math.abs(before[i]-after[i]));
      }
    }
    return peak;
  });
  console.log('west roof max channel delta',error);
  expect(error).toBeLessThanOrEqual(3);
});

test('313 마을에서 화면 밖으로 나간 지붕은 가림 목록에서 빠진다',async({page})=>{
  await page.goto('/src/scene-art.js');
  const count=await page.evaluate(async()=>{
    const art=await (await import('/src/scene-art.js')).loadSceneArt();
    const c=document.createElement('canvas');
    c.width=320;c.height=568;
    const g=c.getContext('2d');
    return [100,619,817,1100].map(x=>{
      g.setTransform(2,0,0,2,-2*x,-600);
      return art.foreground(g,'gray',{x,y:400}).map(layer=>layer.y);
    });
  });
  expect(count).toEqual([[542,817],[513,513,847],[],[]]);
});

test('329 복원 물결 바깥의 지붕은 배경보다 먼저 채색되지 않는다',async({page})=>{
  await page.goto('/src/scene-art.js');
  const changes=await page.evaluate(async()=>{
    const art=await (await import('/src/scene-art.js')).loadSceneArt();
    const c=document.createElement('canvas');
    c.width=720;c.height=390;
    const g=c.getContext('2d',{willReadFrequently:true});
    g.setTransform(.9,0,0,.9,0,-330);
    const read=()=>g.getImageData(0,0,720,390).data;
    const cover=phase=>{
      for(const layer of art.foreground(g,phase,{x:850,y:150}))layer.draw();
    };
    const [gray,color]=['gray','color'].map(phase=>{
      art.landscape(g,phase);
      cover(phase);
      return read();
    });
    return [215,390,700].map(radius=>{
      const wave={x:292,y:475,radius};
      art.landscape(g,'color',wave);
      cover('color');
      const after=read();
      let count=0;
      for(let i=0;i<after.length;i+=4){
        const x=(i/4%720+.5)/.9-292,y=(Math.floor(i/2880)+330.5)/.9-475;
        if(Math.abs(Math.hypot(x,y/.76)-radius)<6)continue;
        const reference=Math.hypot(x,y/.76)<radius?color:gray;
        const delta=Math.abs((after[i]-after[i+2])-(reference[i]-reference[i+2]));
        if(delta>5)count++;
      }
      return count;
    });
  });
  expect(changes).toEqual([0,0,0]);
});
