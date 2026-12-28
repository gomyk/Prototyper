import {inkPaw} from './signal-mark.js';

export const ledgerEntry=[
  '나루가 베껴 그린 길이다. 빵집 앞에서 한 뼘 휘어진 자리까지 덮개와 똑같다. 모서리에 빵 부스러기가 붙어 있다.',
  '나　앞발 두 개, 뒷발 두 개. 어라? 부스러기를 털어 보니 옆에 한 쌍이 더 있네?',
  '종이를 비스듬히 세우자 눌린 선들이 드러난다. 동쪽 문에서 시작한 길이 여덟 갈래로 갈라진다.',
].join('\n');

export function ledgerPrints(revealed){
  const ns='http://www.w3.org/2000/svg';
  const sheet=document.createElementNS(ns,'svg');
  sheet.setAttribute('viewBox','0 0 264 62');
  sheet.setAttribute('role','img');
  sheet.setAttribute('aria-label',revealed?'큰 발자국 넷과 작은 앞발 자국 둘':'큰 발자국 넷, 모서리에 붙은 빵 부스러기');
  sheet.classList.add('ledger-prints');
  function path(d,fill,stroke){
    const p=document.createElementNS(ns,'path');
    p.setAttribute('d',d);
    p.setAttribute('fill',fill);
    if(stroke)p.setAttribute('stroke',stroke);
    sheet.append(p);
  }
  path('M1 1H263V48L249 61H1Z','#ffe9bf','#a57846');
  path('M249 61V48H263Z','#c59b64','#a57846');
  path('M6 11H256M6 31H256M6 51H245M15 4V58','none','#d8bd92');
  for(const [x,y,a] of [[23,6,-18],[60,21,9],[104,6,-15],[140,20,9]])inkPaw(sheet,x,y,1.08,a);
  if(revealed){
    inkPaw(sheet,193,17,.74,-18);
    inkPaw(sheet,222,12,.74,10);
  }else{
    path('M194 23l7-8 19 4 3 10-10 7-16-2zM226 16l6-4 10 5-2 11-8 4-7-6zM185 36l4-3 4 4-4 4zM224 39l6-3 3 4-5 3z','#d79542','#925627');
    path('M202 21l8 2-3 5-9-3zM230 18l5-2 4 3-6 5zM212 31l5-6 2 4z','#ffdc8f');
  }
  return sheet;
}
