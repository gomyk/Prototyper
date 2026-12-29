// Publish only what the game server serves, without the development lore book or saves.
import {copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync, rmSync} from 'node:fs';
const output='dist/wellside';
rmSync(output,{recursive:true,force:true});
for(const dir of ['src/art','src/audio','vendor'])mkdirSync(output+'/'+dir,{recursive:true});
function copy(path,target=path){copyFileSync(path,output+'/'+target);}
const sources=['index.html',...readdirSync('src').filter(x=>/\.(js|css|html)$/.test(x)).map(x=>'src/'+x)];
const text=sources.map(file=>readFileSync(file,'utf8')).join('\n');
for(const file of sources)copy(file);
for(const file of readdirSync('src/art')){
  if((file.endsWith('.png') || file.endsWith('.webp')) && (text.includes(file)||/^(field|land)-/.test(file)))copy('src/art/'+file);
}
for(const file of readdirSync('src/audio'))if(file.endsWith('.wav'))copy('src/audio/'+file);
copy('node_modules/phaser/dist/phaser.esm.min.js','vendor/phaser.js');
copy('node_modules/phaser/LICENSE.md','vendor/phaser-license.txt');
copy('docs/audio-credits.md','audio-credits.txt');
const clientId=process.env.GOOGLE_CLIENT_ID?.trim();
if(clientId){
  if(!/^[\w-]+\.apps\.googleusercontent\.com$/.test(clientId))throw Error('Invalid Google web client ID');
  writeFileSync(output+'/src/google-config.js','export const clientId = '+JSON.stringify(clientId)+';\n');
}
