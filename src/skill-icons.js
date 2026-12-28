// Each glyph is drawn on a 24×24 grid. The same tile is used by the action
// bar and the book so moving a technique never changes its silhouette.
const symbols = {
  knight: ['#5b729b','#a8dbff','M4 5L12 2L20 5V12L18 16L12 21L6 16L4 12Z','M12 5V17M8 10H16'],
  beast: ['#904732','#ffb05c','M2 11L7 3L6 9L4 13L2 14ZM7 15L14 2L12 12L8 17ZM12 19L22 6L19 15L13 21Z','M9 14L12 8M15 17L19 12'],
  priest: ['#a66a30','#ffdc72','M12 1L15 9L22 12L15 15L12 23L9 15L2 12L9 9Z','M12 7V17M8 12H16'],
  herbalist: ['#25674f','#8fe492','M10 4H14V9L20 16V20H4V16L10 9Z','M9 4H15M8 14H16M8 17H11'],
  rogue: ['#73376a','#f690b7','M3 3L9 6L18 17L16 19L5 9ZM21 3L15 6L6 17L8 19L19 9Z','M4 15L9 20M15 20L20 15'],
  hunter: ['#2d7477','#93f2c5','M3 5L9 3L16 5L19 9L20 16L18 21L16 14L13 9L9 7Z','M4 20L20 4M15 4H20V9M4 17V20H7'],
  field: ['#3b6583','#86e0dc','M12 2L20 8L18 18L12 22L6 18L4 8Z','M8 9L12 6L16 9L12 17Z'],
  burst: ['#9c442e','#ffad53','M2 13L10 9L14 2L14 8L22 5L16 13L19 18L12 16L7 22L8 15Z','M7 15L16 9M4 8H6M19 14H21'],
  leaf: ['#33715c','#80ebb3','M4 15V10L9 6L20 3L18 14L14 18H8Z','M4 21L15 9M10 14V10M10 14H15'],
  wave: ['#2a599b','#67cfff','M2 16Q10 1 18 5L22 11L16 9L14 13L21 16Q15 23 2 16Z','M4 16Q9 11 12 10M11 15L16 17'],
  vine: ['#4a6a40','#c7e074','M4 12L10 4H17L20 7L18 14L12 20H5L3 17L7 12L10 14L8 16H11L16 10L15 8H12L7 15Z','M4 4L20 20M7 4L4 7M20 17L17 20'],
  ward: ['#545996','#b9bcff','M12 2L21 7V15L12 22L3 15V7ZM12 6L7 9V13L12 17L17 13V9Z','M12 8V15M9 11H15'],
  silence: ['#903846','#ff8581','M4 10H8L14 5V19L8 14H4ZM18 8L21 12L18 16Z','M4 20L20 4'],
  drop: ['#82324c','#f56786','M12 2L19 13V17L15 21H9L5 17V13Z','M8 14V16L11 18M12 8V10'],
  wing: ['#287388','#82e8ff','M3 20L7 8L22 3L18 9L11 11L18 11L14 15L9 15L7 20Z','M4 20L11 9L17 7'],
  thorn: ['#735081','#d9a8ff','M5 19L7 12L2 10L11 9L12 3L15 7L22 2L17 11L21 13L13 14L11 21L8 17Z','M5 19L17 7'],
  spring: ['#22659a','#6fd4ff','M3 17L8 15L12 17L16 15L21 17V20L16 18L12 20L8 18L3 20ZM12 2L16 10L12 14L8 10Z','M4 7V11M2 9H6M19 4V8M17 6H21'],
  diamond: ['#933533','#ff9870','M3 12L12 2L21 12L12 22ZM7 12L12 17L17 12L12 7Z','M12 2V13M8 9L12 13L16 9'],
  echo: ['#6556a0','#cba3ff','M3 6H7L13 12L7 18H3L9 12ZM11 6H15L21 12L15 18H11L17 12Z','M4 7L9 12M12 7L17 12'],
  star: ['#97703d','#ffd588','M12 1L15 8L22 9L17 14L18 22L12 18L6 22L7 14L2 9L9 8Z','M12 8V16M8 12H16'],
  book: ['#795234','#eac884','M2 5H9L12 7L15 5H22V19H15L12 21L9 19H2Z','M12 7V19M5 9H8M5 12H8M16 9H19M16 12H19'],
};
export function paintSkill(canvas,icon) {
  if(canvas.dataset.glyph===icon)return;
  canvas.dataset.glyph=icon;
  canvas.width=canvas.height=24;
  const ctx=canvas.getContext('2d');
  if(!icon)return;
  const [shade,light,shape,detail]=symbols[icon];
  ctx.fillStyle=shade;
  ctx.fillRect(3,3,18,18);
  ctx.fillRect(1,6,22,12);
  ctx.fillRect(6,1,12,22);
  const path=new Path2D(shape);
  ctx.lineJoin='round';
  ctx.strokeStyle='#1e1728';
  ctx.lineWidth=2;
  ctx.stroke(path);
  ctx.fillStyle=light;
  ctx.fill(path,'evenodd');
  ctx.strokeStyle='#fff9d9';
  ctx.lineWidth=1.6;
  ctx.stroke(new Path2D(detail));
}
