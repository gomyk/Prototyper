import {chromium} from 'playwright';
import {readFileSync,writeFileSync} from 'node:fs';
import {meadowImages} from '../../src/meadow-art.js';
import {MEADOW} from '../../src/meadow.js';
import {FIELD_NOTES} from '../../src/field-notes.js';

const browser=await chromium.launch(process.env.PROTOTYPER_BROWSER_PATH?{executablePath:process.env.PROTOTYPER_BROWSER_PATH}:{channel:process.env.PROTOTYPER_TEST_CHANNEL||'chrome'});
try {
  const page=await browser.newPage();
  for(const {key} of FIELD_NOTES){
    if(key==='meadow'){
      const js=source=>'data:text/javascript;base64,'+Buffer.from(source).toString('base64');
      const module=js(readFileSync('src/meadow-art.js','utf8').replace('./meadow.js',js(readFileSync('src/meadow.js'))));
      const files=Object.entries(meadowImages).map(([key,file])=>[key,'data:image/png;base64,'+readFileSync('src/'+file).toString('base64')]);
      const encoded=await page.evaluate(async ({module,files,region:{x,y,w,h}})=>{
        const {meadowArt}=await import(module);
        const images={};
        await Promise.all(files.map(async ([key,src])=>{
          const img=images[key]=new Image();
          img.src=src;await img.decode();
        }));
        const canvas=document.createElement('canvas');
        canvas.width=w*.3;canvas.height=h*.3;
        const g=canvas.getContext('2d');
        g.scale(.3,.3);g.translate(-x,-y);
        meadowArt(images).floor(g,{left:x,top:y,right:x+w,bottom:y+h},true,true);
        return canvas.toDataURL('image/png').split(',')[1];
      },{module,files,region:MEADOW});
      writeFileSync('src/art/field-meadow.png',Buffer.from(encoded,'base64'));
      continue;
    }
    if(process.argv.includes('--meadow'))continue;
    const encoded=await page.evaluate(async src=>{
      const art=new Image();
      art.src=src;await art.decode();
      const canvas=document.createElement('canvas');
      const scale=700/Math.max(art.width,art.height);
      canvas.width=Math.round(art.width*scale);
      canvas.height=Math.round(art.height*scale);
      const g=canvas.getContext('2d');
      g.imageSmoothingQuality='high';
      g.drawImage(art,0,0,canvas.width,canvas.height);
      return canvas.toDataURL('image/png').split(',')[1];
    },'data:image/png;base64,'+readFileSync('src/art/land-'+key+'.png').toString('base64'));
    writeFileSync('src/art/field-'+key+'.png',Buffer.from(encoded,'base64'));
  }
}finally{await browser.close();}
