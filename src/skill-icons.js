import {paintedIcon} from './painted-icons.js';
// Each glyph is drawn on a 24×24 grid. The same tile is used by the action
// bar and the book so moving a technique never changes its silhouette.
const symbols = {
  knight: ['M4 5L12 2L20 5V12L18 16L12 21L6 16L4 12Z','M12 5V17M8 10H16'],
  beast: ['M2 11L7 3L6 9L4 13L2 14ZM7 15L14 2L12 12L8 17ZM12 19L22 6L19 15L13 21Z','M9 14L12 8M15 17L19 12'],
  priest: ['M12 1L15 9L22 12L15 15L12 23L9 15L2 12L9 9Z','M12 7V17M8 12H16'],
  herbalist: ['M10 4H14V9L20 16V20H4V16L10 9Z','M9 4H15M8 14H16M8 17H11'],
  rogue: ['M3 3L9 6L18 17L16 19L5 9ZM21 3L15 6L6 17L8 19L19 9Z','M4 15L9 20M15 20L20 15'],
  hunter: ['M3 5L9 3L16 5L19 9L20 16L18 21L16 14L13 9L9 7Z','M4 20L20 4M15 4H20V9M4 17V20H7'],
  field: ['M12 2L20 8L18 18L12 22L6 18L4 8Z','M8 9L12 6L16 9L12 17Z'],
  burst: ['M2 13L10 9L14 2L14 8L22 5L16 13L19 18L12 16L7 22L8 15Z','M7 15L16 9M4 8H6M19 14H21'],
  leaf: ['M2 12H17C24 12 23 4 18 4Q14 4 14 7Q16 5 18 6C21 7 20 10 17 10Z',
         'M3 7H8C12 7 11 2 8 3Q7 3 7 4M4 16H14C19 16 18 22 14 21Q12 21 12 19'],
  wave: ['M2 16Q10 1 18 5L22 11L16 9L14 13L21 16Q15 23 2 16Z','M4 16Q9 11 12 10M11 15L16 17'],
  vine: ['M4 12L10 4H17L20 7L18 14L12 20H5L3 17L7 12L10 14L8 16H11L16 10L15 8H12L7 15Z','M4 4L20 20M7 4L4 7M20 17L17 20'],
  ward: ['M12 2L21 7V15L12 22L3 15V7ZM12 6L7 9V13L12 17L17 13V9Z','M12 8V15M9 11H15'],
  silence: ['M4 10H8L14 5V19L8 14H4ZM18 8L21 12L18 16Z','M4 20L20 4'],
  drop: ['M12 2L19 13V17L15 21H9L5 17V13Z','M8 14V16L11 18M12 8V10'],
  wing: ['M3 20L7 8L22 3L18 9L11 11L18 11L14 15L9 15L7 20Z','M4 20L11 9L17 7'],
  thorn: ['M5 19L7 12L2 10L11 9L12 3L15 7L22 2L17 11L21 13L13 14L11 21L8 17Z','M5 19L17 7'],
  spring: ['M3 17L8 15L12 17L16 15L21 17V20L16 18L12 20L8 18L3 20ZM12 2L16 10L12 14L8 10Z','M4 7V11M2 9H6M19 4V8M17 6H21'],
  diamond: ['M3 12L12 2L21 12L12 22ZM7 12L12 17L17 12L12 7Z','M12 2V13M8 9L12 13L16 9'],
  echo: ['M3 6H7L13 12L7 18H3L9 12ZM11 6H15L21 12L15 18H11L17 12Z','M4 7L9 12M12 7L17 12'],
  star: ['M12 1L15 8L22 9L17 14L18 22L12 18L6 22L7 14L2 9L9 8Z','M12 8V16M8 12H16'],
  book: ['M2 5H9L12 7L15 5H22V19H15L12 21L9 19H2Z','M12 7V19M5 9H8M5 12H8M16 9H19M16 12H19'],
};
export function paintSkill(canvas,icon) {
  if(canvas.dataset.glyph===icon)return;
  canvas.dataset.glyph=icon;
  canvas.width=canvas.height=96;
  if(!icon){paintedIcon(canvas,null);return;}
  const [shape,detail]=symbols[icon];
  const ctx=canvas.getContext('2d');
  ctx.scale(4,4);
  ctx.lineJoin=ctx.lineCap='round';
  const shapePath=new Path2D(shape);
  const tone=({knight:'#86aabb',beast:'#c88049',priest:'#d1a24e',herbalist:'#79a78f',
    rogue:'#9d88ad',hunter:'#64978a',field:'#72a7b4',ward:'#a3a5cf',silence:'#d58472',
    drop:'#db806b',wave:'#7fb2c3',spring:'#7fb2c3',leaf:'#679887',book:'#e8cf9e'})[icon]??'#d1a875';
  const wash=ctx.createLinearGradient(5,2,18,22);
  wash.addColorStop(0,'#fffaf0');wash.addColorStop(.52,tone);wash.addColorStop(1,tone);
  ctx.fillStyle=wash;
  ctx.fill(shapePath,'evenodd');
  ctx.strokeStyle='#302c25';
  ctx.lineWidth=1.45;
  ctx.stroke(shapePath);
  ctx.lineWidth=1.25;
  ctx.stroke(new Path2D(detail));
  paintedIcon(canvas,icon);
}
