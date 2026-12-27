// Run after build-guide. One chapter sheet per planned NPC.
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdirSync} from 'node:fs';
import {chromium} from 'playwright';
const base=resolve(process.argv[2]??'dist/guide');
const out=join(base,'sheets');
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:process.env.PROTOTYPER_TEST_CHANNEL||'chrome'});
try{
  const page=await browser.newPage({viewport:{width:1250,height:932}});
  await page.goto(pathToFileURL(join(base,'guide.html')).href+'#harbor');
  await page.addStyleTag({content:`
    body{background:#141922}#harbor{padding:32px;gap:30px;grid-template-columns:1.25fr 1fr;background:#1b2330}
    #story{margin-top:0}#speaker{grid-template-columns:132px 1fr}
    #speaker .portrait{width:132px}#speaker p, #speaker b{font-size:16px}
    #speaker summary{color:#efce92}#speaker details{background:#283245;padding:8px 15px;border-left:2px solid #efce92}
    #speaker details p{font-size:14px}#chapter p{margin-bottom:8px}#chapters{display:none}
  `});
  await page.evaluate(async()=>{
    await Promise.all([...document.images].filter(i=>i.src).map(i=>i.decode()));
    const art=new Image();
    art.src=getComputedStyle(document.querySelector('.portrait')).backgroundImage.slice(5,-2);
    await art.decode();
  });
  for(const [who,n] of [['yeoni',0],['daon',1],['haeram',5],['bora',2]]){
    await page.locator('#map [data-chapter="'+n+'"]').click();
    await page.locator('#speaker summary').click();
    await page.locator('#harbor').screenshot({path:join(out,'harbor-'+who+'.png')});
  }
}finally{await browser.close();}
