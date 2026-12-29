import {chromium} from 'playwright';
import {readFileSync,writeFileSync} from 'node:fs';
import {meadowImages} from '../../src/meadow-art.js';
import {REGIONS} from '../../src/lands.js';
import {FIELD_NOTES} from '../../src/field-notes.js';

const browser=await chromium.launch(process.env.PROTOTYPER_BROWSER_PATH?{executablePath:process.env.PROTOTYPER_BROWSER_PATH}:{channel:process.env.PROTOTYPER_TEST_CHANNEL||'chrome'});
try {
  const page=await browser.newPage();
  const js=source=>'data:text/javascript;base64,'+Buffer.from(source).toString('base64');
  const module=js(readFileSync('src/meadow-art.js','utf8').replace('./meadow.js',js(readFileSync('src/meadow.js'))));
  const png=file=>'data:image/png;base64,'+readFileSync(file).toString('base64');
  const files=Object.entries(meadowImages).map(([key,file])=>[key,png('src/'+file)]);
  await page.evaluate(async ({module,files})=>{
    const {meadowArt}=await import(module);
    const images={};
    await Promise.all(files.map(async ([key,src])=>{
      const img=images[key]=new Image();
      img.src=src;await img.decode();
    }));
    window.meadow=meadowArt(images);
  },{module,files});
  for(const {key} of FIELD_NOTES){
    // The two trailheads on the neighbouring plates use the game's artwork.
    const overlay=['meadow','south','east'].includes(key);
    if(process.argv.includes('--meadow')&&!overlay)continue;
    const encoded=await page.evaluate(async ({src,overlay,region:{x,y,w,h}})=>{
      const canvas=document.createElement('canvas');
      const g=canvas.getContext('2d');
      if(src){
        const art=new Image();
        art.src=src;await art.decode();
        const scale=700/Math.max(art.width,art.height);
        canvas.width=Math.round(art.width*scale);
        canvas.height=Math.round(art.height*scale);
        g.imageSmoothingQuality='high';
        g.drawImage(art,0,0,canvas.width,canvas.height);
      }else{
        canvas.width=w*.3;canvas.height=h*.3;
      }
      if(overlay){
        g.scale(canvas.width/w,canvas.height/h);
        g.translate(-x,-y);
        window.meadow.floor(g,{left:x,top:y,right:x+w,bottom:y+h},true,true);
      }
      return canvas.toDataURL('image/png').split(',')[1];
    },{src:key==='meadow'?null:png('src/art/land-'+key+'.png'),overlay,region:REGIONS[key]});
    writeFileSync('src/art/field-'+key+'.png',Buffer.from(encoded,'base64'));
  }
}finally{await browser.close();}
