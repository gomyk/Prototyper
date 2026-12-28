import {resourceName} from './resource.js';

export function activeStatuses(game,entity) {
  if(game.fallen || game.revival || entity.health<=0 || entity.returning)return [];
  const states=[];
  if(entity===game.player) {
    if(game.guarding?.until>game.time)states.push('guard');
    if(game.healing.some(h=>h.target==='player'&&h.ticks>0))states.push('heal');
    if(game.refreshment?.ticks>0)states.push(resourceName(entity)==='기력'?'energy':'mana');
  } else {
    if(entity.slow>0)states.push('slow');
    if(entity.forced>0)states.push('taunt');
    if(game.bleeding.some(b=>b.target===entity&&b.ticks>0))states.push('bleed');
  }
  return states;
}

// Small hard-edged motifs share the sprite's world transform, not its pose.
const motifs={
  guard:['01110','12221','12221','01210','00100'],
  heal:['00001','01121','11211','12110','10000'],
  mana:['00100','01110','11211','01110','00100'],
  energy:['0011','0110','1111','0110','0100'],
  slow:['10101','01110','11211','01110','10101'],
  taunt:['121','121','010','000','010'],
  bleed:['00100','00100','01110','12111','01110'],
};
const colors={guard:'#78caff',heal:'#91f8a8',mana:'#58adff',energy:'#ffda54',slow:'#8aeaff',taunt:'#ffac53',bleed:'#ff635c'};

function glyph(ctx,key,x,y,size=2) {
  const rows=motifs[key];
  const left=Math.round(x-rows[0].length*size/2),top=Math.round(y-rows.length*size/2);
  for(const outline of [1,0])rows.forEach((row,j)=>{
    for(let i=0;i<row.length;i++){
      if(row[i]==='0')continue;
      ctx.fillStyle=outline?'#28223b':row[i]==='2'?'#fffce1':colors[key];
      ctx.fillRect(left+i*size-outline,top+j*size-outline,size+2*outline,size+2*outline);
    }
  });
}

export function drawStatuses(ctx,game,entity,height,reduced) {
  const states=activeStatuses(game,entity);
  if(!states.length)return;
  const t=reduced ? .45 : game.time;
  const r=Math.max(15,Math.min(30,height*.42));
  ctx.save();
  ctx.translate(entity.x,entity.y);
  for(const key of states){
    if(key==='guard'){
      ctx.lineWidth=2;
      ctx.strokeStyle='#87d6ffcc';
      ctx.fillStyle='#63bdff1c';
      ctx.beginPath();
      ctx.ellipse(0,-height*.46,r+3,height*.49,0,0,Math.PI*2);
      ctx.fill();ctx.stroke();
      for(const side of [-1,1])glyph(ctx,key,side*r,-height*.44+2*Math.sin(t*3));
    } else if(key==='heal'||key==='mana'||key==='energy'){
      const side=key==='heal'?-1:1;
      for(let i=0;i<3;i++){
        const p=(t*.73+i/3)%1;
        ctx.globalAlpha=.5+.5*Math.sin(p*Math.PI);
        glyph(ctx,key,side*(r-3)+4*Math.sin(6*p+t),-height*(.12+p*.8),i===1?2:1);
      }
      ctx.globalAlpha=1;
    } else if(key==='slow'){
      for(const side of [-1,1])glyph(ctx,key,side*r*.7,-6+Math.sin(t*4),2);
    } else if(key==='taunt')glyph(ctx,key,-r,-height*.7+2*Math.sin(t*6));
    else if(key==='bleed'){
      for(let i=0;i<2;i++)glyph(ctx,key,r-5*i,height*(-.72+.45*((t*1.3+i/2)%1)),2-i);
    }
  }
  ctx.restore();
}
