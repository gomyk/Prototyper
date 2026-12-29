// Native artwork bounds, in pixels. The painted silhouettes have uneven margins.
const kit={
  sword:[4,0,408,392], boot:[413,8,411,376], hand:[838,8,415,378],
  bag:[0,398,407,400], charm:[414,391,424,413], journal:[847,396,407,407],
  book:[380,811,466,394], auto:[846,815,407,430]
};
const tools={sound:[55,35,551,568],cancel:[681,54,517,512],scroll:[14,708,600,505],compass:[670,620,507,605]};
const skills=['knight','beast','priest','herbalist','rogue','hunter','field','burst',
  'leaf','wave','vine','ward','silence','drop','wing','thorn','spring','diamond','echo','star'];
const walnut = {strike:0, evade:1, interact:2, focus:3, stop:4, library:6};
const sheets=new Map();
const requested=new WeakMap();

function stamp(canvas,image,bounds) {
  const [x,y,w,h]=bounds;
  const size=128, scale=size/Math.max(w,h);
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d');
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(image,x,y,w,h,(size-w*scale)/2,(size-h*scale)/2,w*scale,h*scale);
  canvas.dataset.painted='true';
}

// The original glyph stays readable during loading or if an atlas fails.
// Rebinding a slot must invalidate a pending draw from its former skill.
export function paintedIcon(canvas,key) {
  requested.set(canvas,key);
  delete canvas.dataset.painted;
  if(!key)return;
  const i=skills.indexOf(key);
  const cell=walnut[key];
  const source=cell!==undefined?'walnut-actions.webp':i>=0?'skill-atlas.webp':tools[key]?'field-tools.webp':'traveller-kit.webp';
  const bounds=cell!==undefined?[cell%3*251,Math.floor(cell/3)*251,251,251]:i>=0?[Math.round(i%4*280.5)+3,Math.floor(i/4)*279+3,274,273]:tools[key]??kit[key];
  if(!bounds)return;
  if(!sheets.has(source)){
    const image=new Image();
    image.src='/src/art/'+source;
    sheets.set(source,image);
  }
  const image=sheets.get(source);
  if(image.naturalWidth && image.complete)stamp(canvas,image,bounds);
  else if(!image.complete)image.addEventListener('load',()=>{
    if(requested.get(canvas)===key)stamp(canvas,image,bounds);
  },{once:true});
}
