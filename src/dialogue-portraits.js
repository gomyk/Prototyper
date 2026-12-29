// Portraits are optional. The field sprite stays in place until the sheet loads.
// Ignore a delayed response if the reader has already moved to another line.
let sheet;
const current = new WeakMap();
const frames = {
  child: [[82,28,482,536],[686,28,482,536]],
  caretaker: [[72,662,484,530],[677,662,484,530]]
};

export function dialoguePortrait(canvas,id,relieved,colored) {
  current.delete(canvas);
  delete canvas.dataset.expression;
  if (relieved == null || !Object.hasOwn(frames,id)) return;
  if (!sheet) {
    sheet = new Image();
    sheet.src = '/src/art/moa-naru.webp';
  }
  const request = {};
  current.set(canvas,request);
  function draw() {
    if (current.get(canvas)!==request || canvas.dataset.portrait!==id) return;
    const [x,y,w,h] = frames[id][Number(relieved)];
    const size=canvas.width;
    const ctx=canvas.getContext('2d');
    ctx.clearRect(0,0,size,size);
    ctx.drawImage(sheet,x,y,w,h,0,0,size,size*h/w);
    if(!colored){
      const pixels=ctx.getImageData(0,0,size,size);
      const d=pixels.data;
      for(let i=0;i<d.length;i+=4){
        d[i]=d[i+1]=d[i+2]=Math.round(.213*d[i]+.715*d[i+1]+.072*d[i+2]);
      }
      ctx.putImageData(pixels,0,0);
    }
    canvas.dataset.expression=relieved?'relieved':'concerned';
  }
  if(sheet.complete && sheet.naturalWidth)draw();
  else if(!sheet.complete)sheet.addEventListener('load',draw,{once:true});
}
