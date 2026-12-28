// Geometry in source-art coordinates. The project uses a continuous world;
// only the texture resolution changes between the old village and the valleys.
import {MEADOW,MEADOW_BOUNDS,meadowWalls} from './meadow.js';
export const LANDS = {
  west:  { x:-2812, y:-127, w:2812, h:2465, scale:2.1,  name:'사과향 마을' },
  south: { x:0, y:900, w:2458, h:3686, scale:2.4, name:'바람목 초지' },
  east:  { x:2240, y:-155, w:2954, h:2464, scale:2.15, name:'갈대 물길' },
  north: { x:-929, y:-3188, w:2508, h:2508, scale:2, name:'해시계 회랑' },
};
export const REGIONS={...LANDS,meadow:MEADOW};
export const WIDE = { x:-2812, y:-3188, width:8006, height:7774, right:5194, bottom:4586 };
export const LINKS = {
  west:{x:0,y:496}, south:{x:910,y:900}, east:{x:2240,y:433}, north:{x:292,y:-680},
};
export function at(key,x,y) {
  const land=REGIONS[key];
  return {x:Math.round(land.x+x*land.scale),y:Math.round(land.y+y*land.scale)};
}
export function district(p) {
  if(p.x>=2300 && p.y>=2180)return 'meadow';
  if(p.y<-680)return 'north';
  if(p.x<0)return 'west';
  if(p.x>=2240 && p.y<2309)return 'east';
  if(p.y>=900)return 'south';
  return null;
}
const boxes = {
  west:[
    [454,170,108,68],[577,220,71,56],[717,217,68,58],[811,174,89,79],
    [431,365,111,50],[748,400,115,51],[399,544,102,51],[800,626,111,46],
    [697,811,257,81],[181,875,83,58],[636,290,71,28],
    [180,454,45,37],[511,510,36,22],[646,556,40,28],[332,679,40,20],
    [601,692,30,26],[490,730,36,26],[1105,641,43,47],[978,508,33,22],
    [1139,197,41,26],[321,714,41,16],
  ],
  south:[
    [218,273,131,64],[784,533,139,44],[141,862,59,58],[530,1025,30,80],
    [889,1030,24,76],[513,1126,38,48],[782,1165,37,47],[667,1035,44,30],
    [589,132,34,22],[527,349,29,21],[784,411,26,24],[258,651,33,25],
    [611,832,37,22],[733,1304,35,22],
  ],
  east:[
    [917,311,221,63],[1027,381,203,59],[447,564,108,31],[403,594,186,48],
    [803,544,109,36],[230,863,127,63],[266,925,118,43],
    [959,825,214,81],[1065,770,99,76],[890,822,18,40],[1198,835,32,45],
    [1085,205,32,21],[366,438,31,27],[222,576,35,30],[958,523,36,23],
    [1181,563,32,22],[613,884,36,27],
  ],
  north:[
    [392,149,182,38],[697,149,204,42],[559,109,139,40],[244,566,85,84],
    [935,671,86,49],[783,669,27,65],[1070,686,54,46],[857,722,24,36],
    [227,900,54,41],[327,956,43,35],[164,963,26,39],
    [255,253,42,29],[834,253,32,22],[454,543,26,22],[671,625,39,29],
    [431,703,33,37],[826,933,35,31],[675,1084,48,26],
  ],
};
export const LAND_WALLS = Object.entries(boxes).flatMap(([key,list])=>list.map(([x,y,w,h])=>({
  ...at(key,x,y),width:Math.round(w*LANDS[key].scale),height:Math.round(h*LANDS[key].scale)
})));
// The old map and all four additional valleys are linked by actual paths.
LAND_WALLS.push(...meadowWalls);
const rects=[
  [19,26,2221,874], [0,-654,600,27],
  [-2620,58,-170,2060],[-220,458,95,529],
  [132,1030,2185,4140],[8,2440,270,3480],[856,685,986,1085],
  [2396,64,4960,2040],[2040,365,2480,476],
  [-704,-2984,1370,-815],[255,-885,351,-596],
  ...MEADOW_BOUNDS,
];
export function insideLand(p,r,open){
  if(!open && p.y<26+r)return false;
  return rects.some(([a,b,c,d],i)=>p.x>=a+r && p.y>=(i===0||i===1?b-r:b+r) &&
    p.x<=c-r && p.y<=(i===1?d+r:d-r));
}
export const HORN_RING = {...at('south',502,996),width:1025,height:530};
export const SUN_COURT = {...at('north',425,281),width:838,height:446};
