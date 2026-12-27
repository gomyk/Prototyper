import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {ARMOR_SETS,SET_ITEMS,SET_SLOTS,statSummary,STAT_LABELS} from '../../src/sets.js';
import {RARITIES,GEAR_SLOTS} from '../../src/items.js';
import {FIELD_NOTES} from '../../src/field-notes.js';
const dest=process.argv[2]??'dist/guide';
mkdirSync(dest,{recursive:true});
const read=file=>readFileSync('src/'+file,'utf8');
const art=file=>'data:image/png;base64,'+readFileSync('src/art/'+file+'.png').toString('base64');
const data={ARMOR_SETS,SET_ITEMS,SET_SLOTS,STAT_LABELS,RARITIES,GEAR_SLOTS};
const code='const FIELD_NOTES='+JSON.stringify(FIELD_NOTES.map(l=>({...l,src:art('field-'+l.key)})))+';const {'+Object.keys(data).join(',')+'}='+JSON.stringify(data)+';\n'+statSummary.toString()+'\n'+read('guide.js').replace(/^import .*$/gm,'');
const css=read('guide.css').replaceAll('art/harbor-cast.png',art('harbor-cast')).replaceAll('art/sets-gray.png',art('sets-gray')).replaceAll('art/sets-restored.png',art('sets-restored'));
const html=read('guide.html').replace('<link rel="stylesheet" href="guide.css">',()=>'<style>'+css+'</style>')
  .replace('art/harbor.png',art('harbor')).replace('<script type="module" src="guide.js"></script>',()=>'<script>'+code+'</script>');
writeFileSync(join(dest,'guide.html'),html);
writeFileSync(join(dest,'armor.json'),JSON.stringify(data,null,2));
