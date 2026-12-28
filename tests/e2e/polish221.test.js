import {readArrival} from './read-arrival.js';
import {test,expect} from '@playwright/test';

async function numbers(page,count,x=150,reduce=false) {
  await page.goto('/src/guide.html');
  await page.addStyleTag({url:'/src/styles.css'});
  return page.evaluate(async ({count,x,reduce})=>{
    const {showCombatText,createCombatTextLayer}=await import('/src/combat-text.js');
    const el=document.createElement('div');
    el.style='position:fixed;left:0;top:0;width:320px;height:600px;font: bold 23px sans-serif';
    document.body.append(el);
    const g={effects:[],effectSerial:0};
    for(let i=0;i<count;i++)showCombatText(g,{x,y:360},12345,'hit',i===0?'crit':null);
    for(const e of g.effects)e.life=e.duration*.87;
    createCombatTextLayer(el)(g.effects,{x:0,y:0,zoom:1},reduce);
    return [...el.children].map(c=>({y:c.getBoundingClientRect().top,left:c.getBoundingClientRect().left,right:c.getBoundingClientRect().right,style:c.style.transform,text:c.textContent}));
  },{count,x,reduce});
}

async function openSettings(page){
  await page.goto('/');
  await page.locator('.class-choice').first().click();
  await readArrival(page);
  await page.locator('#sound-button').click();
}


test('202회 연타 피해 숫자 간격', async ({page}) => {
  const rows=await numbers(page,3);
  expect(rows[0].y-rows[1].y).toBeGreaterThan(30);
});

test('203회 가장자리 숫자 잘림 방지', async ({page}) => {
  expect((await numbers(page,1,0))[0].left).toBeGreaterThanOrEqual(0);
  expect((await numbers(page,1,319))[0].right).toBeLessThanOrEqual(320);
});

test('204회 동작 줄이기에서 고정 전투 문자', async ({page}) => {
  expect((await numbers(page,2,150,true))[0].style).toContain('scale(1)');
});

test('205회 난전에서 특수 판정 보존', async ({page}) => {
  const rows=await numbers(page,7);
  expect(rows).toHaveLength(4);
  expect(rows[0].text).toContain('치명타');
});

test('206회 연속 피격 흔들림 완화', async ({page}) => {
  await page.goto('/src/guide.html');
  expect(await page.evaluate(async()=>{
    const {registerImpact}=await import('/src/impact.js');
    const g={time:1};registerImpact(g,'crush');g.time+=.03;registerImpact(g,'crit');
    return g.hitShake.strength;
  })).toBe(3);
});

test('207회 피격 흔들림 강도 설정', async ({page}) => {
  await openSettings(page);
  await page.locator('#shake-strength').fill('40');
  await expect(page.locator('#shake-strength-value')).toHaveText('40%');
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(page.locator('#shake-strength')).toBeDisabled();
});

test('208회 몬스터 효과음 별도 음량', async ({page}) => {
  await openSettings(page);
  await page.locator('#enemy-volume').fill('30');
  await page.reload();
  await expect(page.locator('#enemy-volume')).toHaveValue('30');
  await expect(page.locator('#sound-volume')).toHaveValue('85');
});

test('209회 몬스터 음량 미리 듣기', async ({page}) => {
  await openSettings(page);
  await page.locator('#enemy-preview').click();
  await expect(page.locator('#world')).toHaveAttribute('data-last-sound','enemy-wolf');
  await page.locator('#sound-mute').check();
  await expect(page.locator('#enemy-preview')).toBeDisabled();
});

test('210회 공격음과 주문음 선택 청취', async ({page}) => {
  await openSettings(page);
  await page.locator('#enemy-choice').selectOption('enemy-crack');
  await page.locator('#enemy-preview').click();
  await expect(page.locator('#world')).toHaveAttribute('data-last-sound','enemy-crack');
});

test('211회 무리 전투에서 주문음 우선', async ({page}) => {
  await page.goto('/src/guide.html');
  expect(await page.evaluate(async()=>{
    const mix=(await import('/src/enemy-audio.js')).createEnemyMixer();
    return [0,89,90].map(t=>mix(['enemy-wolf'],t).length);
  })).toEqual([1,0,1]);
});

test('212회 재사용 대기 종료 시점 정정', async ({page}) => {
  await page.goto('/src/guide.html');
  expect(await page.evaluate(async()=>{
    const f=await import('/src/feedback.js');
    return [0,.049,2.31].map(f.cooldownText);
  })).toEqual(["","0.1","2.4"]);
});

test('213회 기술 슬롯 마나 부족 안내', async ({page}) => {
  await page.goto('/src/guide.html');
  expect(await page.evaluate(async()=>{
    const f=await import('/src/feedback.js');
    return [4,5,6].map(m=>f.skillHint(0,m,5));
  })).toEqual(["마나 부족","",""]);
});

test('214회 방어 기술 지속시간', async ({page}) => {
  await page.goto('/src/guide.html');
  expect(await page.evaluate(async()=>{
    const f=await import('/src/feedback.js');
    return f.guardText({time:1.5,guarding:{until:5,reduction:.22}});
  })).toEqual("방어 22% · 3.5초");
});

test('215회 지속 회복 횟수 안내', async ({page}) => {
  await page.goto('/src/guide.html');
  expect(await page.evaluate(async()=>{
    const f=await import('/src/feedback.js');
    return f.healingText({healing:[{target:'player',ticks:3},{target:'player',ticks:1}]});
  })).toEqual("회복 4회");
});

test('216회 대상의 둔화와 출혈 상태', async ({page}) => {
  await page.goto('/src/guide.html');
  expect(await page.evaluate(async()=>{
    const f=await import('/src/feedback.js');
    return f.ailments({bleeding:[]},{slow:.05});
  })).toEqual("둔화 0.1초");
});

test('217회 레벨업 순간 실제 성장량 표시', async ({page}) => {
  await page.goto('/src/guide.html');
  expect(await page.evaluate(async()=>{
    const {createGame,gainXp,xpToLevel}=await import('/src/state.js');
    const g=createGame('priest');gainXp(g,xpToLevel(1));
    return g.levelUp.gains;
  })).toEqual({health:6,mana:9,power:2});
});

test('218회 다음 레벨까지 남은 경험치', async ({page}) => {
  await page.goto('/');
  await page.locator('.class-choice').first().click();
  await readArrival(page);
  await page.locator('#character-info-toggle').click();
  await expect(page.locator('#sheet-xp')).toContainText('58 남음');
  await expect(page.locator('#sheet-progress')).toHaveJSProperty('max',58);
});

test('219회 다음 레벨 전투 수치 비교', async ({page}) => {
  await page.goto('/');
  await page.locator('.class-choice').first().click();
  await readArrival(page);
  await page.locator('#character-info-toggle').click();
  await expect(page.locator('#combat-ratings small')).toHaveCount(6);
  await expect(page.locator('#combat-ratings small').first()).toHaveText('+17');
});

test('220회 직업별 성장 산식 설명', async ({page}) => {
  await page.goto('/');
  await page.locator('.class-choice').first().click();
  await readArrival(page);
  await page.locator('#character-info-toggle').click();
  await page.locator('#stat-help summary').click();
  await expect(page.locator('#growth-detail')).toContainText('힘 +3 · 공격력 +2');
});

test('221회 체력 위기 표시', async ({page}) => {
  await page.goto('/src/guide.html');
  const save=await page.evaluate(async()=>{
    const {createGame,snapshot,SAVE_KEY}=await import('/src/state.js');
    const g=createGame('knight');g.player.health=8;
    return [SAVE_KEY,JSON.stringify(snapshot(g))];
  });
  await page.evaluate(([key,data])=>localStorage.setItem(key,data),save);
  await page.goto('/');
  await expect(page.locator('#health-warning')).toBeVisible();
  await expect(page.locator('#combat-status')).toBeHidden();
});
