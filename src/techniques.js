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
  opener: ['먼저 달려들면 수레 뒤가 비지 않나요?', '그래서 바퀴 곁에 버티고 있다가 한 번에 밀어내는 겁니다.', '수레를 등지고도 발이 꼬이지 않아요.'],
  breath: ['피하고 나면 숨이 더 차던데요.', '발이 땅에 닿는 순간 숨을 내쉬세요. 그다음 한 모금만 들이쉬고요.', '뛰고 나서도 한 문장을 다 말할 수 있네요.'],
  sweep: ['두 번째 놈이 달려들 땐 이미 팔이 뒤에 있어요.', '그대로 크게 한 바퀴 돌아 보세요. 빈손이 돌아오는 길도 무기가 됩니다.', '팔보다 허리가 먼저 돌아가더군요.'],
  snare: ['그 큰 놈을 끈 하나로 잡아요?', '잡을 필요는 없어요. 한 걸음만 늦추면 물통부터 치울 수 있죠.', '발이 묶인 사이 물통을 두 개나 옮겼어요.'],
  ward: ['등을 보였다가 맞으면 어쩌죠?', '어깨부터 돌리세요. 가장 두꺼운 데로 충격을 받는 겁니다.', '두 팔을 포개니 덜 밀렸어요.'],
  cut: ['옆에서 수레가 덜컹거리는데 숨소리가 들릴까요?', '바퀴가 구르는 박자를 세 보세요. 그 사이에 끼어드는 소리가 납니다.', '숨을 들이켤 때 잠깐 턱이 올라갔어요.'],
  drain: ['돌아올 힘까지 남기려다 공격할 틈을 놓쳐요.', '힘을 쓴 뒤 거두는 동작에 집중해 보세요. 이슬을 손바닥에 모으듯이요.', '손을 거둘 때 가슴이 따뜻해졌어요.'],
  step: ['한 번 피하고 나면 무릎이 굳어요.', '뒷발 뒤꿈치가 땅에 닿기 전에 앞발로 중심을 옮겨 보세요.', '앞발이 닿자마자 다시 뛸 수 있겠던데요.'],
  sting: ['그렇게 가는 가시가 털을 뚫을까요?', '털이 갈라지는 자리가 있어요. 숨을 크게 쉴 때 옆구리를 보세요.', '힘을 빼야 정확히 찌를 수 있더군요.'],
  spring: ['왜 물통이 이렇게 작죠?', '물을 벌컥 마시면 다시 달릴 수 없어요. 조금씩 오래 나눠 마셔 보세요.', '한 모금을 네 번에 나눠 삼켰어요.'],
  finish: ['상대가 물러설 때도 따라가야 하나요?', '멀리 쫓아가지 말고 다리에 힘이 풀리는 그 순간을 노리세요.', '마지막 한 번을 위해 힘을 남겨 뒀어요.'],
  ripple: ['한 번 울린 소리가 옆으로도 가나요?', '물에 돌을 던져 보셨죠? 옆에 선 상대가 파문을 받게 하는 겁니다.', '첫 번째 놈이 물러날 때 옆에 있던 놈도 움찔했어요.'],
  sanctuary: ['다들 돌아가고 나면 훈련관님은 누가 지켜 줘요?', '그걸 묻는 사람이 생겼으니 저도 이젠 좀 쉬어도 되겠네요.', '오늘은 제가 맨 뒤에서 걸을게요.'],
};

function lesson(id, name, cost, cooldown, icon, description, task, goal, title, story, grows = true) {
  const [question,answer,reply]=exchanges[id];
  return {id,name,cost,cooldown,icon,description,task,goal,title,grows,reply,
    story:'단　'+story+'\n나　'+question+'\n단　'+answer};
}

export const LESSONS = [
  lesson('opener','첫 반격',10,7,'burst','직업 무기로 적 하나를 세게 공격합니다.',
    'kill',3,'첫 호위','수레를 미는 동안 뒤에서 짐승이 달려들어요. 세 번만 길을 터 주면, 한 호흡에 반격하는 법을 보여 줄게요.'),
  lesson('breath','고른 숨',12,22,'leaf','자신의 최대 생명력 일부를 즉시 회복합니다.',
    'dodge',2,'바퀴 사이로','수레 앞을 막아도 옆에서 밀려올 수 있어요. 싸우는 중에 두 번 몸을 피하고 숨을 골라 봐요.'),
  lesson('sweep','물결 베기',16,12,'wave','주변 적을 최대 셋까지 한 번씩 타격합니다.',
    'skill',3,'빈틈을 잇는 손','한 번 막고 나서 손을 놓으면 다음 수레가 막혀요. 실전에서 배운 기술을 세 번 성공시켜 봐요.'),
  lesson('snare','덩굴 매듭',12,13,'vine','적 하나를 공격하고 3초 동안 이동 속도를 낮춥니다.',
    'boar',3,'끊어진 고삐','멧돼지가 고삐를 끊고 달아나는 바람에 물통이 깨졌어요. 검은 멧돼지 세 마리를 막아 주세요.'),
  lesson('ward','겹방벽',15,24,'ward','4초간 피해를 줄입니다. 더 강한 방어 효과는 덮어쓰지 않습니다.',
    'dodge',4,'한 발 뒤로','골렘이 한 발 뒤로 빠져야 내 손목도 버틸 수 있더군요. 전투 중 네 번 물러나는 연습을 해 봐요.'),
  lesson('cut','울림 끊기',9,16,'silence','시전 중인 적의 주문을 즉시 차단합니다.',
    'skill',5,'소리를 듣는 법','시끄러운 들판에서도 적이 숨을 들이킬 때를 골라야 해요. 전투 기술 다섯 번으로 박자를 익혀 봐요.',false),
  lesson('drain','이슬 거두기',14,15,'drop','적을 공격하고 실제 입힌 피해의 30%를 회복합니다.',
    'wolf',6,'메마른 길목','잿빛 들짐승 여섯 마리를 막아 주세요. 긴 싸움에도 기운을 아껴 두는 법을 알려 줄게요.'),
  lesson('step','가벼운 발',8,28,'wing','재사용 중인 회피를 즉시 준비합니다.',
    'dodge',5,'두 번째 발걸음','한 번 피한 뒤에도 발을 멈추지 마세요. 전투 중 회피 다섯 번이면 다음 발걸음이 가벼워질 거예요.',false),
  lesson('sting','갈대 가시',13,14,'thorn','적을 찌르고 1초마다 세 번 추가 피해를 줍니다.',
    'boar',5,'갈대 끝의 가시','멧돼지 다섯 마리를 상대하며 긴 털 사이의 빈틈을 찾아보세요. 가는 갈대도 때로는 창이 됩니다.'),
  lesson('spring','샘물 호흡',0,36,'spring','4초간 자신의 전투 자원을 조금씩 되돌립니다.',
    'skill',7,'마지막 한 모금','샘터까지 자원을 아껴야 해요. 실전에서 기술을 일곱 번 쓰고 돌아오면 물 한 모금의 비결을 나눌게요.'),
  lesson('finish','쐐기 일격',16,15,'diamond','체력이 35% 이하인 적에게 더 큰 피해를 줍니다.',
    'kill',8,'마지막 쐐기','수레가 멎어도 바퀴에 쐐기를 박을 때까지는 끝난 게 아니에요. 여덟 번 길을 지켜 주세요.'),
  lesson('ripple','메아리',17,16,'echo','목표를 타격하고 근처의 다른 적 하나에 피해를 전달합니다.',
    'skill',8,'돌아오는 메아리','방울이 한 번 울려도 메아리는 둘이에요. 전투 중 기술을 여덟 번 성공시키면 그 이치를 알게 될 거예요.'),
  lesson('sanctuary','단의 결의',22,38,'star','6초 동안 자신을 세 번 치유합니다.',
    'kill',10,'끝까지 함께','마지막 수레가 마을에 닿을 때까지 버티는 게 호위의 몫이죠. 열 번 길을 지키고 내 마지막 수업을 받으러 오세요.'),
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
