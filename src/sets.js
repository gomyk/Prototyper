// Rows correspond to the 80px atlas. Set id is stable across translations.
// Fields: title, role, level, source, collection bonus code (optional).
const designs=[
 ['연잎 정찰대','딜러',6,'회랑 이끼뿔','scout'],
 ['엇갈린 등끈','탱커',7,'회랑 가시등','brace'],
 ['연륜지기','탱커',11,'종문 지하 수로'],
 ['접목한 파수목','탱커',11,'묘목장 탈환'],
 ['흰사과 꽃비','힐러',11,'과수원 약손','petal'],
 ['뿔숲의 맹세','탱커',12,'밀물에 잠긴 뿌리'],
 ['흰깃 전령','딜러',11,'남문 역참'],
 ['동심원 사수','딜러',12,'서쪽 사격장'],
 ['물결 가르개','딜러',12,'염전의 집게발','scout'],
 ['소라의 자장가','힐러',12,'진주 수색'],
 ['쌍물방울','힐러',12,'두 갈래 물길'],
 ['날치 떼','딜러',13,'난파선의 날치'],
 ['황금갓 포자','힐러',13,'저녁 포자밭'],
 ['밧줄 바위','탱커',13,'닻을 내린 돌','brace'],
 ['물망초 정원','힐러',13,'염부의 뜰'],
 ['해안의 쐐기','탱커',14,'해식 동굴'],
 ['붉은 열매','딜러',14,'방파제의 덩굴'],
 ['쌍병 약제사','힐러',14,'검역소 약품 장부','petal'],
 ['보랏빛 숨결','힐러',14,'라벤더 언덕'],
 ['월계의 인장','탱커',15,'해상 조합의 인준'],
 ['푸른 백합 문장','힐러',13,'조합 성당'],
 ['바람의 깃촉','딜러',14,'불침번 갈매기','wind'],
 ['여덟째 별','힐러',14,'누락된 선원 명단','star'],
 ['하얀 갈기','탱커',14,'백사자 갑판장'],
 ['남청 유리','딜러',15,'프리즘 공방'],
 ['그믐의 파수','탱커',15,'월식의 망루','shield'],
 ['별매듭','힐러',15,'바닷길 봉합'],
 ['심해의 눈','딜러',15,'바다 밑 감시자','wind'],
 ['청람 결정','탱커',16,'깨어난 염주석'],
 ['쌍날개','딜러',16,'등대 꼭대기'],
 ['겹그늘 봉인','탱커',8,'해시계 파수꾼·그늘뿔','shield'],
 ['첫 서리','힐러',16,'얼어붙은 조수','star'],
 ['해오름 성벽','탱커',16,'등대의 첫 광선','dawn'],
 ['금빛 응답','힐러',16,'성당의 침묵','prayer'],
 ['망명왕의 관','딜러',16,'가라앉은 왕실 화물','crown'],
 ['한낮의 유성','딜러',16,'유리 하늘의 균열','meteor'],
 ['백화의 약속','힐러',16,'소금꽃의 장례','flower'],
 ['잿불 용각','공용',16,'여덟 집의 불씨','ember']
];
export const SET_SLOTS=['hands','feet','waist','head','shoulders','wrists','legs','body'];
const suffix=['장갑','장화','허리띠','투구','어깨보호구','손목보호구','바지','상의'];
const thresholds={
  scout:[{haste:.03},{power:2}],
  brace:[{health:8},{mitigation:.025}],
  petal:[{mana:12},{skill:3}],
  wind:[{haste:.05},{power:4}],
  star:[{mana:18},{skill:6}],
  shield:[{mitigation:.025},{health:22}],
  dawn:[{health:24},{mitigation:.04},{skill:8,health:16}],
  prayer:[{mana:36},{skill:9},{mana:20,haste:.07}],
  crown:[{power:5},{haste:.07},{power:5,health:20}],
  meteor:[{skill:6},{haste:.085},{skill:9,mana:15}],
  flower:[{skill:7},{health:24},{mana:36,skill:7}],
  ember:[{power:5,skill:5},{health:36,mana:24},{haste:.1,mitigation:.04},{power:7,skill:10,health:20}]
};
export const STAT_LABELS={health:'체력',mana:'마나',power:'공격력',haste:'공격 속도',mitigation:'피해 감소',skill:'기술 위력'};
export function statSummary(stats){
  return Object.entries(stats).map(([k,v])=>STAT_LABELS[k]+' +'+(k==='haste'||k==='mitigation'?Number((v*100).toFixed(1))+(k==='mitigation'?'%p':'%'):v)).join(' · ');
}
export const ARMOR_SETS=designs.map(([name,role,level,source,code],row)=>{
  const rarity=row<20?'rare':row<32?'legacy':row<37?'unique':'legendary';
  const active=[0,1,30].includes(row);
  const id='weave-'+String(row+1).padStart(2,'0');
  const bonuses=(thresholds[code]??[]).map((stats,i)=>({required:(i+1)*2,stats}));
  const chance=row===30?.14:row<2?.12:0;
  const method=row===4||row===6||row===22?'의뢰':row===8?'필드':active?'필드':row===37?'연계 제작':row>=32?'우두머리':row%3===1?'의뢰':row%3===2?'우두머리':'필드';
  const pieces=SET_SLOTS.map((slot,c)=>id+'-'+slot);
  return {id,row,name,role,level,rarity,active,method,source,bonuses,chance,pieces};
});
function pieceStats(set,c){
  const {row,role,level}=set;
  const tier=row<20?1:row<32?2:row<37?3:4;
  const points=tier+Math.floor(level/6);
  const stats=[{haste:.02*points},{health:4*points},{health:3*points},{mana:5*points},
    {mitigation:.008*points},{power:points},{health:4*points},{health:6*points,mitigation:.006*points}][c];
  const focus={탱커:['health','mitigation','power'],딜러:['power','haste','skill'],힐러:['skill','mana','health'],공용:['power','skill','health','mana']}[role];
  const scale={health:3,mana:3,mitigation:.005,haste:.009,skill:1,power:1};
  for(let i=0;i<(tier>=3?3:2);i++){
    const k=focus[(row+c+i)%focus.length];
    stats[k]=Number(((stats[k]??0)+scale[k]*(i?Math.max(1,points-2):points)).toFixed(3));
  }
  return stats;
}
export const SET_ITEMS=Object.fromEntries(ARMOR_SETS.flatMap(set=>set.pieces.map((key,c)=>[key,{
  name:set.name+' '+suffix[c],text:set.role+' 추천 · '+set.name+' 계열',icon:key,gearSlot:SET_SLOTS[c],
  level:set.level,rarity:set.rarity,source:set.source+(set.active?' · 계열 '+Math.round(set.chance*100)+'%':' · 후속 설계'),
  stats:pieceStats(set,c),sell:8+set.level*2,setRow:set.row,setColumn:c,
}])));
export function rollSetDrop(monster,random=Math.random,roll=random()){
  const set=monster.seal!==undefined||monster.kind==='forestboss'?ARMOR_SETS[30]:monster.pack?.startsWith('north-')?
    ARMOR_SETS[monster.kind==='moss'?0:1]:null;
  if(!set||roll>=set.chance)return;
  return set.pieces[Math.floor(random()*8)];
}
