// The cuts keep the same outline and spacing on paper and on the tree.
export function rubbing(count=3){
  const ns='http://www.w3.org/2000/svg';
  const sheet=document.createElementNS(ns,'svg');
  sheet.classList.add('rubbing');
  sheet.setAttribute('viewBox','0 0 264 58');
  sheet.setAttribute('role','img');
  sheet.setAttribute('aria-label','나무와 여덟 매듭, '+(count===1?'자국 한 줄':'같은 자국 세 줄'));
  function path(d,fill='none',stroke='#684431',width=2){
    const line=document.createElementNS(ns,'path');
    for(const [key,value] of Object.entries({d,fill,stroke,'stroke-width':width,'stroke-linejoin':'round'})){
      line.setAttribute(key,value);
    }
    sheet.append(line);
    return line;
  }
  path('M2 1H257L263 9L259 28L262 40L258 57H3L6 44L1 31L5 15Z','#f7deb1','#ad804e');
  path('M12 40H49M18 45H40M53 31H243M61 17H236M58 40H166M181 40H238','none','#cba474',1);
  path('M19 35L28 23H23L34 7L46 23H41L51 35H37V43H31V35Z','#795536');
  path('M48 26Q56 23 65 26T84 26T103 26T122 26T141 26T160 26T179 26T198 26');
  for(let x=65;x<=184;x+=17){
    path('M'+x+' 19l5 6-5 7-5-7z','#d4ac78').classList.add('knot');
  }
  for(let i=0;i<count;i++){
    path('M'+(201+i*18)+' 10l8 15-5 10 9 12 1-7','none','#4d3026',3.4).classList.add('cut');
  }
  return sheet;
}
