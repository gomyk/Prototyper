// One stroke weight across class badges, shortcuts and the action rail.
// Inventory art remains independent of the field controls.
const glyphs={
  scales:true,anvil:true,
  knight:'M4 13Q4 4 12 4T20 13V18L15 21V14L19 11L12 13L5 11L9 14V21L4 18ZM12 4C12 1 6 1 4 4Q8 3 9 5M12 16V21',
  hunter:'M4 5Q18 2 20 19ZM4 20L20 4M15 4H20V9M5 16V19H8',
  priest:'M12 2L18 8L12 14L6 8ZM12 7V22M8 10H16M4 6L2 4M20 6L22 4',
  herbalist:'M9 3H15M10 3V9L5 15Q3 21 9 21H15Q21 21 19 15L14 9V3M7 13H17M12 15V19M10 17H14',
  rogue:'M4 3L10 7L18 17L16 19L6 9ZM14 21L20 15M18 19L21 22M14 8L20 3L18 9L15 12M9 15L6 18M4 15L10 21M6 19L3 22',
  beast:'M4 18Q6 8 14 3Q9 9 9 16L4 21ZM11 18Q14 9 20 6L15 18L11 21ZM18 21L22 14L21 19Z',
  sword:'M8 14L18 4L22 2L21 7L11 17ZM6 12L13 19M8 17L4 21L2 19L6 15',
  boot:'M3 8H8M1 12H6M5 16H8M12 6H20L17 14L19 17V20H8Q6 17 11 15L13 10Z',
  hand:'M7 13V6a1.5 1.5 0 013 0V3a1.5 1.5 0 013 0V5a1.5 1.5 0 013 0V8a1.5 1.5 0 013 0V15Q19 22 13 22Q9 22 7 19L3 12Q2 9 5 10L7 13ZM10 6V10M13 5V10M16 8V11',
  auto:'M3 10A9 9 0 0119 6L21 9M21 4V9H16M21 14A9 9 0 015 18L3 15M3 20V15H8M10 9V15L15 12Z',
  journal:'M4 5Q8 3 12 6Q16 3 20 5V20Q16 18 12 21Q8 18 4 20ZM12 6V20M7 9H9M15 9H17',
  bag:'M5 9Q5 4 12 4Q19 4 19 9L20 20H4ZM9 4Q12 0 15 4M8 20V14H16V20M9 9H15',
  charm:'M3 5L9 3Q12 9 15 3L21 5L22 11L18 12V21H6V12L2 11ZM9 13H15M12 10V16',
  sound:'M3 9H7L12 5V19L7 15H3ZM16 9Q19 12 16 15M19 6Q24 12 19 18',
};
export function ink(canvas,key){
  if(!glyphs[key])return false;
  canvas.width=canvas.height=96;
  const g=canvas.getContext('2d');
  g.scale(4,4);
  g.lineJoin=g.lineCap='round';
  const paint=(shape,fill,stroke='#312a23',width=1.25)=>{
    const path=new Path2D(shape);
    if(fill){g.fillStyle=fill;g.fill(path,'evenodd')}
    g.lineWidth=width;g.strokeStyle=stroke;g.stroke(path);
  };
  // The dark field menu uses a single ink colour. Keep the interior open.
  if(canvas.closest?.('.quick-menu') && (key==='bag'||key==='charm')){
    paint(glyphs[key],null);
  }else if(key==='anvil'){
    paint('M2 6H21V10L16 12L15 16H9L8 12Q3 11 2 6Z','#849da3');
    paint('M5 6H22V9H5Z','#d2e1df');
    paint('M9 15H15L19 19V21H5V19Z','#67777b');
    paint('M6 3H12V6H6Z','#d68d42');
    paint('M6 19H17',null,'#d1c5a7',1);
  }else if(key==='scales'){
    paint('M12 3V20M3 7L21 5M5 7L2 14H9L5 7M19 5L15 12H22L19 5',null);
    paint('M2 14H9Q6 20 2 14ZM15 12H22Q19 18 15 12Z','#d59643');
    paint('M11 18H13L18 21H6Z','#a8753d');
    paint('M12 3L15 6L12 9L9 6Z','#d8aa54');
  }else if(key==='bag'){
    paint('M8 6V4Q12 1 16 4V6','#83522f');
    paint('M5 7Q12 5 19 7L21 20Q12 23 3 20Z','#ad7041');
    paint('M7 11H17V21H7Z','#d19a5f');
    paint('M4 6Q11 4 20 6L19 12Q12 15 5 12Z','#edba77');
    paint('M10 11H14V16H10Z','#754227');
    paint('M11 13H13',null,'#ffdb7d');
  }else if(key==='charm'){
    paint('M4 6L9 3Q12 8 15 3L20 6L22 12L18 13V21H6V13L2 12Z','#8facb1');
    paint('M4 6L8 4L7 12L2 12ZM20 6L16 4L17 12H22Z','#e1b472');
    paint('M8 4L12 9L16 4M8 16L12 18L16 16M12 9V18',null);
    paint('M10 10L12 8L14 10L12 13Z','#ffe1a0');
  }else if(key==='knight'){
    paint('M10 5C6 0 2 4 1 8Q4 5 7 7L10 9L14 6Q13 1 6 2Z','#ab5639');
    paint('M5 14Q3 5 11 5Q19 4 21 13L19 18L13 22L6 19Z','#d4bc8f');
    paint('M5 13Q5 5 13 6L10 13L8 19L5 17Z','#fff1d2');
    paint('M7 12L13 10L21 12L20 15L14 13L9 15Z','#473c2e');
    paint('M9 15L14 13L20 15V18L14 22L9 19Z','#f6e3b8');
    paint('M12 16V19M14 15V20M16 16V19M18 16V18',null,'#684a2e',.8);
    paint('M6 10L8 8L10 7',null,'#fffdf0',1);
  }else if(key==='sword'){
    paint('M7 14L17 4L22 2L20 8L10 17Z','#b2c6ca');
    paint('M9 14L20 4',null,'#fff',1.2);
    paint('M7 16L9 18L5 22L2 20Z','#885630');
    paint('M4 13L6 12L12 18L11 20Z','#dcb26a');
    paint('M2 19L5 22',null,'#382719',2);
  }else if(key==='boot'){
    paint('M12 5L20 7L17 15L18 19L6 21L5 18L11 14L13 8Z','#bc8757');
    paint('M12 5L21 7L20 10L11 8Z','#efe0bf');
    paint('M2 11H8M4 14H7M12 11L15 12M11 13L14 14M6 19L17 17',null);
  }else{
    const tint={hunter:'#b6d1c1',rogue:'#d1c2da',priest:'#e3bc6c',herbalist:'#a8c8ad',beast:'#d99e65',hand:'#f4d2a7'};
    paint(glyphs[key],tint[key],key==='auto'?'#29534c':'#362f26',key==='hand'?1.35:1.55);
  }
  return true;
}
