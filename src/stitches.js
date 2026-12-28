import {HUNT_GOAL} from './rules.js';

export function threadClue(count){
  if(count===1)return '끝에 매듭이 두 개다.';
  if(count===HUNT_GOAL/2)return '실을 맞대니 길이 한 뼘 돌아간다.';
  if(count===HUNT_GOAL)return '짧은 실은 장갑 안에 챙겼다.';
  return '';
}

// Two loops and a loose end, like the double knots on Naru’s cart cover.
export function paintKnot(canvas){
  canvas.width=canvas.height=64;
  const ctx=canvas.getContext('2d');
  ctx.lineCap='round';
  ctx.strokeStyle='#edcf98';
  ctx.lineWidth=5;
  ctx.beginPath();
  ctx.moveTo(7,53);
  ctx.bezierCurveTo(3,30,38,45,25,30);
  ctx.bezierCurveTo(7,14,15,59,39,30);
  ctx.bezierCurveTo(56,9,22,10,33,30);
  ctx.bezierCurveTo(42,43,58,19,56,9);
  ctx.stroke();
}
