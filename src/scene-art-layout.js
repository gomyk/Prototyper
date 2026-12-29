// Bounds from the alpha of each atlas cell, in source image pixels.
export const SPRITES = {
  knight: { atlas: 'people', source: [152, 64, 193, 331], height: 64, direction: -1 },
  beast: { atlas: 'people', source: [514, 48, 286, 353], height: 69 },
  priest: { atlas: 'people', source: [967, 63, 282, 342], height: 63 },
  herbalist: { atlas: 'people', source: [1401, 63, 243, 341], height: 61 },
  rogue: { atlas: 'people', source: [127, 499, 224, 343], height: 62 },
  hunter: { atlas: 'people', source: [544, 495, 259, 349], height: 63 },
  child: { atlas:'cast', source:[128,540,278,460], height:45 },
  caretaker: { atlas: 'people', source: [994, 489, 209, 361], height: 62 },
  trainer: { atlas: 'people', source: [1414, 480, 289, 367], height: 66 },
  merchant: { atlas: 'cast', source: [118, 40, 284, 441], height: 62 },
  smith: { atlas: 'cast', source: [593, 35, 315, 448], height: 65 },
  ranger: { atlas: 'cast', source: [1066, 34, 392, 448], height: 66 },
  wolf: { atlas: 'creatures', source: [145, 156, 385, 316], height: 43 },
  boar: { atlas: 'creatures', source: [716, 161, 416, 314], height: 46 },
  elite: { atlas: 'creatures', source: [102, 709, 495, 432], height: 74 },
  training: { atlas: 'creatures', source: [723, 697, 397, 443], height: 53 },
  echo: { atlas: 'expansion', source: [148, 158, 384, 332], height: 49 },
  moss: { atlas: 'expansion', source: [732, 152, 337, 334], height: 47 },
  briar: { atlas: 'expansion', source: [143, 706, 445, 421], height: 56 },
  forestboss: { atlas: 'expansion', source: [732, 645, 370, 490], height: 92, direction: -1 },
};

// Depth and masks follow the painted footprints in world coordinates.
export const WELL_MASK = { depth: 542, points: [[219, 416], [248, 352], [310, 358], [346, 372], [375, 407], [356, 429], [358, 461], [370, 475], [370, 523], [348, 544], [322, 549], [239, 547], [201, 532], [198, 503], [225, 483]] };

export const OCCLUDERS = [
  { depth: 513, points: [[620, 392], [644, 400], [645, 378], [662, 370], [683, 375], [691, 386], [689, 510], [655, 512], [622, 493]] },
  { depth: 513, points: [[742, 379], [753, 371], [774, 371], [785, 377], [786, 399], [810, 387], [817, 394], [816, 493], [785, 511], [746, 513]] },
  WELL_MASK,
  { depth: 817, points: [[0, 555], [64, 543], [124, 572], [189, 674], [192, 689], [170, 704], [167, 774], [123, 807], [0, 837]] },
  { depth: 847, points: [[424, 656], [514, 544], [625, 572], [657, 595], [672, 633], [701, 667], [692, 789], [655, 832], [558, 847], [464, 809], [451, 698]] },
];

export const MOSS = [
  [322, 508], [329, 508], [329, 501], [337, 501], [337, 506], [342, 506],
  [342, 500], [348, 500], [348, 495], [354, 495], [354, 490], [361, 490],
  [361, 497], [368, 497], [366, 506], [362, 506], [362, 519], [357, 519],
  [357, 531], [349, 531], [349, 538], [343, 538], [343, 525], [337, 525],
  [337, 517], [330, 517], [330, 514], [322, 514],
];

// Keep hair and both cheeks inside the atlas cell when changing speakers.
export function portraitCrop(id){
  const [x,y,w,h]=SPRITES[id].source;
  const side=Math.round(Math.min(w,h*.58));
  return [x+Math.round((w-side)*.46),y,side,side];
}

// Include wide boss poses, lunges, hit recoil, status glyphs and shadows.
export function actorVisible(view,entity){
  return entity.x+100>=view.left && entity.x-100<=view.right &&
    entity.y+48>=view.top && entity.y-128<=view.bottom;
}

// Only a building crossing the wavefront needs both versions of its art.
export function waveTint([x,y,w,h],wave){
  const dx=Math.abs(wave.x-x-w/2),dy=Math.abs(wave.y-y-h/2);
  if(Math.hypot(dx+w/2,(dy+h/2)/.76)<=wave.radius)return true;
  if(Math.hypot(Math.max(0,dx-w/2),Math.max(0,dy-h/2)/.76)>=wave.radius)return false;
  return null;
}

// Row order matches docs/pass-383/pack-places.mjs.
const landmarks = [
  'well', 'workshop', 'graytree', 'market',
  'press', 'windmill', 'cart', 'mill',
  'skiff', 'spring', 'tower', 'bell',
  'hornWest', 'hornEast', 'apiary', 'hive',
];
export function landmarkCrop(id) {
  const index = landmarks.indexOf(id);
  return index < 0 ? null : [index % 4 * 128, Math.floor(index / 4) * 128, 128, 128];
}
