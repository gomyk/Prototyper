import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'node:fs';
const browser=await chromium.launch({channel:process.env.PROTOTYPER_TEST_CHANNEL||'chrome'});
try {
  const page=await browser.newPage();
  const result=await page.evaluate(async source=>{
    const image=new Image();
    image.src=source;
    await image.decode();
    const create=()=>{
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=288;
      return canvas;
    };
    const color=create(),gray=create();
    const ctx=color.getContext('2d');
    ctx.imageSmoothingEnabled=true;
    ctx.imageSmoothingQuality='high';
    // Transparent gutters in the generated sheet fall at x=416,814,
    // not at mathematical thirds. Keep the antlers and fingertips.
    const xs=[0,416,814,1254],ys=[0,410,836,1254];
    if(image.width!==xs.at(-1)||image.height!==ys.at(-1))throw Error('Check sprite boundaries');
    for(let i=0;i<9;i++){
      const col=i%3,row=Math.floor(i/3);
      const w=xs[col+1]-xs[col],h=ys[row+1]-ys[row];
      const k=92/Math.max(w,h);
      ctx.drawImage(image,xs[col],ys[row],w,h,col*96+(96-w*k)/2,row*96+(96-h*k)/2,w*k,h*k);
    }
    const shade=gray.getContext('2d');
    shade.filter='grayscale(1)';
    shade.drawImage(color,0,0);
    return [color,gray].map(c=>c.toDataURL().split(',')[1]);
  },'data:image/png;base64,'+readFileSync('src/art/trail-items.png').toString('base64'));
  for(const [i,phase] of ['restored','gray'].entries()){
    writeFileSync('src/art/trail-'+phase+'.png',Buffer.from(result[i],'base64'));
  }
} finally { await browser.close(); }
