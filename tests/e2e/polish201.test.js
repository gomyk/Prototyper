import {readArrival} from './read-arrival.js';
import {test, expect} from '@playwright/test';

async function field(page) {
  await page.goto('/src/guide.html');
}
async function settings(page) {
  await page.goto('/');
  await page.locator('.class-choice').first().click();
  await readArrival(page);
  await page.locator('#sound-button').click();
}

test('182 일반 공격 바닥 표시 제거', async ({page}) => {
  await field(page);
  const hp=await page.evaluate(async()=>{
    const {createGame}=await import('/src/state.js');
    const {updateCombat}=await import('/src/combat.js');
    const game=createGame('knight'),m=game.monsters.find(m=>m.kind==='wolf');
    game.monsters=[m];
    Object.assign(game.player,{x:m.x,y:m.y+12});
    m.threat.player=10;
    const start=game.player.health;
    updateCombat(game,.02);
    if(!m.windup)return 0;
    updateCombat(game,.5);
    return start-game.player.health;
  });
  expect(hp).toBeGreaterThan(0);
});

test('183 주문 범위와 거리 판정 표시 정리', async ({page}) => {
  await field(page);
  const hints=await page.evaluate(async()=>{
    const spells=await import('/src/enemy-spells.js');
    return [typeof spells.drawWarning, spells.INCANTATIONS.frost.hint, spells.INCANTATIONS.crack.hint];
  });
  expect(hints[0]).toBe('undefined');
  expect(hints.join('')).not.toMatch(/고리|푸른 원/);
});

test('184 도감과 실제 회피 안내 일치', async ({page}) => {
  await field(page);
  await page.locator('#field').click();
  await expect(page.locator('#pack')).toContainText('처음 서 있던 자리');
  await expect(page.locator('#spell-diagram')).toHaveCount(0);
});

test('185 모바일 시전명과 남은 시간', async ({page}) => {
  await field(page);
  const text=await page.evaluate(async()=>{
    const {drawIncantation,INCANTATIONS}=await import('/src/enemy-spells.js');
    const ctx=document.createElement('canvas').getContext('2d');
    let result;
    ctx.fillText=t=>result=[t,ctx.font,ctx.getTransform().a];
    drawIncantation(ctx,{...INCANTATIONS.frost,remaining:.01},30,30,.6);
    return result;
  });
  expect(text[0]).toContain('0.1초');
  expect(text[1]).toContain('13px');
  expect(text[2]).toBeGreaterThan(1.6);
});

async function verifyClip(page, kind) {
  await field(page);
  const result=await page.evaluate(async kind=>{
    const {enemySound}=await import('/src/enemy-audio.js');
    const id=enemySound(kind);
    const res=await fetch('/src/audio/'+id+'.wav');
    const ctx=new OfflineAudioContext(1,48000,48000);
    const wav=await ctx.decodeAudioData(await res.arrayBuffer());
    return [id,wav.duration,wav.getChannelData(0).slice(0,2400).some(x=>Math.abs(x)>.01)];
  },kind);
  expect(result[0]).toBe('enemy-'+kind);
  expect(result[1]).toBeLessThan(1.2);
  expect(result[2]).toBe(true);
}

test('186 잿빛 들짐승 공격음', async ({page}) => {
  await verifyClip(page,'wolf');
});

test('187 검은 멧돼지 공격음', async ({page}) => {
  await verifyClip(page,'boar');
});

test('188 회색뿔 정예 공격음', async ({page}) => {
  await verifyClip(page,'elite');
});

test('189 빛실 담비 잔상 공격음', async ({page}) => {
  await verifyClip(page,'echo');
});

test('190 이끼뿔 토끼 공격음', async ({page}) => {
  await verifyClip(page,'moss');
});

test('191 가시등 공격음', async ({page}) => {
  await verifyClip(page,'briar');
});

test('192 그늘뿔 수호수 공격음', async ({page}) => {
  await verifyClip(page,'forestboss');
});

test('193 시전과 발동의 소리 구분', async ({page}) => {
  for(const k of ['frost','crack','bloom'])await verifyClip(page,k);
});

test('194 직업별 레벨 자동 성장', async ({page}) => {
  await field(page);
  const points=await page.evaluate(async()=>{
    const {attributes}=await import('/src/stats.js');
    return ['knight','beast','priest','herbalist','rogue','hunter'].map(classId=>attributes({classId,level:10}));
  });
  expect(points[0].stamina).toBeGreaterThan(points[4].stamina);
  expect(points[2].intellect).toBeGreaterThan(points[0].intellect);
  expect(points[4].agility).toBeGreaterThan(points[5].agility);
});

test('195 방어력과 저항을 분리한 전투 계산', async ({page}) => {
  await field(page);
  const values=await page.evaluate(async()=>{
    const {createGame,damageTakenScale}=await import('/src/state.js');
    const {combatStats}=await import('/src/stats.js');
    const p=createGame('knight').player;
    return [combatStats(p).reduction,damageTakenScale(p)];
  });
  expect(values[0]+values[1]).toBeCloseTo(1);
});

test('196 캐릭터 정보에서 성장 폭과 전투 확률 확인', async ({page}) => {
  await page.goto('/');
  await page.locator('.class-choice').first().click();
  await readArrival(page);
  await page.locator('#character-info-toggle').click();
  await expect(page.locator('#attributes div')).toHaveCount(5);
  await expect(page.locator('#combat-ratings')).toContainText('저항 확률');
  await page.locator('#stat-help summary').click();
  await expect(page.locator('#primary-effect')).toContainText('힘');
});

test('197 일반 몬스터에게 치명타와 강타 적용', async ({page}) => {
  await field(page);
  expect(await page.evaluate(async()=>{
    const {createGame}=await import('/src/state.js'), {basicAttack}=await import('/src/combat.js');
    return [0,.07,.99].map(r=>{
      const g=createGame('knight'),m=g.monsters.find(m=>m.kind==='wolf');
      g.combatRandom=()=>r;
      Object.assign(g.player,{x:m.x+12,y:m.y});
      basicAttack(g,m);
      return m.hp-m.health;
    });
  })).toEqual([24,18,12]);
});

test('198 일반 몬스터의 치명타와 강타', async ({page}) => {
  await field(page);
  const result=await page.evaluate(async spell=>{
    const {createGame}=await import('/src/state.js'),{updateCombat}=await import('/src/combat.js'),{INCANTATIONS}=await import('/src/enemy-spells.js');
    return [0,.05,.99].map(r=>{
      const g=createGame('knight'),m=g.monsters.find(m=>m.kind==='wolf');
      g.monsters=[m];g.combatRandom=()=>r;
      Object.assign(g.player,{x:m.x+15,y:m.y});
      Object.assign(m,{threat:{player:2},target:'player',spell:null,facing:{x:1,y:0},windup:.01});
      if(spell)m.casting={...INCANTATIONS.frost,key:'frost',remaining:.01,x:m.x,y:m.y};
      updateCombat(g,.02);
      return [g.effects.find(e=>e.type==='damage')?.outcome,120-g.player.health,!!g.hitShake];
    });
  },false);
  expect(result.map(r=>r[0])).toEqual(['crit','crush',null]);
  expect(result[0][1]).toBeGreaterThan(result[1][1]);
  expect(result[1][1]).toBeGreaterThan(result[2][1]);
});

test('199 적대 주문 저항 판정', async ({page}) => {
  await field(page);
  const result=await page.evaluate(async spell=>{
    const {createGame}=await import('/src/state.js'),{updateCombat}=await import('/src/combat.js'),{INCANTATIONS}=await import('/src/enemy-spells.js');
    return [0,.05,.99].map(r=>{
      const g=createGame('knight'),m=g.monsters.find(m=>m.kind==='wolf');
      g.monsters=[m];g.combatRandom=()=>r;
      Object.assign(g.player,{x:m.x+15,y:m.y});
      Object.assign(m,{threat:{player:2},target:'player',spell:null,facing:{x:1,y:0},windup:.01});
      if(spell)m.casting={...INCANTATIONS.frost,key:'frost',remaining:.01,x:m.x,y:m.y};
      updateCombat(g,.02);
      return [g.effects.find(e=>e.type==='damage')?.outcome,120-g.player.health,!!g.hitShake];
    });
  },true);
  expect(result[0]).toEqual(['resist',0,false]);
  expect(result[2][1]).toBe(10);
});

test('200 전투 결과를 글자와 색으로 구분', async ({page}) => {
  await field(page);
  expect(await page.evaluate(async()=>{
    const {showCombatText,createCombatTextLayer}=await import('/src/combat-text.js');
    const el=document.createElement('div'),g={effects:[],effectSerial:0};
    el.style='position:fixed;inset:0';document.body.append(el);
    showCombatText(g,{x:0,y:100},24,'hit','crit');
    createCombatTextLayer(el)(g.effects,{x:0,y:0,zoom:1});
    return el.firstChild.textContent;
  })).toBe('치명타 24');
});

test('201 강한 피격에만 짧은 화면 흔들림', async ({page}) => {
  await field(page);
  const result=await page.evaluate(async spell=>{
    const {createGame}=await import('/src/state.js'),{updateCombat}=await import('/src/combat.js'),{INCANTATIONS}=await import('/src/enemy-spells.js');
    return [0,.05,.99].map(r=>{
      const g=createGame('knight'),m=g.monsters.find(m=>m.kind==='wolf');
      g.monsters=[m];g.combatRandom=()=>r;
      Object.assign(g.player,{x:m.x+15,y:m.y});
      Object.assign(m,{threat:{player:2},target:'player',spell:null,facing:{x:1,y:0},windup:.01});
      if(spell)m.casting={...INCANTATIONS.frost,key:'frost',remaining:.01,x:m.x,y:m.y};
      updateCombat(g,.02);
      return [g.effects.find(e=>e.type==='damage')?.outcome,120-g.player.health,!!g.hitShake];
    });
  },false);
  expect(result.map(r=>r[2])).toEqual([true,true,false]);
});
