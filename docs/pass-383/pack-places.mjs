// Pack twelve illustrations, two views of the signal post and two meadow props.
// From the project root: node docs/pass-383/pack-places.mjs
import {execFileSync} from 'node:child_process';
const args=['-size','512x512','xc:none'];
function tile(file, index, crop, reflect=false){
  args.push('(',file);
  if(crop)args.push('-crop',crop,'+repage');
  if(reflect)args.push('-flop');
  args.push('-resize','120x120','-gravity','center','-background','none','-extent','128x128',')',
    '-gravity','northwest','-geometry','+'+(index%4*128)+'+'+(Math.floor(index/4)*128),'-composite');
}
for(let i=0;i<12;i++){
  const x=(i%4)*362+2, y=Math.floor(i/4)*362+2;
  tile('docs/pass-383/places.png',i,'358x358+'+x+'+'+y);
}
tile('src/art/horn-stake.png',12);
tile('src/art/horn-stake.png',13,null,true);
tile('src/art/field-props.png',14,'418x418+0+836');
tile('src/art/field-props.png',15,'418x418+418+418');
execFileSync('convert',[...args,'-quality','92',process.argv[2]||'src/art/places.webp']);
