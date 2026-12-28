import test from 'node:test';
import assert from 'node:assert/strict';
import {ARMOR_SETS,SET_ITEMS,SET_SLOTS} from '../../src/sets.js';
import {ITEMS,grantGear,bagCapacity,gearBonus,setDescription,ownedEquipmentSlots,itemAt} from '../../src/items.js';
import {toggleEquipment} from '../../src/inventory.js';
import {createGame,snapshot,fromSnapshot} from '../../src/state.js';
import {rollGearDrop} from '../../src/combat.js';
import {PLACES,distance,blocks} from '../../src/world.js';
import {performInteraction,questNavigation,huntReady,objectives} from '../../src/quests.js';
import {valleyRoute} from '../../src/valley-route.js';

test('38벌 304개는 부위·이름·아이콘이 각각 다르고 도감만으로 소지하지 않는다',()=>{
  assert.deepEqual(['rare','legacy','unique','legendary'].map(r=>ARMOR_SETS.filter(s=>s.rarity===r).length),[20,12,5,1]);
  const rows=Object.values(SET_ITEMS);
  for(const key of ['icon','name'])assert.equal(new Set(rows.map(item=>item[key])).size,304);
  assert.equal(new Set(rows.map(item=>item.setColumn+':'+item.setRow)).size,304);
  assert.equal(ARMOR_SETS.filter(s=>s.active).length,3);
  assert.ok(ARMOR_SETS.some(s=>!s.bonuses.length));
  for(const s of ARMOR_SETS){
    assert.deepEqual(s.pieces.map(key=>ITEMS[key].gearSlot),SET_SLOTS);
    if(s.rarity==='unique')assert.deepEqual(s.bonuses.map(b=>b.required),[2,4,6]);
    if(s.rarity==='legendary')assert.deepEqual(s.bonuses.map(b=>b.required),[2,4,6,8]);
    for(const key of s.pieces)assert.ok(Object.values(ITEMS[key].stats).every(n=>Number.isFinite(n)&&n>0));
  }
  assert.deepEqual(ownedEquipmentSlots(createGame('knight').player),['weapon']);
});
test('38벌 각각 1~8부위, 내구도 0과 장착 해제, 장착 상태 복원이 같은 수치를 낸다',()=>{
  for(const s of ARMOR_SETS){
    const game=createGame('hunter'),p=game.player;
    p.level=16;
    const expected={};
    for(const [i,key] of s.pieces.entries()){
      const slot=SET_SLOTS[i];
      assert.ok(grantGear(p,key));assert.ok(toggleEquipment(game,slot,key));
      assert.equal(itemAt(p,slot),key);
      for(const [k,v] of Object.entries(ITEMS[key].stats))expected[k]=(expected[k]??0)+v;
      for(const b of s.bonuses.filter(b=>b.required===i+1)){
        for(const [k,v] of Object.entries(b.stats))expected[k]=(expected[k]??0)+v;
      }
      for(const k of ['health','mana','skill','power','haste','mitigation'])
        assert.ok(Math.abs(gearBonus(p,k)-(expected[k]??0))<.00001,s.name+' '+k+' '+i);
    }
    const loaded=fromSnapshot(snapshot(game));
    assert.equal(gearBonus(loaded.player,'skill'),gearBonus(p,'skill'));
    p.durability.hands=0;
    assert.match(setDescription(p,ITEMS[s.pieces[0]]),/7\/8/);
    assert.ok(toggleEquipment(game,'feet',s.pieces[1]));
    assert.match(setDescription(p,ITEMS[s.pieces[0]]),/6\/8/);
  }
});
test('회랑 드랍 경계와 부위 추첨, 저장한 시체, 재사냥 가능 전승 보상',()=>{
  const g=createGame('knight');
  for(const [mob,row,base] of [[{kind:'moss',pack:'north-1'},0,.18],[{kind:'briar',pack:'north-2'},1,.18],[{kind:'briar',seal:0},30,.18],[{kind:'forestboss'},30,.50]]){
    for(let i=0;i<8;i++){
      const rng=[base+.001,(i+.5)/8];
      const key=rollGearDrop(mob,()=>rng.shift());
      assert.equal(key,ARMOR_SETS[row].pieces[i]);
      g.drops.push({id:key,kind:mob.kind,gear:key,x:850,y:358,lifetime:12});
    }
    assert.equal(rollGearDrop(mob,()=>base+ARMOR_SETS[row].chance+.00001),undefined);
  }
  assert.deepEqual(fromSnapshot(snapshot(g)).drops.map(d=>d.gear),g.drops.map(d=>d.gear));
});
test('구판 2/2 보고권을 지키고 신판 2/2는 유지, 보급 끝에만 추가 가방 지급',()=>{
  const g=createGame('hunter');
  Object.assign(g.quests,{hunt:'hunt',huntKills:2,huntLoot:2});
  const save=snapshot(g);
  assert.equal(huntReady(fromSnapshot(save)),false);
  delete save.campaign;
  assert.equal(huntReady(fromSnapshot(save)),true);
  Object.assign(g.quests,{hunt:'done',provisionIndex:7,provisionStage:'active'});
  Object.assign(g.player,PLACES.caretaker);
  assert.equal(bagCapacity(g.player),18);
  assert.ok(performInteraction(g,'caretaker','provision-complete'));
  assert.equal(bagCapacity(g.player),36);
  assert.equal(bagCapacity(fromSnapshot(snapshot(g)).player),36);
});
test('장거리 경로는 접근 가능한 위치로 이어지며 대각선도 실제 길이를 센다',()=>{
  const g=createGame('hunter');
  const sites=Object.values(PLACES).filter(p=>p.kind==='site');
  for(const start of [...sites,{x:3733,y:1340}])for(const end of sites){
    if(start===end)continue;
    Object.assign(g.player,start);
    const route=valleyRoute(g,end);
    assert.ok(route?.path?.length,start.name+'→'+end.name);
    assert.ok(route.path.every(p=>!blocks(p)));
    assert.ok(route.meters*10>=distance(start,end));
  }
});
test('기사는 집중 사냥에서 적이 멀면 거리와 방향을 안내받는다',()=>{
  const game=createGame('knight');
  game.quests.hunt='hunt';
  game.auto.state='hunting';
  Object.assign(game.player,{x:851,y:459});
  assert.match(objectives(game).find(q=>q.id==='hunt').hint,/쪽.*m 더 접근/);
});


import {basicAttack,updateCombat} from '../../src/combat.js';
import {describePlace,questMonsterAction,questMapMarkers} from '../../src/quests.js';
test('제단의 전투와 신호, 오답 및 재접속을 거쳐 보상은 한 번만 지급된다',()=>{
  for(const battle of [false,true]){
    let g=createGame('knight');
    Object.assign(g.quests,{hunt:'done',provisionIndex:5,provisionStep:1,provisionStage:'active'});
    assert.ok(objectives(g).some(o=>o.id==='horn'));
    Object.assign(g.player,PLACES.hornWest);
    assert.ok(performInteraction(g,'hornWest','horn-accept'));
    assert.equal(g.pinnedQuest,'horn');
    Object.assign(g.player,PLACES.hornEast);
    assert.ok(performInteraction(g,'hornEast','horn-listen'));
    g=fromSnapshot(snapshot(g));
    const beast=g.monsters.find(m=>m.id==='low-horn');
    assert.equal(questMonsterAction(g,beast),'kill');
    Object.assign(g.player,beast.home);
    updateCombat(g,.05);
    assert.equal(beast.target,null);
    Object.assign(g.player,PLACES.hornEast);
    if(battle){
      Object.assign(g.player,beast.home);
      beast.health=1;
      g.accuracyRandom=()=>0;
      assert.ok(basicAttack(g,beast));
    }else{
      assert.ok(performInteraction(g,'hornEast','horn-wrong'));
      assert.equal(g.quests.horn,'answer');
      assert.ok(performInteraction(g,'hornEast','horn-right'));
      Object.assign(g.player,beast.home);
      updateCombat(g,.05);updateCombat(g,.05);
      assert.equal(beast.target,null);
      assert.ok(g.quests.hornPeace>59);
      g=fromSnapshot(snapshot(g));
      assert.ok(g.quests.hornPeace>59);
    }
    assert.equal(g.quests.horn,'report');
    Object.assign(g.player,PLACES.cart);
    const money=g.player.coins;
    assert.ok(performInteraction(g,'cart','horn-finish'));
    assert.equal(performInteraction(g,'cart','horn-finish'),false);
    assert.equal(g.player.coins,money+18);
    assert.equal(g.quests.provisionIndex,5);
    assert.ok(!questMapMarkers(g).some(m=>m.id==='horn'));
    assert.ok(!objectives(g).some(m=>m.id==='horn'));
  }
});
test('물레방아를 재조사하면 감긴 실 대신 푼 결과를 읽는다',()=>{
  const g=createGame('knight');
  Object.assign(g.quests,{hunt:'done',provisionIndex:8,restore:'trace'});
  Object.assign(g.player,PLACES.mill);
  assert.ok(performInteraction(g,'mill','exp-trace'));
  const info=describePlace(fromSnapshot(snapshot(g)),'mill');
  assert.match(info.text,/실이 풀린/);
  assert.deepEqual(info.actions,[]);
});