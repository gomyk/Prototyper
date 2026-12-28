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

// Source pixels from bottom and left, measured in the gap between boots. Keep the top of each boot pinned to the body.
export const bootCuts={
  hunter:[56,122], rogue:[58,108], beast:[35,158],
  herbalist:[29,138], priest:[17,123]
};

export function bootMotion(phase,reduced){
  const angle=phase*Math.PI*2;
  const swing=Math.sin(angle);
  return {
    reach:Math.round(Math.cos(angle)*(reduced?1:2)),
    lift:reduced?0:Math.round(swing*2),
    rise:reduced?0:Math.round(swing*swing)
  };
}
