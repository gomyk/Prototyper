import {chromium} from 'playwright';
import {readFileSync,writeFileSync} from 'node:fs';
import {FIELD_NOTES} from '../../src/field-notes.js';

const browser=await chromium.launch({channel:process.env.PROTOTYPER_TEST_CHANNEL||'chrome'});
try {
  const page=await browser.newPage();
  for(const {key} of FIELD_NOTES){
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
