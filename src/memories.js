import {NARU_REPLY} from './horns.js';
import {prologue} from './chronicle.js';
import { CLASSES } from './world.js';
import { currentProvision } from './provisions.js';
import { forestOpen } from './expansion.js';

// Memories are derived from quest progress and the questions the traveler asked.
export function villageMemories(game) {
  const q=game.quests;
  const list=[];
  const add=(id,title,text,extra)=>list.unshift({id,title,text,...extra});
  const hero=game.player.classId;
  add(hero,'우물가의 '+CLASSES[hero].name,
    q.hunt==='available' ? '동쪽 문을 지나 광장에 들어서자 우물가에서 누군가 나를 불렀다.' : prologue);
  if(q.hunt!=='available') add('caretaker','모아와 손자 나루',
    '장작 수레를 몰던 나루가 빈손으로 돌아왔다. 집이 있는 자리에는 실을 두 번 묶었단다. “아주 짧은 실이 나와도 버리지 마세요. 거기에도 누가 살아요.”');
  if(q.well!=='available' && q.well!=='restored') add('caretaker','큰물에도 버틴 우물',
    '열두 해 전 큰물에도 버티던 우물이 멎었다. 모아는 아침마다 물동이를 세어 오지 않은 집의 안부를 묻는다.');
  if(q.training!=='available') add('trainer','단의 감긴 손목',
    '큰물 때 혼자 수레를 막다 다친 손이다. 단은 교대할 사람이 있다는 걸 기억하라고 했다.');
  if(q.forge!=='available') add('smith','한이 남긴 흔적',
    '한은 그날 부러진 검을 녹여 훈련 골렘의 관절을 만들었다. 수리한 곳에 작은 흠을 남겨 다음에 어디를 살필지 알려 준다.');
  if(q.well==='restored') add('caretaker','여덟 집의 우물',
    '큰물이 나던 날 일곱 집만 광장에 왔다. 모아가 빈자리를 알아챈 덕에 마지막 집도 무사했다. 돌턱의 여덟 줄은 그들이 함께 고친 물길이다.');
  if(q.hunt==='done') add('child','한 뼘 더 긴 골목',
    (q.askedNaru?'한쪽 귀가 움직일까 봐 살금살금 걸었다. ':'')+'장갑 안에 챙겨 온 짧은 실은 빵집 개의 꼬리였다. “길은 옆으로 그리면 되잖아요.” 나루는 문턱에서 자는 개를 깨우지 않으려고 길을 고쳐 그렸다.',{cloth:true});
  if(q.hunt==='done') add('merchant','류의 돌아온 수레',
    '류는 장부의 빈 장을 나루에게 내주었다. 아이는 길을 잃지 않으려고 수레 덮개의 물길을 손톱으로 꾹꾹 눌러 그렸다.');
  if(q.provisionIndex>=1) add('caretaker','작은 발자국 두 개',
    '나루의 그림에서 발자국 여섯 개를 세었다. 빵집 개가 낳은 새끼는 장부 모퉁이에 앞발만 올려놓고 있었다.',{ledger:true});
  if(q.provisionIndex>=2) add('trainer','동쪽 문 밖의 돌길',
    '피난 수레가 지나던 자리에 놓은 포석이다. 바퀴가 한쪽으로 쏠려 수레 끈이 닳았다. 지금도 돌 틈에 천 조각이 끼어 있다.');
  if(q.provisionIndex>=4) add('merchant','사과즙 창고의 손도장',
    '여섯 집의 배달 칸에는 손도장이 둘씩 있다. 엄지 끝이 비어 있는 쪽이 모아다. 밧줄 때문에 살갗이 벗겨졌다고 했다.');
  if(q.horn==='done') add('child','나루의 구조 신호',
    '수레 옆판에서 꺼낸 답장이다. 종이를 접을 때 수레 밑에서 짧게 두 번만 울렸다. 나루가 적어 둔 마지막 한 번은 들리지 않았다.',{signal:true,letter:NARU_REPLY});
  if(q.towerRead) add('ranger','멈춘 해시계',
    '바늘 뒷면에 종이를 대고 한 번만 문질렀다. 탁본에는 같은 선이 세 번 나타났다.',{rubbing:true});
  if(q.provisionIndex>=5) add('caretaker','물동이에 묶은 매듭',
    '모아와 솔은 큰물 때 밧줄의 매듭을 더듬어 집을 찾았다. 그 매듭으로 묶은 어깨끈은 무거운 짐에도 풀리지 않는다.');
  if(q.provisionIndex>=8 && !currentProvision(game)) add('caretaker','여덟 폭의 순찰복',
    '문과 창을 닫아도 바늘귀에서 실 한 올이 빛났다. 새 소매엔 나루가 그린 빵집 개와 새끼가 나란히 앉았다.');
  if(q.traceStep>=2 || ['hunt','loot','seed','restored'].includes(q.restore)) add('merchant','물에 비친 뱃머리',
    '물레방아 아래에선 온전했던 뱃머리가 갈대밭에선 반쪽뿐이었다. 난파선의 마른 갑판에 꽃잎이 닿자 물결이 일었다.');
  if(['hunt','loot','seed','restored'].includes(q.restore)) add('echo','샘터의 외로운 빛',
    '우물가로 흐르는 물이 처음 갈라지는 동쪽 샘터. 담비가 풀숲을 지날 때마다 순찰복에 붙은 실이 반짝였다.');
  if(forestOpen(game)) add('caretaker','돌턱에서 온 답장',
    '빛실 씨앗을 심자 여덟 물길이 드러났다. 광장 우물에 매달린 방울에 북쪽 숲이 답했다.');
  if(q.secondSkill) add('ranger','솔의 반쪽 방울',
    '내가 다리에서 방울을 들은 날, 솔은 쇠구슬을 주머니에 넣어 두었다. 방울 안은 비어 있었다.');
  if(['report','boss','final','done'].includes(q.forest)) add('ranger','세 번 겹친 나이테',
    '여덟 번째 매듭 아래, 칼끝이 미끄러진 자국이 나이테 세 줄에 하나씩 있었다.'+
    (q.forest==='report'?' 솔에게 탁본을 보여 줘야겠다.':' 솔은 그날 칼을 딱 한 번 썼다고 했다.'),{tree:true});
  if(q.forest==='done') add('forestboss','그늘뿔이 놓아준 실',
    '첫 줄에 빵집과 작은 발자국 두 개를 그렸다. 솔은 어떻게 강아지가 태어난 걸 알았을까?'+(q.homecomingRead?'':' 우물가에서 나루에게 물어봐야겠다.'));
  if(q.forest==='done' && q.homecomingRead)add('child','여덟째 집 옆의 이름',
    '나루가 내 손을 잡아 명부 위에 놓았다. 여덟째 집 옆 빈칸을 손끝으로 더듬으니 나루의 이름이 읽혔다. 마지막 획이 한 번 더 꺾여 있었다.',{signature:true});
  if(game.player.learned?.length) add('trainer','다시 찾은 훈련장',
    '단은 수레바퀴에 검을 댔을 때 다친 손목을 보여 주었다. 그와 함께 익힌 호위 기술은 '+game.player.learned.length+'개다.');
  return list;
}
