// One pass through the dialogue for the same story objectives as playthrough --lessons.
// Count each scene once even if a reward screen also previews the next quest.
import {chapterCases as scenes} from './chapter-cases.js';
import {arrivalLines} from '../src/arrival.js';
import {CLASSES} from '../src/world.js';
import {dialogueLines} from '../src/dialogue-reader.js';

function count(texts) {
  const lines=texts.flatMap(dialogueLines);
  const characters=lines.reduce((n,line)=>n+line.words.length,0);
  // Stated estimates, not observed reading rates. Include a short pause between turns.
  const minutes=cpm=>((characters/cpm)+(lines.length*.6/60)).toFixed(1);
  return {pages:lines.length,characters,minutesAt450:minutes(450),minutesAt300:minutes(300)};
}
for(const [i,id] of Object.keys(CLASSES).entries()){
  const route=[
    ...arrivalLines.map(([,text])=>text),...scenes(250).slice(1),
    ...scenes(252).slice(2*i,2*i+2),...scenes(254).slice(0,6),
    ...scenes(255),...scenes(256),...scenes(257),...scenes(258),
    ...scenes(260),scenes(261)[0],scenes(262)[1],...scenes(263),scenes(264)[1],
  ];
  console.log(id,count(route));
}
console.log('additional well, forge and horn',count([...scenes(251),...scenes(253),...scenes(259)]));
