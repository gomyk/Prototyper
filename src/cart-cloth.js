// The same swatch becomes a keepsake on the day Naru explains the bend.
import {HUNT_GOAL} from './rules.js';

export function clothStage(count,reported){
  const stitches=reported?HUNT_GOAL:Math.max(0,Math.min(HUNT_GOAL,Math.floor(count)));
  const caption=reported?'잠든 개를 빙 돌아가는 길':
    stitches===HUNT_GOAL?'장갑에 남겨 둔 짧은 실':
    stitches>=HUNT_GOAL/2?'빈자리를 돌아가는 길':
    stitches?'집을 표시한 두 매듭':'나루의 수레 덮개';
  return {stitches,caption};
}

export function cartCloth(count,reported=false){
  const {stitches,caption}=clothStage(count,reported);
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.classList.add('naru-cloth');
  svg.setAttribute('role','img');
  svg.setAttribute('aria-label',caption+' · 실밥 '+stitches+' / '+HUNT_GOAL);
  svg.setAttribute('viewBox','0 0 320 98');
  const path=(d,stroke,width=2,fill='none',dash='')=>{
    const line=document.createElementNS(svg.namespaceURI,'path');
    line.setAttribute('d',d);
    line.setAttribute('fill',fill);
    line.setAttribute('stroke',stroke);
    line.setAttribute('stroke-width',width);
    if(dash)line.setAttribute('stroke-dasharray',dash);
    svg.append(line);
    return line;
  };
  const edge='#877057',ink='#58372f',thread='#8d3824';
  path('M5 5H315V93H5Z',edge,1.4,'none','5 5');
  // Houses, a stream and four planks. The road between them is worked a stitch at a time.
  path('M57 21V59H17V34L36 17L57 34M16 34H60M42 58V43H32V58M49 24V16H55V30',ink,2.5);
  path('M22 40H27V46H22ZM46 40H51V46H46Z',ink,1,edge);
  path('M228 12Q209 28 223 48T211 85M241 12Q222 28 236 48T224 85','#726650',2,'none','3 5');
  path('M204 37L239 46L244 29L210 20Z',ink,2,'#d8ba86');
  path('M218 22L212 39M226 25L220 41M235 28L229 43',ink,1.8);
  for(const x of [270,293]){
    path('M'+x+' 20l-10 19h5l-9 13h28l-9-13h5zM'+x+' 52v8',edge,2);
  }
  const road='M32 71 C66 73 66 39 99 38 C132 36 115 78 160 78 C212 78 183 22 226 34 S244 83 294 71';
  const guide=path(road,'#8f7b61',2,'none','1 8');
  guide.setAttribute('opacity','.6');
  if(stitches){
    const seam=path(road,thread,3.8);
    seam.setAttribute('pathLength',HUNT_GOAL);
    seam.setAttribute('stroke-dasharray','0.63 0.37 '.repeat(stitches)+'0 '+HUNT_GOAL);
    path('M20 78Q36 60 31 73Q26 84 23 71Q22 65 32 72Q39 79 41 68Q41 62 34 71L45 79',thread,2.6);
  }
  if(reported){
    path('M132 48Q123 35 137 34L141 23L150 32Q176 19 184 36Q191 50 171 51H137Q123 51 130 44L139 43',ink,2.7,'#c69b68');
    path('M135 38q2 3 5 0M144 34l7-9l-1 14M127 43h3M181 38Q176 32 165 41Q157 51 176 50',ink,2.5);
    const tail=path('M187 36Q194 46 179 52Q162 58 153 49',thread,3);
    tail.classList.add('thread-tail');
    tail.setAttribute('pathLength','1');
    const turn=path('M99 38 C132 36 115 78 160 78 C212 78 183 22 226 34','#f6b550',4.2);
    turn.classList.add('thread-turn');
    turn.setAttribute('pathLength','1');
    turn.setAttribute('opacity','0');
  }else if(stitches===HUNT_GOAL){
    path('M259 18Q267 5 277 15T301 14',thread,2.8,'none','4 3');
  }
  return svg;
}
