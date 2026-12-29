// Coordinates are shared by collision, terrain, the bestiary and route finding.
// Connect both existing valleys in unused space within the world map.
export const MEADOW={x:2440,y:2360,w:2520,h:2020,scale:1,name:'들꽃 고개'};
export const MEADOW_BOUNDS=[
  [2440,2360,4960,4380],
  [2090,3130,2570,3270],
  [3740,1950,3890,2470],
  [2090,3560,2560,3710],
];
const originalRoads=[
  [[1428,3101],[1550,3170],[1700,3200],[1940,3190],[2130,3200],[2470,3200],
   [2630,3180],[2770,3090],[2930,3050],[3060,3080],[3260,3180],[3410,3180],
   [3580,3120],[3670,2990],[3650,2790],[3750,2630],[3810,2430],[3810,2200],
   [3816,1980],[3816,1956]],
  [[2930,3050],[2900,3210],[2920,3390],[3090,3610],[3270,3650],[3390,3780],
   [3570,3910],[3820,3930],[3990,3870],[4140,3680],[4180,3480],[4060,3260],
   [3850,3130],[3580,3120]],
  [[4180,3480],[4390,3400],[4480,3230],[4470,3030],[4330,2820],[4140,2670],[3970,2650],[3750,2630]],
].map(row=>row.map(([x,y])=>({x,y})));
export const hornTrail=[
  [2100,3630],[2190,3640],[2350,3640],[2530,3620],[2670,3600],
  [2840,3647],[2980,3650],[3090,3610],
].map(([x,y])=>({x,y}));
export const meadowRoads=[...originalRoads,hornTrail];
export const meadowSites={
  apiary:{name:'길가 꿀 가판대',kind:'site',x:3250,y:3133,focus:{left:77,right:77,top:184,bottom:0}},
  hive:{name:'꽃밭 벌통',kind:'site',x:3980,y:3805,focus:{left:77,right:58,top:144,bottom:0}},
};
export function pathDistance(x,y,roads=meadowRoads){
  let best=Infinity;
  for(const road of roads)for(let i=1;i<road.length;i++){
    const a=road[i-1],b=road[i],dx=b.x-a.x,dy=b.y-a.y;
    const t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy)));
    best=Math.min(best,(x-a.x-t*dx)**2+(y-a.y-t*dy)**2);
  }
  return Math.sqrt(best);
}
export function randomStream(seed){
  return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
}
const random=randomStream(366);
const originalObjects=[];
const add=(id,x,y,size,solid=true)=>originalObjects.push({id,x,y,size,solid});
add('stall',3250,3093,154);
add('hive',3980,3770,116);
add('hive',4050,3670,93);
add('bench',3410,3100,91);
for(const [x,y] of [[2510,3140],[3880,2430],[3000,3140],[4090,3540]])add('sign',x,y,74);
for(const [x,y] of [[3120,3030],[3348,3040],[3905,3725],[4260,2700],[4340,2708]])add('fence',x,y,93);
for(const [x,y] of [[2760,2975],[3110,2885],[3460,2990],[3820,3340],[3840,3780],[4580,3300]])
  add('blossom',x,y,182);
const trees=['oak','pear','pine','blossom'];
function near(x,y,r){
  return originalObjects.some(o=>(o.x-x)**2+(o.y-y)**2<(r+o.size*.38)**2);
}
// Break up long exposed edges with irregular wooded margins. Gaps line up
// with the two collision corridors and remain clear for travellers.
for(let row=0;row<3;row++){
  for(let side=0;side<4;side++){
    for(let d=-130;d<(side%2?2150:2650);d+=83+random()*46){
      const delta=Math.round(54-row*100+random()*68);
      const x=Math.round(side%2?(side===1?4960-delta:2440+delta):2440+d);
      const y=Math.round(side%2?2360+d:(side===0?2360+delta:4380-delta));
      if(pathDistance(x,y,originalRoads)<116)continue;
      add(trees[Math.floor(random()*4)],x,y,Math.round(151+random()*82));
    }
  }
}
for(let i=0;i<220;i++){
  const x=Math.round(2610+random()*2180),y=Math.round(2560+random()*1630);
  if(pathDistance(x,y,originalRoads)<105||near(x,y,90))continue;
  const id=['oak','pear','pine','blossom','rock','stump'][i%6];
  add(id,x,y,Math.round((i%6>=4?53:132)+random()*55));
}
// Cut only the new passage after seeding the forest. Altering the seed
// sequence would move trunks onto existing saves elsewhere in the meadow.
export const meadowObjects=originalObjects.filter(o=>pathDistance(o.x,o.y,[hornTrail])>=o.size*.46+38);
export const meadowWalls=meadowObjects.filter(o=>o.solid).map(({id,x,y,size})=>{
  const width=Math.round(size*(trees.includes(id)?.18:id==='sign'?.19:.76));
  const height=Math.round(size*(id==='fence'?.12:.17));
  return {x:x-width/2,y:y-height*.75,width,height};
});
