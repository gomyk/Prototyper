// Viewed against the light, the blank edge of the household list carries a name.
export function householdList(signed){
  const ns='http://www.w3.org/2000/svg';
  const paper=document.createElementNS(ns,'svg');
  paper.classList.add('household-list');
  paper.setAttribute('viewBox','0 0 264 68');
  paper.setAttribute('role','img');
  paper.setAttribute('aria-label',signed?'여덟째 집 옆에 눌린 나루 두 글자, 끝이 꺾인 마지막 획':'여덟째 집 옆에 움푹 눌린 종이');
  function line(d,color,width,fill='none'){
    const p=document.createElementNS(ns,'path');
    for(const [key,value] of Object.entries({d,fill,stroke:color,'stroke-width':width,'stroke-linecap':'round','stroke-linejoin':'round'})){
      p.setAttribute(key,value);
    }
    paper.append(p);
    return p;
  }
  line('M2 3L262 1V53L247 66H5L1 52Z','#a07048',2,'#f7dfac');
  line('M247 65L248 52H262','#a07048',1,'#c7975f');
  line('M10 18H248M10 48H242M127 7V60','#d7b383',1);
  for(let i=0;i<8;i++){
    const x=14+(i%4)*28,y=i<4?9:36;
    line('M'+x+' '+(y+9)+'l10-9 10 9h-3v10h-6v-6h-3v6h-6v-10Z',
      i===7?'#80411e':'#996a49',2,i===7?'#db975d':'#f7dfac').classList.add('house');
  }
  if(!signed){
    line('M149 37l16-3M176 21l-1 17M199 22l12 1M202 41l21-2','#d2aa71',3);
    line('M149 39l16-3M178 21l-1 17M199 24l12 1M202 43l21-2','#fff1cd',2);
  }else{
    const name='M145 18l1 22 21-4M175 12l-1 40M175 28l11-1M196 13l28 1-1 9-25-1 1 10 27-1M190 40l44-1M212 40l-1 16 8-5';
    line(name,'#fff3ce',5).setAttribute('transform','translate(1 2)');
    line(name,'#845131',3.6).classList.add('signature');
  }
  return paper;
}
