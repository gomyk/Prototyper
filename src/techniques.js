import {CLASSES} from './world.js';
import {FIELD_SKILLS} from './field-skills.js';

export const SLOT_COUNT = 10;
export const PAGE_SIZE = 5;
const openings = {
  knight:'방패 밀치기', beast:'앞발 후려치기', priest:'여명 섬광',
  herbalist:'쐐기풀 가루', rogue:'교차 베기', hunter:'매의 일격',
};

// A lesson always has an attainable goal in the existing world. The campaign
// skills remain owned by their original story flags.
const exchanges = {
  opener: ['제가 먼저 달려 나갈까요?', '그러다 뒤가 비어요. 바퀴 옆에서 기다렸다가 확 밀어내세요.', '바퀴 옆에 서니까 등 뒤로 돌아오는 놈이 잘 보이던데요.', '맞아요. 거기서 바로 받아치는 법도 한번 해 봅시다.'],
  breath: ['제가 숨을 참았어요?', '네. 얼굴이 새빨개지던데요. 발을 디딜 때 후 하고 뱉어 봐요.', '이번엔 뛰고 나서도 말이 나오네요.', '아까는 대답 대신 손만 흔들었잖아요. 다음에도 그렇게 숨을 고르세요.'],
  sweep: ['팔을 휘두르고 나면 이쪽이 비어요.', '허리도 같이 돌려 봐요. 팔을 억지로 끌어올리지 않아도 돼요.', '몸을 돌렸더니 옆에 있던 놈까지 보이더라고요.', '그렇죠. 여기서 조금 더 크게 돌면 물결 베기가 돼요.'],
  snare: ['이걸로요? 끈이 금방 끊어질 텐데요.', '잠깐이면 돼요. 물통부터 치우게요.', '두 통은 건졌어요. 나머지 하나는 밑이 깨졌고요.', '그건 원래 새던 거예요. 끈 이리 줘 봐요. 다음엔 안 풀리게 묶어 드릴게요.'],
  ward: ['등을 보였다가 맞으면요?', '먼저 어깨를 돌려요. 급하면 팔로 얼굴부터 가리고요.', '두 팔을 포개니까 덜 밀리던데요.', '그대로 손을 조금만 더 올려요. 이제 턱도 가려지죠?'],
  cut: ['수레가 덜컹대서 아무것도 안 들리는데요.', '수레가 지나가고 나서요. 저 녀석이 입을 벌릴 때 잘 들어 봐요.', '공격하기 전에 숨을 크게 들이켜요.', '그때 막으면 돼요. 주문을 외울 때도 똑같아요.'],
  drain: ['손이 왜요?', '아까부터 꽉 쥐고 있잖아요. 한 번 치고 나면 좀 풀어 줘요.', '손을 폈더니 손끝까지 따뜻해졌어요.', '이제 그 기운을 도로 끌어와 봐요. 제가 옆에서 잡아 드릴게요.'],
  step: ['그다음엔 무릎이 말을 안 들어요.', '뒤꿈치에 힘이 너무 들어가서 그래요. 앞발부터 디뎌 봐요.', '발이 닿자마자 다시 뛸 수 있던데요.', '그 감각 기억해 둬요. 연달아 피할 때 써먹을 수 있어요.'],
  sting: ['저렇게 털이 뻣뻣한데 이 가시가 들어가요?', '숨을 들이쉴 때 옆구리 털이 벌어져요. 거길 보세요.', '옆구리에 찔린 가시를 빼려고 계속 빙빙 돌던데요.', '가시 끝이 구부러져 있거든요. 우리도 만질 때 조심해야 돼요.'],
  spring: ['이 작은 물통 하나로요?', '한 번에 다 마시면 배만 아파요. 조금씩 자주요.', '아직 반이나 남았어요. 한 모금 드릴까요?', '전 방금 마셨어요. 숨찰 때 한 모금씩 마셔 두면 금방 기운이 돌아올 거예요.'],
  finish: ['놓치면 또 돌아오잖아요.', '뒷다리에 힘이 풀릴 때가 있어요. 그때 한 번 더 치는 거예요.', '마지막 한 번 칠 힘을 남겨 두니까 쫓아갈 일이 없었어요.', '그게 쐐기 일격이에요. 자, 물 좀 마시고 쉬어요.'],
  ripple: ['뭘요?', '한 놈만 쳤는데 옆에 있던 놈까지 움찔하는 거요.', '정말이네요. 옆에 있던 놈이 먼저 달아났어요.', '소리가 울려서 그래요. 다리 밑에서 소리쳐 본 적 있죠?'],
  sanctuary: ['다들 돌아가면 단 씨는요?', '전 맨 뒤에서 와요. 혹시 누가 뒤처졌나 보고요.', '오늘은 제가 맨 뒤에서 왔어요. 이제 들어가세요.', '덕분에 모처럼 저녁을 집에서 먹겠네요. 들어가기 전에 하나만 더 가르쳐 드릴게요.'],
};

function lesson(id, name, cost, cooldown, icon, description, task, goal, title, story, grows = true) {
  const [question,answer,reply,review]=exchanges[id];
  return {id,name,cost,cooldown,icon,description,task,goal,title,grows,reply,review,
    story:'단　'+story+'\n나　'+question+'\n단　'+answer};
}

export const LESSONS = [
  lesson('opener','첫 반격',10,7,'burst','직업 무기로 적 하나를 세게 공격합니다.',
    'kill',3,'첫 호위','짐승이 수레 뒤로 따라붙는대요. 세 마리만 쫓아 주세요. 전 여기서 짐을 다시 묶을게요.'),
  lesson('breath','고른 숨',12,22,'leaf','자신의 최대 생명력 일부를 즉시 회복합니다.',
    'dodge',2,'바퀴 사이로','아까 비탈에서 뛰어오는 거 봤어요. 두 번만 피해 보세요. 이번엔 숨을 참지 말고요.'),
  lesson('sweep','물결 베기',16,12,'wave','주변 적을 최대 셋까지 한 번씩 타격합니다.',
    'skill',3,'빈틈을 잇는 손','한 놈 막을 때 옆에서 또 오면 당황스럽죠? 밖에서 기술을 세 번 써 보고 오세요.'),
  lesson('snare','덩굴 매듭',12,13,'vine','적 하나를 공격하고 3초 동안 이동 속도를 낮춥니다.',
    'boar',3,'끊어진 고삐','검은 멧돼지가 물통을 세 개나 깨 놨어요. 길에 남은 세 마리 좀 맡아 줘요.'),
  lesson('ward','겹방벽',15,24,'ward','4초간 피해를 줄입니다. 더 강한 방어 효과는 덮어쓰지 않습니다.',
    'dodge',4,'한 발 뒤로','오늘은 좀 물러나 봐요. 싸우다가 네 번만 피해 보세요.'),
  lesson('cut','울림 끊기',9,16,'silence','시전 중인 적의 주문을 즉시 차단합니다.',
    'skill',5,'소리를 듣는 법','들판에선 발소리가 잘 안 들리죠. 기술을 다섯 번 써 보고 언제 소리가 나는지 들어 보세요.',false),
  lesson('drain','이슬 거두기',14,15,'drop','적을 공격하고 실제 입힌 피해의 30%를 회복합니다.',
    'wolf',6,'메마른 길목','잿빛 들짐승 여섯 마리가 길을 막았대요. 멀리 갈 거면 잠깐 손 좀 펴 보세요.'),
  lesson('step','가벼운 발',8,28,'wing','재사용 중인 회피를 즉시 준비합니다.',
    'dodge',5,'두 번째 발걸음','한 번 피하고 나서 그 자리에 서 있더라고요. 싸울 때 다섯 번만 더 해 봐요.',false),
  lesson('sting','갈대 가시',13,14,'thorn','적을 찌르고 1초마다 세 번 추가 피해를 줍니다.',
    'boar',5,'갈대 끝의 가시','갈대밭에 검은 멧돼지가 또 왔대요. 다섯 마리만 부탁해요.'),
  lesson('spring','샘물 호흡',0,36,'spring','4초간 자신의 전투 자원을 조금씩 되돌립니다.',
    'skill',7,'마지막 한 모금','샘터까지 가기도 전에 지쳤다면서요. 이번엔 일곱 번 기술을 쓰면서 틈틈이 물을 마셔 봐요.'),
  lesson('finish','쐐기 일격',16,15,'diamond','체력이 35% 이하인 적에게 더 큰 피해를 줍니다.',
    'kill',8,'마지막 쐐기','오늘은 여덟 마리만 잡고 돌아오세요. 다친 놈을 쫓다가 너무 멀리 가지 말고요.'),
  lesson('ripple','메아리',17,16,'echo','목표를 타격하고 근처의 다른 적 하나에 피해를 전달합니다.',
    'skill',8,'돌아오는 메아리','이번엔 둘이 붙어 있는 놈들을 잘 보세요. 기술을 여덟 번쯤 쓰면 한 번은 보일 거예요.'),
  lesson('sanctuary','단의 결의',22,38,'star','6초 동안 자신을 세 번 치유합니다.',
    'kill',10,'끝까지 함께','마지막 수레가 아직 안 돌아왔어요. 길에 있는 짐승 열 마리만 더 부탁해요.'),
].map((entry,index)=>({...entry,level:(index+1)*3}));

const lessonsById = new Map(LESSONS.map(entry=>[entry.id,entry]));
export const lessonById = id => lessonsById.get(id);
export const initialSlots = () => ['first','field',...Array(SLOT_COUNT-2).fill(null)];

export function catalogue(classId) {
  const kit = CLASSES[classId], field = FIELD_SKILLS[classId];
  return [
    {id:'first',name:kit.skill,description:kit.skillDescription,level:1,cost:kit.manaCost,cooldown:kit.cooldown,icon:classId,grows:true},
    {id:'field',name:field.name,description:field.description,level:5,cost:field.mana,cooldown:field.cooldown,icon:'field',grows:false},
    {...LESSONS[0],name:openings[classId]},...LESSONS.slice(1),
  ];
}

export function known(game,id) {
  if (id==='first') return game.quests.training==='learned';
  if (id==='field') return game.quests.secondSkill;
  return Boolean(lessonById(id) && game.player.learned.includes(id));
}

export function rankLevels(id) {
  if (id==='first') return [1,10,20,30,40];
  const entry=lessonById(id);
  if (!entry?.grows) return [entry?.level ?? 5];
  return [entry.level,...[7,17,27,37].map(step=>entry.level+step)];
}

export function skillRank(player,id) {
  return Math.max(1,rankLevels(id).filter(level=>player.level>=level).length);
}

export function rankProgress(player,id,xpToLevel) {
  const levels=rankLevels(id);
  const rank=skillRank(player,id);
  const next=levels[rank];
  if (!next) return {rank,next:null,earned:0,required:0};
  let earned=player.level>=levels[0] ? player.xp : 0, required=0;
  for (let i=levels[rank-1];i<next;i++) {
    required+=xpToLevel(i);
    if(i<player.level) earned+=xpToLevel(i);
  }
  return {rank,next,earned,required};
}

export function slotLearned(player,id) {
  let index=player.slots.indexOf(id);
  if(index<0)index=player.slots.indexOf(null);
  if(index>=0)player.slots[index]=id;
  return index;
}

export function assignSlot(game,id,index) {
  const slots=game.player.slots;
  if (!Number.isInteger(index) || index<0 || index>=SLOT_COUNT || (id!==null && !known(game,id))) return false;
  if (index===0 && !known(game,'first')) return false;
  const old=slots.indexOf(id);
  if (id && old>=0) slots[old]=slots[index];
  slots[index]=id;
  game.revision++;
  return true;
}

export function restoreTechniques(game, saved) {
  const p=game.player;
  p.learned=LESSONS.filter(e=>e.level<=p.level && Array.isArray(saved.learned) && saved.learned.includes(e.id)).map(e=>e.id);
  p.techCooldowns={};
  for (const id of p.learned) {
    const t=saved.techCooldowns?.[id];
    if(Number.isFinite(t) && t>0) p.techCooldowns[id]=Math.min(lessonById(id).cooldown,t);
  }
  p.techLock=Number.isFinite(saved.techLock)?Math.min(.8,Math.max(0,saved.techLock)):0;
  p.skillPage=saved.skillPage===1 ? 1 : 0;
  if (!Array.isArray(saved.slots) || saved.slots.length!==SLOT_COUNT) return;
  const used=new Set();
  p.slots=saved.slots.map((id,index)=>{
    if(index===0 && !known(game,'first')) id='first';
    if(used.has(id) || !(known(game,id) || id==='first' || id==='field'))return null;
    used.add(id);
    return id;
  });
}

export function remaining(player,id) {
  if(id==='first')return player.skillCooldown;
  if(id==='field')return player.secondCooldown;
  return Math.max(player.techLock,player.techCooldowns[id]??0);
}

// Only the skill contribution scales. Rank five adds at most 20% to it.
export function skillPower(player,id,amount) {
  return Math.round(amount*(1+(skillRank(player,id)-1)*.05));
}

export function firstValues(player) {
  const scale=n=>skillPower(player,'first',n);
  switch(player.classId) {
    case 'knight': return {seconds:(23+skillRank(player,'first'))/10};
    case 'beast': return {threat:scale(22)};
    case 'priest': return {heal:scale(29)};
    case 'herbalist': return {heal:scale(28)};
    case 'rogue': return {damage:scale(18),flank:scale(27)};
    case 'hunter': return {damage:scale(17),slow:skillRank(player,'first')===5?3.5:3.2};
  }
}

export function techniqueValues(player,id,power,maxHp,maxResource) {
  const rank=skillRank(player,id);
  const hit=ratio=>skillPower(player,id,power*ratio);
  switch(id) {
    case 'first': return firstValues(player);
    case 'opener': return {damage:hit(1.16)};
    case 'breath': return {heal:skillPower(player,id,maxHp*.14)};
    case 'sweep': return {damage:hit(.72),targets:3};
    case 'snare': return {damage:hit(.76)};
    case 'ward': return {percent:24+rank};
    case 'drain': return {damage:hit(.9)};
    case 'sting': return {damage:hit(.69),tick:hit(.18)};
    case 'spring': return {restore:skillPower(player,id,maxResource*.055)};
    case 'finish': return {damage:hit(.85),execute:hit(1.55)};
    case 'ripple': return {damage:hit(.88),bounce:hit(.55)};
    case 'sanctuary': return {tick:skillPower(player,id,maxHp*.07)};
    default: return {};
  }
}
