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
