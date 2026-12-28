// Both captions and sound use the crank's timing. A loose axle clicks twice.
export function wellPulses(action){
  const first={delay:0,duration:290,tag:'well-pin'};
  if(action==='repair-well')return [first];
  if(action==='inspect-well')return [first,{delay:405,duration:340,tag:'well-echo'}];
  return [];
}

export function showWellClicks(toast,action){
  for(const {delay,duration} of wellPulses(action).reverse()){
    const word=document.createElement('strong');
    word.className='well-click';
    word.textContent='달칵. ';
    word.style.animationDelay=delay+'ms';
    word.style.animationDuration=duration+'ms';
    toast.prepend(word);
  }
}
