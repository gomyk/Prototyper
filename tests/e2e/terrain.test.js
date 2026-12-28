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
