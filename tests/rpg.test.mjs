import { Campaign } from '../game/campaign.mjs';
import { STEP, MOVES } from '../game/combat.mjs';
import { actors, findings } from '../game/region.mjs';
import { surface3 } from '../game/undercrypt.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createRpg, migrateRpg, rewardRpg, equipRpg, upgradeRpg, rpgView, rpgStats,
  strikeRpg, rewardText
} from '../game/rpg.mjs';

const beforeSen = ['willow','bramble','reed','pool','non','ran','ore-cache',
  'lamp1','lamp2','lamp3','jar','lit','shortcut','gate'];
const dungeon = ['sen','mire','echo-guard','husk','crypt-chime'];
const epilogue = ['mirror-oath','undertow','crypt-clear'];
const path = branch=>[...beforeSen,...dungeon,branch,...epilogue];
const grant = (...ids)=>ids.reduce(rewardRpg,createRpg());
const resume = s=>createRpg(JSON.parse(JSON.stringify(s)));

test('Blade, bars and empty bag start at V2 values; derived views are read-only',()=>{
  const s = createRpg(), v = rpgView(s);
  assert.equal(v.weapon.id,'broken');
  assert.equal(v.weapon.rank,0);
  assert.equal(v.level,1);
  assert.equal(v.nextXp,40);
  assert.equal(v.progress,0);
  assert.equal(v.stats.maxHp,100);
  assert.equal(v.stats.maxEnergy,100);
  assert.equal(v.stats.attack,100);
  assert.equal(v.stats.defense,0);
  assert.deepEqual(v.items,[]);
  assert.equal(v.canUpgrade,false);
  assert.equal(upgradeRpg(s),s);
  assert.equal(equipRpg(s,'moon'),s);
  assert.throws(()=>s.claimed.push('non'),TypeError);
  assert.throws(()=>{v.materials.ore=999},TypeError);
  assert.throws(()=>{v.cost.ore=0},TypeError);
  assert.throws(()=>{v.weapons[0].rank=10},TypeError);
  assert.deepEqual(resume(s),s);
});

test('XP and named loot are one-time even on repeated defeats, save/reload or rest',()=>{
  let s = grant('willow','bramble');
  assert.equal(rpgView(s).progress,.75);
  s = rewardRpg(s,'pool');
  assert.equal(rpgView(s).level,2);
  assert.equal(rpgView(s).xp,5);
  assert.equal(rpgView(s).nextXp,60);
  assert.equal(rpgView(s).totalXp,45);
  assert.equal(rpgView(s).materials.ore,3);
  assert.equal(rpgStats(s).maxHp,103);
  assert.equal(rewardRpg(s,'pool'),s);
  s = resume(s);
  assert.equal(rewardRpg(s,'willow'),s);
  assert.match(rewardText('ran'),/Thương Lau/);
  assert.match(rewardText('non'),/Ấn Lá/);
  assert.match(rewardText('ore-cache'),/2 Quặng trăng/);
});

test('Nón → tangible ore cache → reforge before Sen; no duplicate spending',()=>{
  const n = grant('non');
  assert.equal(rpgView(n).materials.ore,1);
  assert.equal(upgradeRpg(n),n);
  const ore = rewardRpg(n,'ore-cache');
  const old = rpgView(ore);
  assert.ok(old.canUpgrade);
  assert.deepEqual(old.cost,{ore:2,ember:0});
  const plus = upgradeRpg(ore);
  assert.equal(rpgView(plus).weapon.rank,1);
  assert.equal(rpgStats(plus).attack,old.stats.attack+3);
  assert.equal(rpgView(plus).materials.ore,old.materials.ore-2);
  assert.equal(rpgView(ore).weapon.rank,0);
  assert.equal(upgradeRpg(plus),plus);
  assert.deepEqual(resume(plus),plus);
  assert.equal(rewardRpg(plus,'ore-cache'),plus);
});

test('Quest objects leave the bag on turn-in and convert into durable rewards',()=>{
  const s = grant('lamp2','jar','lamp1','lamp3');
  assert.equal(rpgView(s).items.find(i=>i.id==='lamps').count,3);
  assert.ok(rpgView(s).items.some(i=>i.id==='jar'));
  const t = rewardRpg(rewardRpg(s,'shortcut'),'lit');
  assert.ok(!rpgView(t).items.some(i=>['jar','lamps'].includes(i.id)));
  assert.ok(rpgView(t).gear.some(g=>g.id==='light'));
  assert.equal(rpgStats(t).defense,.02);
  assert.equal(rewardRpg(t,'jar'),t);
  assert.equal(rewardRpg(t,'lamp3'),t);
});

test('Unknown, inherited and out-of-order keys cannot buy equipment or fake progress',()=>{
  const empty = createRpg();
  for (const id of ['__proto__','toString','constructor','non-seal',42,{},['non'],null]) {
    assert.equal(rewardRpg(empty,id),empty);
    assert.equal(equipRpg(empty,id),empty);
    assert.equal(upgradeRpg(empty,id),empty);
    assert.equal(rewardText(id),'');
  }
  const locked = ['sen','gate','lit','shortcut','ore-cache','mire','echo-guard','husk','memorial-keep',
    'memorial-return','mirror-oath','crypt-chime','undertow','crypt-clear'];
  for (const id of locked) assert.equal(rewardRpg(empty,id),empty);
  for (const bad of [null,4,[],false,'broken',{version:199,claimed:['non']},
    {version:1,claimed:'non',forge:{broken:40},equipped:['moon']},
    {version:1,claimed:locked,forge:['bell','broken'],equipped:'bell',rank:10,
      materials:{ore:999999},totalXp:Infinity,gear:['ward'],weapons:['bell']},
    {version:1,claimed:Array(10000).fill('constructor'),forge:Array(10000).fill('broken')}]){
    assert.deepEqual(createRpg(bad),empty);
  }
  const bad = createRpg({version:1,claimed:['willow','bramble','willow','bramble'],
    forge:['constructor','bell','broken','broken','__proto__'],equipped:'bell'});
  assert.deepEqual(bad,upgradeRpg(grant('willow','bramble')));
  assert.deepEqual(resume(bad),bad);
});

test('Seal, lantern and completed V2 profiles migrate once, preserving legitimate forge work',()=>{
  assert.deepEqual(migrateRpg(null),createRpg());
  assert.deepEqual(migrateRpg({seals:['sen','ran'],lanterns:['constructor'],win:true}),grant('ran'));
  const v2 = {seals:['ran','non'],lanterns:['lamp3','lamp1','lamp2'],
    lit:true,jar:true,shortcut:true,gate:true,seen:true,win:true};
  const s = migrateRpg(v2);
  assert.equal(s.equipped,'broken');
  assert.ok(s.claimed.includes('sen'));
  assert.ok(rpgView(s).weapons.some(w=>w.id==='moon'));
  assert.ok(!s.claimed.includes('ore-cache'));
  const t = equipRpg(upgradeRpg(s,'moon'),'moon');
  assert.deepEqual(migrateRpg({...v2,rpg:resume(t)}),t);
  for (const flag of ['seen','win','gate']) assert.ok(!migrateRpg({...v2,[flag]:false}).claimed.includes('sen'));
});

test('The two memorial vows are exclusive, including forged contradictory saves',()=>{
  const s = grant(...beforeSen,...dungeon);
  assert.equal(rewardRpg(s,'mirror-oath'),s);
  const keep = rewardRpg(s,'memorial-keep');
  const give = rewardRpg(s,'memorial-return');
  assert.equal(rewardRpg(keep,'memorial-return'),keep);
  assert.equal(rewardRpg(give,'memorial-keep'),give);
  assert.equal(rpgStats(give).defense,.06);
  assert.equal(strikeRpg(give,{kind:'parry'}).heal,4);
  assert.equal(strikeRpg(keep,{kind:'parry'}).heal,0);
  assert.equal(equipRpg(give,'bell'),give);
  assert.equal(equipRpg(keep,'bell').equipped,'bell');
  const contradiction = createRpg({...give,claimed:[...give.claimed,'memorial-keep'],equipped:'bell',forge:['bell']});
  assert.deepEqual(contradiction,give);
  assert.deepEqual(rpgView(give).materials,rpgView(keep).materials);
  assert.equal(rpgView(give).totalXp,rpgView(keep).totalXp);
});

test('Five styles have distinct contact rewards, timing, reach, cleave and stance',()=>{
  const s = grant(...path('memorial-keep'));
  const strike = (id,kind,combo=0)=>strikeRpg(equipRpg(s,id),{kind,combo});
  assert.equal(strike('broken','finish').energy,26); // +10 from final relic
  assert.equal(strike('broken','cut').energy,0);
  assert.equal(strike('reed','cut').range,1.15);
  assert.equal(strike('reed','heavy').energy,8);
  assert.equal(strike('moon','cut',2).art,'');
  assert.equal(strike('moon','heavy',3).targets,2);
  assert.equal(strike('moon','cut',3).targets,3);
  assert.ok(strike('moon','cut',3).damageMult>strike('moon','cut',2).damageMult);
  assert.equal(strike('bell','cut').poiseMult,1);
  assert.equal(strike('bell','heavy').poiseMult,1.6);
  assert.equal(strike('bell','heavy').targets,3);
  assert.equal(strike('vow','heavy').heal,0);
  assert.equal(strike('vow','parry').heal,7);
  assert.equal(strike('vow','finish').heal,8);
  assert.equal(strikeRpg(equipRpg(grant(...path('memorial-return')),'vow'),{kind:'parry'}).heal,11);
});

test('Both full paths can fund precisely one +10 or split the finite budget between styles',()=>{
  for(const branch of ['memorial-return','memorial-keep']){
    const full = grant(...path(branch));
    const v = rpgView(full);
    assert.equal(v.level,9);
    assert.equal(v.nextXp,0);
    assert.equal(v.progress,1);
    assert.deepEqual(v.materials,{ore:40,ember:5});
    let s = equipRpg(full,'moon');
    for (let rank=1;rank<=10;rank++) {
      s = resume(upgradeRpg(s));
      assert.equal(rpgView(s).weapon.rank,rank);
    }
    assert.equal(upgradeRpg(s),s);
    assert.equal(rpgView(s).cost,null);
    assert.deepEqual(rpgView(s).materials,{ore:0,ember:0});
    const split = upgradeRpg(upgradeRpg(full,'reed'),'broken');
    assert.equal(rpgView(split).weapon.rank,1);
    assert.equal(rpgView(equipRpg(split,'reed')).weapon.rank,1);
    assert.equal(rpgView(equipRpg(split,'moon')).weapon.rank,0);
    assert.deepEqual(resume(split),split);
  }
});

// Integration fixtures position the actors at known encounters. End-to-end
// traversal belongs to the world suite; here we exercise real Campaign commands.
const fallen = {seals:['non','ran'],gate:true,seen:true,senFallen:true};
const keeper = {...fallen,cryptEntered:true,bellOwned:true,bosses:['husk']};
function at(run,marker) {
  Object.assign(run.player,{x:marker.x,z:marker.z});
}
function load(run) {
  const saved = JSON.parse(JSON.stringify(run.save()));
  return new Campaign(saved.hard,saved.profile,saved.rpg);
}

test('Campaign: an old victory opens the submerged chapter, not the new ending',()=>{
  const old = {seals:['non','ran'],gate:true,seen:true,win:true,checkpoint:'arena'};
  const r = new Campaign(false,old,null,{legacy:true});
  assert.equal(r.profile.senFallen,true);
  assert.equal(r.profile.win,false);
  assert.equal(r.profile.cryptEntered,false);
  assert.equal(r.view.weapon.id,'broken');
  assert.ok(r.view.weapons.some(w=>w.id==='moon'));
  assert.deepEqual(load(r).rpg,r.rpg);
  const bogus = new Campaign(false,{...old,seals:[]},grant(...path('memorial-keep')),{legacy:true});
  assert.equal(bogus.profile.senFallen,false);
  assert.deepEqual(bogus.view.weapons.map(w=>w.id),['broken']);
  assert.equal(bogus.view.gear.length,0);
});

test('Campaign: immediate quest pickup receipts and turn-ins agree with a fresh reload',()=>{
  const r = new Campaign(false,{seals:['non','ran']});
  for (const [id,receipt] of [['lamp1','lamp1'],['lamp2','lamp2'],['lamp3','lamp3'],
    ['ao','lit'],['jar','jar'],['lost','shortcut'],['gate','gate']]){
    at(r,[...actors,...findings].find(m=>m.id===id));
    r.command('interact');
    assert.ok(r.rpg.claimed.includes(receipt),id+' rewards must arrive before the next frame');
    assert.deepEqual(load(r).rpg,r.rpg);
  }
  assert.equal(r.view.stats.defense,.02);
  assert.ok(!r.view.items.some(item=>item.id==='lamps'||item.id==='jar'));
});

test('Campaign: ore can be collected once; no remote forging, combat swap or free healing',()=>{
  const r = new Campaign(false,{seals:['non','ran']});
  const p = r.player;
  p.hp-=17;p.energy-=11;
  assert.equal(r.temper('broken').ok,false);
  at(r,surface3.find(o=>o.id==='ore-cache'));
  r.command('interact');
  assert.equal(r.profile.oreTaken,true);
  const before = r.view.materials.ore;
  r.command('interact');
  assert.equal(r.view.materials.ore,before);
  at(r,surface3.find(o=>o.id==='forge'));
  r.enemies[0].inRange=true;
  assert.equal(r.equip('reed').ok,false);
  assert.equal(r.temper('reed').ok,false);
  r.enemies[0].inRange=false;
  assert.equal(r.equip('reed').ok,true);
  assert.equal(r.temper('reed').ok,true);
  assert.equal(r.view.materials.ore,before-2);
  assert.equal(r.view.weapon.rank,1);
  assert.equal(r.limits.maxHp-p.hp,17);
  assert.equal(r.limits.maxEnergy-p.energy,11);
  assert.deepEqual(load(r).rpg,r.rpg);
  assert.deepEqual(r.restart().rpg,r.rpg);
  assert.deepEqual(r.restart(true).rpg,createRpg());
});

test('Campaign: moon combo only refunds stamina on contact and only once for three hits',()=>{
  for(const count of [0,1,3]){
    const r = new Campaign(false,fallen);
    assert.equal(r.equip('moon').ok,true);
    const p = r.player;
    for(const [i,e] of r.enemies.slice(0,count).entries()) {
      e.x=p.x+.3*i;e.z=p.z-2.8;
    }
    p.chain=.5;p.combo=2;p.energy=60;
    r.command('cut');
    for(let i=0;i<39;i++) r.update(STEP);
    const events=r.take();
    assert.equal(events.filter(e=>e.kind==='hit').length,count);
    assert.equal(events.filter(e=>e.kind==='technique').length,count?1:0);
    assert.equal(p.energy,count?50:40);
  }
});

test('Campaign: memorial gear follows world state and heals a successful, not a missed, parry',()=>{
  for (const vow of ['return','keep']) {
    const opposite = vow==='return'?'keep':'return';
    const r = new Campaign(false,{...keeper,vow},grant(...path('memorial-'+opposite)));
    assert.equal(r.rpg.claimed.includes('memorial-'+vow),true);
    assert.equal(r.rpg.claimed.includes('memorial-'+opposite),false);
    assert.equal(r.view.weapons.some(w=>w.id==='bell'),vow==='keep');
    assert.deepEqual(load(r).rpg,r.rpg);
    const p = r.player,e=r.enemies[0];
    p.hp-=25;
    const before = p.hp;
    e.x=p.x;e.z=p.z-2;e.dir=0;
    r.command('parry');r.start(0,0);
    assert.equal(p.hp,before);
    r.hurtField(e,MOVES.wild,{x:e.x,z:e.z,dir:0,move:'wild'});
    assert.equal(r.stats.parries,1);
    assert.equal(p.hp,before+(vow==='return'?4:0));
  }
});

test('Campaign: an unreachable crypt and an unvisited forge cannot grant progress',()=>{
  const receipts = grant('non','ran','gate','sen','mire','echo-guard');
  const r = new Campaign(false,fallen,upgradeRpg(receipts));
  assert.deepEqual(r.rpg.claimed,['non','ran','gate','sen']);
  assert.equal(r.view.weapon.rank,0);
  assert.equal(r.profile.tempered,false);
  const noReceipt = new Campaign(false,{metBlacksmith:true,tempered:true});
  assert.equal(noReceipt.profile.tempered,false);
});
