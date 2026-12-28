// Run at the repository root. Retain layered source art for future revisions.
import { readFileSync,writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
if(process.argv.includes('--meadow')){
  await import('./pack-field.mjs');
  process.exit(0);
}
const browser=await chromium.launch(process.env.PROTOTYPER_BROWSER_PATH?{executablePath:process.env.PROTOTYPER_BROWSER_PATH}:{channel:process.env.PROTOTYPER_TEST_CHANNEL||'chrome'});
const files=['bellwood','bell-closed','whiteflower-path','well-bank','old-wood','horn-stake'];
try {
  const page=await browser.newPage();
  const result=await page.evaluate(async ({module,images})=>{
    const {buildLandscapes,PANORAMA}=await import(module);
    const source=await Promise.all(images.map(async src=>{
      const img=new Image();
      img.src=src;
      await img.decode();
      return img;
    }));
    const {color,gray}=buildLandscapes(...source);
    const barrier=document.createElement('canvas');
    barrier.width=240; barrier.height=192;
    barrier.getContext('2d').drawImage(gray,172-PANORAMA.x,-160-PANORAMA.y,240,192,0,0,240,192);
    const sample=color.getContext('2d').getImageData(0,0,color.width,color.height).data;
    let holes=0;
    for(let i=3;i<sample.length;i+=4)if(sample[i]<255)holes++;
    if(holes)throw Error(holes+' transparent pixels in panorama');
    return [color,barrier].map(c=>c.toDataURL('image/png').split(',')[1]);
  },{module:'data:text/javascript;base64,'+readFileSync('src/crossings.js').toString('base64'),
    images:files.map(name=>'data:image/png;base64,'+readFileSync('src/art/'+name+'.png').toString('base64'))});
  for (const [i,file] of ['panorama','bridge-gap'].entries()){
    const data=Buffer.from(result[i],'base64');
    writeFileSync('src/art/'+file+'.png',data);
    console.log(file,data.length);
  }
}finally{ await browser.close(); }
