// Render the production inventory atlas from the 8 illustrated 8 x 5 sheets.
// node docs/lore/pack-sets.mjs <sheet-directory>
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {chromium} from 'playwright';
const input=process.argv[2];
const images=Array.from({length:8},(_,i)=>'data:image/png;base64,'+readFileSync(join(input,'sheet-'+i+'.png')).toString('base64'));
const browser=await chromium.launch({channel:process.env.PROTOTYPER_TEST_CHANNEL||'chrome'});
try{
  const page=await browser.newPage();
  const data=await page.evaluate(async images=>{
    const make=(width,height)=>Object.assign(document.createElement('canvas'),{width,height});
    const cell=80,color=make(cell*8,cell*38),gray=make(color.width,color.height);
    const ctx=color.getContext('2d');
    ctx.imageSmoothingQuality='high';
    const frames=new Set();
    for(const [column,src] of images.entries()){
      const sheet=new Image();sheet.src=src;await sheet.decode();
      const {width:w,height:h}=sheet;
      const srcCtx=make(w,h).getContext('2d',{willReadFrequently:true});
      srcCtx.drawImage(sheet,0,0);
      const pixels=srcCtx.getImageData(0,0,w,h).data;
      // Use the lowest-coverage line near each nominal cell boundary.
      const cuts=(axis,count,length)=>{
        const projection=new Uint32Array(length);
        for(let y=0;y<h;y++)for(let x=0;x<w;x++)
          if(pixels[(y*w+x)*4+3]>100)projection[axis?y:x]++;
        const result=[0];
        for(let n=1;n<count;n++){
          const center=Math.round(n*length/count);
          let min=Infinity,best=center;
          for(let k=center-19;k<=center+19;k++){
            const cost=projection[k]+Math.abs(k-center)*0.15;
            if(cost<min){min=cost;best=k;}
          }
          result.push(best);
        }
        return [...result,length];
      };
      const xs=cuts(false,8,w),ys=cuts(true,5,h);
      for(let row=0;row<38;row++){
        const tile=row===37?39:row;
        const i=tile%8,j=Math.floor(tile/8);
        let left=w,right=0,top=h,bottom=0,coverage=0;
        for(let y=ys[j];y<ys[j+1];y++)for(let x=xs[i];x<xs[i+1];x++){
          if(pixels[(y*w+x)*4+3]<120)continue;
          left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);coverage++;
        }
        if(coverage<3000||coverage>(w*h/40)*.93)throw Error('Bad frame '+column+':'+row+' '+coverage);
        const width=right-left+1,height=bottom-top+1;
        const scale=(cell-6)/Math.max(width,height);
        const tw=Math.round(width*scale),th=Math.round(height*scale);
        ctx.drawImage(sheet,left,top,width,height,column*cell+Math.floor((cell-tw)/2),row*cell+Math.floor((cell-th)/2),tw,th);
        const copy=make(cell,cell);
        copy.getContext('2d').drawImage(color,-column*cell,-row*cell);
        frames.add(copy.toDataURL());
      }
    }
    if(frames.size!==304)throw Error('Repeated frames');
    const mono=gray.getContext('2d');mono.filter='grayscale(1)';mono.drawImage(color,0,0);
    function live(source){
      const c=make(cell*8,cell*3);
      const g=c.getContext('2d');
      for(const [i,row] of [0,1,30].entries())
        g.drawImage(source,0,row*cell,cell*8,cell,0,i*cell,cell*8,cell);
      return c.toDataURL();
    }
    return {restored:color.toDataURL(),gray:gray.toDataURL(),'live-color':live(color),'live-gray':live(gray)};
  },images);
  for(const [name,url] of Object.entries(data))
    writeFileSync('src/art/sets-'+name+'.png',Buffer.from(url.split(',')[1],'base64'));
  console.log('304 distinct frames, 80 x 80, restored and gray');
}finally{await browser.close();}
