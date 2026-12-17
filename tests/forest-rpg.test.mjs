import { ForestCampaign } from '../game/forest-campaign.mjs';
import { STEP } from '../game/combat.mjs';
import { readSave,writeSave } from '../game/portable-save.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRpg,rewardRpg,rpgView,upgradeRpg,equipRpg,strikeRpg} from '../game/rpg.mjs';
import {createChuong,chuongRewards,chuongInteract,chuongActors} from '../game/chuong-world.mjs';
import {
  activateForestSummon,buyForestRpg,createForestRpg,equipForestRpg,forestRewardDelta,
  forestRewardText,forestRpgStats,forestRpgView,restForestRpg,strikeForestRpg,upgradeForestRpg
} from '../game/forest-rpg.mjs';

const old = {win:true,cryptCleared:true,oath:true,cryptEntered:true,senFallen:true,vow:'return',bosses:['husk','undertow']};
const receipts='willow bramble reed pool non ran ore-cache lamp1 lamp2 lamp3 jar lit shortcut gate sen mire echo-guard husk memorial-return crypt-chime mirror-oath undertow crypt-clear'.split(' ');
const base = receipts.reduce(rewardRpg,createRpg());
const all = {
  version:1,reed:true,dew:true,fort:true,heard:true,child:true,village:true,barter:true,decree:true,braid:true,
  pledge:'seal',rescue:true,vault:true,mask:'execute',win:true,
  fallen:['reed-guard','dew-guard','dry-post','bell-hunt','jailer','mask-broken','hollow-below','mist-lord']
};
const world = diff=>createChuong(old,{...all,...diff});
const restore = (s,diff={},first=base)=>createForestRpg(first,world(diff),JSON.parse(JSON.stringify(s)));
const begin = (diff={},first=base)=>createForestRpg(first,world(diff));
const inCombat = {armed:true,alive:true,inCombat:true};

test('No chapter-2 progress, bonuses or purchases without both chapter-1 and world proof',()=>{
  const forged = {...begin(),orders:['ally:resin','forge:deathbell'],equipped:'deathbell',
    totalXp:1e9,materials:{ore:999,ember:999,coin:999},summons:['non']};
  for (const [first,w] of [[createRpg(),world()], [base,createChuong({},all)],
    [base,null], [base,{available:true,version:9,mask:'execute',fallen:['mask-broken']}]]){
    const s = createForestRpg(first,w,forged);
    const v = forestRpgView(s);
    assert.deepEqual(s.claimed,[]);
    assert.deepEqual(s.orders,[]);
    assert.equal(v.totalXp,rpgView(first).totalXp);
    assert.equal(v.stats.attack,rpgView(first).stats.attack);
    assert.equal(v.summons.length,0);
    assert.equal(v.materials.coin,0);
    assert.equal(equipForestRpg(s,'deathbell'),s);
    assert.equal(buyForestRpg(s,'resin'),s);
  }
});

test('One memory permits judgment, four grant a separate reward; no evidence cannot unlock the north',()=>{
  const forged = {...begin(),equipped:'deathbell',orders:['forge:deathbell']};
  const empty = {fort:false,child:false,village:false,barter:false,trade:''};
  const missing = restore(forged,empty);
  for (const id of ['mask-execute','memories-complete','hollow-below','mist-lord']) {
    assert.ok(!missing.claimed.includes(id));
  }
  assert.equal(missing.equipped,'broken');
  assert.equal(missing.orders.length,0);
  for (const key of ['fort','village','barter']){
    const only = {...empty,[key]:true};
    if (key==='barter') only.trade='credit';
    const s = restore(forged,only);
    assert.ok(!s.claimed.includes('memories-complete'));
    assert.ok(s.claimed.includes('mask-execute'));
    assert.ok(s.claimed.includes('hollow-below'));
    assert.ok(s.claimed.includes('mist-lord'));
    assert.equal(s.equipped,'deathbell');
    const complete=createForestRpg(base,world({trade:only.trade||'barter'}),s);
    assert.deepEqual(forestRewardDelta(s,complete).map(row=>row.id),['memories-complete']);
    assert.equal(forestRpgView(complete).totalXp-forestRpgView(s).totalXp,65);
  }
  const limited = begin({dew:false});
  assert.ok(!limited.claimed.includes('mask-broken'));
  assert.ok(!limited.claimed.includes('mist-lord'));
  assert.ok(!limited.claimed.includes('anvil-rescue'));
});

test('Choices are exclusive; changed proof revokes conflicting gear and hidden chamber loot',()=>{
  const executed = equipForestRpg(begin(),'deathbell');
  assert.ok(executed.claimed.includes('hollow-below'));
  assert.equal(forestRpgView(executed).summons.length,0);
  const mercy = restore(executed,{mask:'mercy'});
  const shatter = restore(executed,{mask:'shatter'});
  for (const s of [mercy,shatter]){
    assert.ok(!s.claimed.includes('mask-execute'));
    assert.ok(!s.claimed.includes('hollow-below'));
    assert.ok(!forestRpgView(s).weapons.some(w=>w.id==='deathbell'));
    assert.equal(equipForestRpg(s,'deathbell'),s);
    assert.equal(forestRpgView(s).totalXp,forestRpgView(executed).totalXp-100);
  }
  assert.equal(forestRpgView(shatter).summons.length,0);
  assert.equal(forestRpgView(mercy).summons.length,1);
  assert.equal(forestRpgStats(shatter).attack,forestRpgStats(mercy).attack+8);
  assert.equal(forestRpgStats(shatter).maxHp,forestRpgStats(mercy).maxHp-8);
  assert.ok(forestRpgView(shatter).gear.some(g=>g.id==='mask-shatter'));
  assert.equal(activateForestSummon(shatter,inCombat).ok,false);
});

test('World sync is idempotent and reports one new drop per proven receipt',()=>{
  const s = begin({mask:''});
  assert.equal(createForestRpg(base,world({mask:''}),s),s);
  const t = createForestRpg(base,world(),s);
  assert.deepEqual(forestRewardDelta(s,t).map(r=>r.id),['mask-execute','hollow-below','mist-lord']);
  assert.deepEqual(t.claimed,chuongRewards(world()));
  assert.match(forestRewardText('mask-execute'),/Chuông Táng Thần/);
  assert.equal(forestRewardText('__proto__'),'');
  assert.equal(forestRewardText(['mask-mercy']),'');
  assert.deepEqual(forestRewardDelta(t,restore(t)),[]);
  assert.throws(()=>{forestRpgView(t).materials.coin++},TypeError);
  assert.throws(()=>t.orders.push('ally:resin'),TypeError);
});

test('Bà Lựu sells finite goods with actual effects, no duplicate stock or credit',()=>{
  const s = begin();
  const before = forestRpgView(s);
  assert.equal(before.materials.coin,19);
  const withOre = buyForestRpg(s,'resin');
  assert.equal(forestRpgView(withOre).materials.ore,before.materials.ore+8);
  assert.equal(forestRpgView(withOre).materials.ember,before.materials.ember+1);
  assert.equal(forestRpgView(withOre).materials.coin,13);
  const endowed = buyForestRpg(buyForestRpg(withOre,'charm'),'tonic');
  assert.equal(forestRpgStats(endowed).maxHp,before.stats.maxHp+8);
  assert.equal(forestRpgStats(endowed).maxEnergy,before.stats.maxEnergy+6);
  assert.equal(forestRpgView(endowed).materials.coin,5);
  assert.equal(buyForestRpg(endowed,'strap'),endowed);
  assert.equal(buyForestRpg(endowed,'resin'),endowed);
  assert.equal(buyForestRpg(endowed,'constructor'),endowed);
  assert.deepEqual(restore(endowed),endowed);
  assert.deepEqual(forestRpgView(restore(endowed)),forestRpgView(endowed));
  assert.equal(forestRpgView(restForestRpg(endowed)).merchant.find(m=>m.id==='resin').stock,0);
  const strap = buyForestRpg(s,'strap');
  assert.equal(strikeForestRpg(strap,{kind:'heavy'}).energy,5);
  assert.equal(strikeForestRpg(strap,{kind:'cut',combo:1}).energy,0);
});

test('Smith discount only applies after the rescue, never to past purchases or the hostile branch',()=>{
  const pending = {rescue:false,fallen:all.fallen.filter(id=>id!=='jailer')};
  const fullPrice = begin(pending);
  const first = buyForestRpg(fullPrice,'resin');
  assert.equal(forestRpgView(fullPrice).materials.coin-forestRpgView(first).materials.coin,7);
  const after = createForestRpg(base,world(),first);
  assert.equal(forestRpgView(after).materials.coin,12);
  assert.equal(forestRpgView(after).merchant.find(m=>m.id==='charm').cost.coin,5);
  const hostile = {pledge:'give',fallen:all.fallen.map(id=>id==='jailer'?'anvil-fall':id)};
  const r = restore({...after,orders:['ally:charm','buy:tonic','buy:tonic']},hostile);
  assert.ok(r.claimed.includes('anvil-fall'));
  assert.ok(!r.claimed.includes('anvil-rescue'));
  assert.deepEqual(r.orders,['buy:tonic']);
  assert.equal(forestRpgView(r).materials.coin,15);
});

test('Execution: the new bell has its own combo, no inherited art, and a real second +10 path',()=>{
  let first = equipRpg(base,'moon');
  for(let i=0;i<10;i++) first=upgradeRpg(first);
  assert.deepEqual(rpgView(first).materials,{ore:0,ember:0});
  let s = begin({},first);
  assert.equal(forestRpgView(s).weapon.rank,10);
  assert.equal(upgradeForestRpg(s),s);
  s = equipForestRpg(s,'deathbell');
  const third = strikeForestRpg(s,{kind:'cut',combo:3});
  assert.equal(third.targets,4);
  assert.equal(third.poiseMult,2.4);
  assert.equal(third.energy,0);
  assert.equal(strikeForestRpg(s,{kind:'cut',combo:2}).targets,1);
  assert.equal(strikeForestRpg(s,{kind:'heavy'}).energy,14);
  assert.equal(strikeForestRpg(s,{kind:'finish'}).energy,10);
  assert.equal(strikeForestRpg(s,{kind:'parry'}).heal,4);
  const initial = forestRpgStats(s).attack;
  s = buyForestRpg(s,'resin');
  for(let i=1;i<=10;i++){
    s=restore(upgradeForestRpg(s),{},first);
    assert.equal(forestRpgView(s).weapon.rank,i);
    assert.equal(forestRpgStats(s).attack,initial+3*i);
  }
  assert.equal(upgradeForestRpg(s),s);
  assert.equal(forestRpgView(s).materials.ore,0);
  assert.equal(forestRpgView(s).weapon.cost,null);
  assert.equal(forestRpgView(equipForestRpg(s,'moon')).weapon.rank,10);
});

test('Existing weapons preserve rank costs and arts, including bonus effects, across chapters',()=>{
  let first=base, second=begin();
  for(let i=0;i<=10;i++){
    assert.deepEqual(forestRpgView(second).weapon.cost,rpgView(first).weapon.cost);
    first=upgradeRpg(first);
    second=upgradeForestRpg(second);
  }
  for (const id of ['broken','moon','reed','vow']) {
    const equipped = equipForestRpg(second,id);
    for(const move of [{kind:'cut',combo:3},{kind:'heavy'},{kind:'parry'},{kind:'finish'}]) {
      const b = strikeRpg(equipRpg(first,id),move);
      const f = strikeForestRpg(equipped,move);
      assert.ok(f.damageMult>b.damageMult);
      for(const key of ['range','poiseMult','energy','heal','targets','art']) assert.equal(f[key],b[key]);
    }
  }
});

test('Mercy: T is deliberate, lasts nine seconds, and spends one persistent charge until rest',()=>{
  const path={mask:'mercy'};
  const s=begin(path);
  for(const invalid of [{},null,{armed:true},{...inCombat,alive:false},{...inCombat,inCombat:false}]){
    const result=activateForestSummon(s,invalid);
    assert.equal(result.ok,false);assert.equal(result.state,s);
    assert.equal(result.perk,null);assert.equal(result.duration,0);
  }
  assert.equal(strikeForestRpg(s,{kind:'heavy',summonSeconds:9}).poiseMult,1);
  const call=activateForestSummon(s,inCombat);
  assert.equal(call.ok,true);
  assert.equal(call.duration,9);
  assert.equal(call.perk.heal,12);
  assert.equal(call.charges,0);
  assert.equal(strikeForestRpg(call.state,{kind:'heavy',summonSeconds:9}).poiseMult,1.25);
  for (const clock of [0,-1,NaN,Infinity,9.1,undefined]) {
    assert.equal(strikeForestRpg(call.state,{kind:'heavy',summonSeconds:clock}).poiseMult,1);
  }
  const saved=restore(call.state,path);
  assert.equal(activateForestSummon(saved,inCombat).ok,false);
  assert.equal(forestRpgView(saved).summons[0].charges,0);
  const renewed=restForestRpg(saved);
  assert.equal(activateForestSummon(renewed,inCombat).ok,true);
  assert.equal(restForestRpg(renewed),renewed);
});

test('Malformed and repeated ledger entries never create negative balances or unavailable arms',()=>{
  const s=begin({mask:'mercy'});
  const bad = restore({...s,orders:[
    'ally:__proto__','forge:constructor','forge:deathbell','buy:resin:9999',{},[],
    null,'ally:resin','buy:resin',...Array(500).fill('forge:moon')],
    equipped:'deathbell',claimed:['mask-execute','hollow-below']},{mask:'mercy'});
  assert.equal(bad.equipped,'broken');
  assert.equal(bad.orders.filter(o=>o.endsWith(':resin')).length,1);
  assert.equal(bad.orders.filter(o=>o.startsWith('forge:')).length,10);
  assert.ok(Object.values(forestRpgView(bad).materials).every(x=>Number.isSafeInteger(x)&&x>=0));
  assert.deepEqual(restore(bad,{mask:'mercy'}),bad);
});

test('Both Đầm Vọng vows × all three merchant routes × all three verdicts retain their account after reload',()=>{
  const npc = id=>chuongActors.find(a=>a.id===id);
  for (const vow of ['return','keep']) {
    const first = receipts.map(id=>id==='memorial-return'?'memorial-'+vow:id).reduce(rewardRpg,createRpg());
    for (const trade of ['barter','credit','steal']) for(const mask of ['mercy','execute','shatter']){
      const ready = createChuong({...old,vow},{
        ...all,trade:'',barter:false,mask:'',vault:false,win:false,
        fallen:all.fallen.filter(id=>!['hollow-below','mist-lord'].includes(id))
      });
      const offer = chuongInteract(ready,npc('leaves'),'leaves',trade);
      assert.equal(offer.ok,true,offer.reason);
      assert.equal(offer.state.trade,trade);
      const verdict=chuongInteract(offer.state,npc('mask'),'mask',mask);
      assert.equal(verdict.ok,true,verdict.reason);
      const q=verdict.state;
      const s=createForestRpg(first,q);
      const v=forestRpgView(s);
      assert.equal(v.weapons.some(w=>w.id==='bell'),vow==='keep');
      assert.equal(v.weapons.some(w=>w.id==='deathbell'),mask==='execute');
      assert.equal(v.summons.length,mask==='mercy'?1:0);
      assert.equal(v.gear.some(g=>g.id==='mask-shatter'),mask==='shatter');
      const debt=trade==='credit'?4:trade==='steal'?7:0;
      assert.equal(v.account.trade,trade);
      assert.equal(v.account.debt,debt);
      const after = createForestRpg(first,q,JSON.parse(JSON.stringify(s)));
      assert.deepEqual(forestRpgView(after).account,v.account);
      if (debt) {
        assert.equal(buyForestRpg(after,'resin'),after);
        assert.equal(v.merchant[0].id,'settle');
        const paid = buyForestRpg(after,'settle');
        assert.equal(forestRpgView(paid).materials.coin,v.materials.coin-debt);
        assert.equal(forestRpgView(paid).account.debt,0);
        assert.equal(forestRpgView(paid).account.settled,true);
        assert.equal(buyForestRpg(paid,'settle'),paid);
        assert.deepEqual(createForestRpg(first,q,JSON.parse(JSON.stringify(paid))),paid);
      } else {
        assert.equal(buyForestRpg(after,'settle'),after);
        assert.ok(v.merchant.some(e=>e.canBuy));
      }
    }
  }
});

test('Taking credit later retains earlier purchases, and a forged settlement cannot clear a theft',()=>{
  const before=buyForestRpg(begin({trade:'',barter:false,mask:''}),'tonic');
  const debit=createForestRpg(base,world({trade:'credit',mask:''}),before);
  assert.equal(forestRpgView(debit).account.debt,4);
  assert.ok(forestRpgView(debit).gear.some(g=>g.id==='tonic'));
  assert.equal(forestRpgView(debit).merchant.find(m=>m.id==='tonic').stock,0);
  assert.deepEqual(restore(debit,{trade:'credit',mask:''}),debit);
  const forged=restore({...debit,orders:['terms:steal','settle:credit','ally:resin']},{trade:'steal'});
  assert.equal(forestRpgView(forged).account.debt,7);
  assert.equal(forestRpgView(forged).merchant.find(m=>m.id==='resin').stock,1);
  const poor=begin({trade:'credit',fallen:[],mask:''});
  assert.equal(buyForestRpg(poor,'settle'),poor);
  assert.equal(forestRpgView(poor).account.debt,4);
});

const fieldRun = options=>new ForestCampaign(false,{...old,
  seals:['non','ran'],seen:true,gate:true,drained:true,bellOwned:true,oreTaken:true,
  lanterns:['lamp1','lamp2','lamp3'],lit:true,jar:true,shortcut:true,
  echoes:['verse1','verse2','verse3'],forestTravel:'field',chuong:world(options)},base);
const resumeField = run=>{
  const x=readSave(writeSave(run.save()));
  return new ForestCampaign(x.hard,x.profile,x.rpg);
};

test('ForestCampaign: proximity-gated purchases, debt, loadout and forge survive portable saves',()=>{
  const run=fieldRun({trade:'credit'});
  assert.equal(run.realm,'chuong');
  assert.equal(run.buy('settle').ok,false);
  assert.equal(run.temper('deathbell').ok,false);
  Object.assign(run.player,{x:5,z:67});
  run.command('interact');
  assert.equal(run.chooseForest('shop'),true);
  assert.equal(run.buy('charm').ok,false);
  assert.equal(run.buy('settle').ok,true);
  const hp=run.limits.maxHp;
  assert.equal(run.buy('charm').ok,true);
  assert.equal(run.limits.maxHp,hp+8);
  Object.assign(run.player,{x:-7,z:69});
  assert.equal(run.equip('deathbell').ok,true);
  assert.equal(run.temper('deathbell').ok,true);
  const next=resumeField(run);
  assert.equal(next.view.weapon.id,'deathbell');
  assert.equal(next.view.weapon.rank,1);
  assert.equal(next.view.account.settled,true);
  assert.equal(next.view.merchant.find(x=>x.id==='charm').stock,0);
  assert.deepEqual(next.view.materials,run.view.materials);
  assert.equal(next.limits.maxHp,hp+8);
});

test('ForestCampaign: the guardian responds in a live encounter and only a rest recharges it',()=>{
  const r=fieldRun({mask:'mercy',win:false,fallen:all.fallen.filter(id=>!['mist-lord','hollow-below'].includes(id))});
  r.command('summon');
  assert.equal(r.summonSeconds,0);
  const foe=r.enemies.find(e=>e.id==='mist-lord');
  Object.assign(r.player,{x:foe.x,z:foe.z+2,hp:r.limits.maxHp-24});
  r.update(STEP);
  assert.equal(r.engaged,true);
  r.command('summon');
  assert.equal(r.player.hp,r.limits.maxHp-12);
  assert.equal(r.summonSeconds,9);
  const persisted=r.take().filter(e=>e.kind==='save').at(-1).save;
  assert.equal(persisted.profile.vitals.hp,r.player.hp);
  assert.equal(persisted.profile.forestRpg.spent,true);
  assert.equal(r.technique('heavy',0).poiseMult,1.25);
  r.command('summon');
  assert.equal(r.player.hp,r.limits.maxHp-12);
  const next=resumeField(r);
  assert.equal(next.player.hp,r.player.hp);
  assert.equal(next.summonSeconds,0);
  assert.equal(next.view.summons[0].charges,0);
  Object.assign(next.player,{x:0,z:64.5});
  next.command('interact');
  assert.equal(next.chooseForest('rest'),true);
  assert.equal(next.view.summons[0].charges,1);
  const rest=next.take().filter(e=>e.kind==='save').at(-1).save;
  assert.equal(rest.profile.vitals.hp,next.limits.maxHp);
  assert.equal(rest.profile.forestRpg.spent,false);
  assert.equal(resumeField(next).view.summons[0].charges,1);
});
