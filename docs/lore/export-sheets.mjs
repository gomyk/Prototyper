// Save one portable reference board per character from the final offline book.
import { resolve, join } from 'node:path';
import { readFileSync } from 'node:fs';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import { entries } from './model.mjs';

const folder=resolve(process.argv[2]??'docs/lore');
const sheets=join(folder,'sheets');
mkdirSync(sheets,{recursive:true});
const browser=await chromium.launch(process.env.PROTOTYPER_BROWSER_PATH
  ? {executablePath:process.env.PROTOTYPER_BROWSER_PATH}
  : {channel:process.env.PROTOTYPER_TEST_CHANNEL || 'chrome'});
try {
  const page=await browser.newPage({viewport:{width:1120,height:1200},deviceScaleFactor:1.5});
  await page.setContent(readFileSync(join(folder,'wellside-guide.html'),'utf8'));
  await page.addStyleTag({content:'nav,.bio>a{display:none!important}.art>img{image-rendering:pixelated}.sheet{box-shadow:none} .art {border-top:6px solid #c28b4e} .bio {border-top:6px solid #e3c880}'});
  await page.evaluate(async()=>{
    await document.fonts.ready;
    await Promise.all([...document.images].map(i=>i.decode()));
    const ids=[...document.querySelectorAll('[id]')].map(node=>node.id);
    if(ids.length!==new Set(ids).size)throw Error('Duplicate guide anchor');
    for(const link of document.links)if(!document.getElementById(link.hash.slice(1))) throw Error('Missing target '+link.hash);
  });
  for (const e of entries) {
    await page.locator('#'+e.id).screenshot({path:join(sheets,e.id+'.png')});
  }
  console.log(entries.length+' portable boards rendered');
} finally { await browser.close(); }
