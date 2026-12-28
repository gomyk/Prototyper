// Four poses per cycle. Use distance travelled after collision resolution.
const stride=80;
export function advanceWalk(game,travelled,dashing){
  game.walking=travelled>.1;
  if(!game.walking || dashing || game.fallen || game.revival){
    game.walkPhase=0;
    return;
  }
  game.walkPhase=((game.walkPhase??0)+travelled/stride)%1;
}

export function walkFrame(phase){
  return Math.floor(phase*4)%4;
}
