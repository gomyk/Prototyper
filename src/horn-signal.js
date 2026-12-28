// A pull takes one or two beats. Both the visible cord and the sound follow
// the player's actual choice, including a mistaken reply.
export function hornPulses(action){
  const order=action==='horn-right'?[1,1,2]:action==='horn-wrong'?[2,1,1]:[];
  let delay=0;
  return order.map(length=>{
    const duration=length*230;
    const pulse={duration,delay,long:length===2};
    delay+=duration+85;
    return pulse;
  });
}

export function drawPulses(toast,pulses){
  const cord=document.createElement('span');
  cord.className='horn-cord';
  cord.setAttribute('role','img');
  cord.setAttribute('aria-label','보낸 신호 · '+pulses.map(p=>p.long?'길게':'짧게').join(', '));
  for(const {long,duration,delay} of pulses){
    const bead=document.createElement('i');
    bead.className=long?'long':'short';
    bead.style.animationDuration=duration+'ms';
    bead.style.animationDelay=delay+'ms';
    cord.append(bead);
  }
  toast.prepend(cord);
}
