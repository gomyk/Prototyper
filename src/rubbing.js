// The cuts keep the same outline and spacing on paper and on the tree.
export function rubbing(count=3,tree=false){
  const ns='http://www.w3.org/2000/svg';
  const sheet=document.createElementNS(ns,'svg');
  sheet.classList.add('rubbing');
  sheet.setAttribute('viewBox','0 0 264 58');
  sheet.setAttribute('role','img');
  sheet.setAttribute('aria-label',tree?'풀린 끈 옆 세 나이테마다 끝이 꺾인 같은 칼자국':'갈라진 나무와 집 여덟 채, '+(count===1?'자국 한 줄':'같은 자국 세 줄'));
  function path(d,fill='none',stroke='#684431',width=2){
    const line=document.createElementNS(ns,'path');
    for(const [key,value] of Object.entries({d,fill,stroke,'stroke-width':width,'stroke-linejoin':'round'})){
      line.setAttribute(key,value);
    }
    sheet.append(line);
    return line;
  }
  if(tree){
    path('M2 2H253L261 9L257 25L263 44L255 56H1L6 33Z','#c99561','#8a552c');
    for(let x=21;x<260;x+=18){
      path('M'+x+' 3q16 26 0 52','none','#875326',2);
      path('M'+(x+3)+' 3q16 26 0 52','none','#eabc86',2);
    }
    const cord='M5 33Q45 8 68 32C103 67 111 6 87 13S65 51 118 26Q149 9 161 32L174 36M162 32l10-5M162 32l5 12';
    path(cord,'none','#704125',8);
    path(cord,'none','#fae0ae',4);
  }else{
    path('M2 1H257L263 9L259 28L262 40L258 57H3L6 44L1 31L5 15Z','#f7deb1','#ad804e');
    path('M12 40H49M18 45H40M53 31H243M61 17H236M58 40H166M181 40H238','none','#cba474',1);
    path('M19 35L28 23H23L34 7L46 23H41L51 35H37V43H31V35Z','#795536');
    path('M34 13l-2 9 5 5-3 11','none','#ebce9d',2);
    path('M48 26Q56 23 65 26T84 26T103 26T122 26T141 26T160 26T179 26T198 26');
    for(let x=65;x<=184;x+=17){
      path('M'+(x-6)+' 25l6-6 6 6v8h-12z','#e9c897').classList.add('house-mark');
      path('M'+(x-1)+' 32v-4h2v4','#684431','#684431',1);
    }
  }
  for(let i=0;i<count;i++){
    const cut='M'+(201+i*18)+' 10l8 15-5 10 9 12 1-7';
    if(tree)path(cut,'none','#ffdd94',6);
    path(cut,'none','#4d3026',3.4).classList.add('cut');
  }
  return sheet;
}
