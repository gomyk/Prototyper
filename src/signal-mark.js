// Naru sketches the same footprints on both boards of the cart.
export function signalMark(){
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg');
  svg.classList.add('signal-mark');
  svg.setAttribute('role','img');
  svg.setAttribute('aria-label','작은 발자국 둘, 긴 꼬리 하나');
  svg.setAttribute('viewBox','0 0 154 40');
  for(const x of [6,48]){
    const paw=document.createElementNS(ns,'g');
    paw.setAttribute('transform','translate('+x+' 4) rotate(-12 16 16)');
    const pad=document.createElementNS(ns,'path');
    pad.setAttribute('d','M6 23Q16 6 26 22Q32 33 19 29L12 29Q0 33 6 23Z');
    paw.append(pad);
    for(const [cx,cy] of [[4,13],[12,6],[21,6],[29,13]]){
      const toe=document.createElementNS(ns,'ellipse');
      for(const [key,value] of Object.entries({cx,cy,rx:3.2,ry:4.1}))toe.setAttribute(key,value);
      paw.append(toe);
    }
    svg.append(paw);
  }
  const tail=document.createElementNS(ns,'path');
  tail.setAttribute('d','M94 28C103 3 128 43 146 9Q139 33 115 26Q105 22 94 32Z');
  svg.append(tail);
  return svg;
}
