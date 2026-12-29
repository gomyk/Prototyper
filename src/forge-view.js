import {createReader} from './dialogue-reader.js';
import { MAX_DURABILITY, equipmentLabel } from './items.js';
import { createQuestInput } from './quest-input.js';
import { enhanceGear, forgeLesson, forgeRows, practiceForge, repairAll, repairQuote } from './forge.js';

export function createForgeView(ui, renderer, applyAction) {
  let game;
  let selected = 'weapon';
  let signature = '';
  let confirmation = null;
  let feedback = '';
  let lessonStage;
  let services=false;
  ui['forge-jump'].addEventListener('click',()=>{
    services=!services;
    feedback='';
    paint(game);
    ui['forge-body'].scrollTop=0;
  });
  const reader=createReader(ui['forge-lesson-text'],'forge-talk',null,()=>game?.heroName);
  ui['forge-dialog'].addEventListener('keydown',event=>{
    if(ui['forge-lesson'].hidden || !['ArrowLeft','ArrowRight'].includes(event.code))return;
    event.preventDefault();
    if(!event.repeat)reader.move(event.code==='ArrowLeft'?-1:1);
  });
  const lessonInput = createQuestInput(locked => {
    ui['forge-lesson-action'].setAttribute('aria-disabled', String(locked));
    ui['forge-reading'].hidden = !locked;
  });

  function paint(current) {
    game = current;
    const player = game.player;
    const rows = forgeRows(player);
    if (!rows.some(row => row.slot === selected)) selected = 'weapon';
    const row = rows.find(item => item.slot === selected);
    const key = JSON.stringify([player.coins, player.durability, player.upgrades, player.gear, player.gearItems, renderer.itemColors(), player.weaponEquipped, player.repairVoucher, game.quests.forge, selected, confirmation, feedback, services]);
    if (key === signature) return;
    signature = key;

    ui['forge-coins'].textContent = '동전 ' + player.coins + (player.repairVoucher ? ' · 수리권 1장' : '');
    const lesson = forgeLesson(game);
    ui['forge-lesson'].hidden = !lesson || services;
    ui['forge-jump'].hidden = !lesson;
    ui['forge-jump'].textContent = services?'실습 보기':'내 장비 보기';
    ui['forge-jump'].setAttribute('aria-controls',services?'forge-lesson':'forge-services');
    if (game.quests.forge !== lessonStage) {
      lessonStage = game.quests.forge;
      ui['forge-body'].scrollTop=0;
      if (lesson) lessonInput.lock();
      else lessonInput.clear();
    }
    if (lesson) {
      reader.show(lesson.text);
      ui['forge-lesson-result'].hidden = !lesson.result;
      ui['forge-lesson-result'].textContent = lesson.result ?? '';
      ui['forge-lesson-action'].textContent = lesson.title;
    }
    ui['forge-slots'].replaceChildren(...rows.map(({ slot, item, key, level, condition, worn }) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'equipment-slot';
      button.dataset.forgeSlot = slot;
      button.setAttribute('aria-pressed', String(selected === slot));
      const icon = document.createElement('canvas');
      icon.setAttribute('aria-hidden', 'true');
      renderer.paintIcon(icon, item.icon, key);
      const detail = document.createElement('span');
      const title = document.createElement('strong');
      const conditionLabel = document.createElement('small');
      title.textContent = item.name + (level ? ' +' + level : '');
      conditionLabel.textContent = equipmentLabel(slot) + ' · ' + (worn ? '착용 중' : '보관 중') + ' · 내구도 ' + condition + '/' + MAX_DURABILITY;
      conditionLabel.classList.toggle('worn', condition <= 25);
      detail.append(title, conditionLabel);
      button.append(icon, detail);
      button.addEventListener('click', () => {
        selected = slot;
        confirmation = null;
        paint(game);
        ui['forge-slots'].querySelector('[aria-pressed="true"]').focus();
      });
      return button;
    }));

    const quote = repairQuote(player);
    const single = repairQuote(player, selected);
    ui['forge-repair-selected'].hidden = quote.damaged.length < 2 || !single.damaged.length || quote.voucher;
    ui['forge-repair-selected'].disabled = player.coins < single.price;
    ui['forge-repair-selected'].textContent = '선택 장비 수리 · 동전 ' + single.price + '개';
    ui['forge-repair'].disabled = !quote.damaged.length || player.coins < quote.price;
    ui['forge-repair'].textContent = quote.damaged.length ? '모두 수리 · ' + (quote.voucher ? '수리권 1장' : '동전 ' + quote.price + '개') : '수리할 장비 없음';
    const repairItems = quote.damaged.length ? '손상 장비 ' + quote.damaged.length + '개' : '';
    ui['forge-repair-note'].textContent = repairItems + (quote.price > player.coins ? ' · 수리비 ' + (quote.price - player.coins) + '개 부족' : '');
    const price = row.upgradePrice;
    ui['forge-item'].textContent = row.item.name;
    ui['forge-effect'].textContent = price === null ? '최대 강화 단계 +3' :
      '+' + row.level + ' → +' + (row.level + 1) + ' · ' + row.gain;
    ui['forge-upgrade'].textContent = price === null ? '최대 강화' : '강화 · 동전 ' + price + '개';
    const reason = row.condition === 0 ? '내구도가 0입니다. 먼저 수리하세요.' :
      price > player.coins ? '강화비가 ' + (price - player.coins) + '개 부족합니다.' : '';
    ui['forge-upgrade'].disabled = price === null || Boolean(reason);
    ui['forge-upgrade-note'].textContent = reason;
    ui['forge-upgrade'].hidden = Boolean(confirmation);
    ui['forge-confirm'].hidden = !confirmation;
    for(const id of ['forge-repair-selected','forge-repair','forge-slots','forge-lesson','forge-jump']){
      ui[id].inert=Boolean(confirmation);
    }
    if (confirmation) ui['forge-confirm-note'].textContent = row.item.name + ' · 동전 ' + price + '개를 사용합니다.';
    ui['forge-feedback'].textContent = feedback;
  }

  function reset() {
    confirmation = null;
    feedback = '';
    signature = '';
    lessonStage = undefined;
    services=false;
    reader.reset();
    lessonInput.clear();
  }

  ui['forge-lesson-action'].addEventListener('click', () => applyAction(() => {
    const before = game.quests.forge;
    if (!lessonInput.ready() || !ui['forge-dialog'].open || !practiceForge(game, before)) return;
    game.soundEvents.push(before === 'available' ? 'quest-accept' : game.quests.forge === 'done' ? 'quest-complete' : 'quest-next');
    if (game.quests.forge === 'done') {
      feedback = game.message.text;
      ui['close-forge'].focus();
    }
  }));
  ui['forge-repair'].addEventListener('click', () => applyAction(() => {
    feedback = repairAll(game) ? game.message.text : '수리할 장비와 잔고를 확인하세요.';
    confirmation = null;
  }));
  ui['forge-repair-selected'].addEventListener('click', () => applyAction(() => {
    feedback = repairAll(game, selected) ? game.message.text : '선택한 장비와 잔고를 확인하세요.';
    confirmation = null;
  }));
  ui['forge-upgrade'].addEventListener('click', () => {
    const row = forgeRows(game.player).find(item => item.slot === selected);
    confirmation = { slot: selected, rank: row.level };
    paint(game);
    ui['forge-cancel'].focus({preventScroll:true});
    ui['forge-confirm'].scrollIntoView({block:'center'});
  });
  ui['forge-cancel'].addEventListener('click', () => {
    confirmation = null;
    paint(game);
    ui['forge-upgrade'].focus();
  });
  ui['forge-confirm-action'].addEventListener('click', () => applyAction(() => {
    if (!confirmation) return;
    feedback = enhanceGear(game, confirmation.slot, confirmation.rank) ? game.message.text : '장비 상태와 동전을 확인하세요.';
    confirmation = null;
    ui['close-forge'].focus();
  }));

  return { paint, reset };
}
