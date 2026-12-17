import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {createChronicle} from '../game/tan-nguyet-chronicle.mjs';
import {createRpg,rewardRpg} from '../game/rpg.mjs';
import {createChuong} from '../game/chuong-world.mjs';
import {activateForestSummon,createForestRpg,forestRpgView} from '../game/forest-rpg.mjs';
import {
  LATE_ATTRIBUTES,LATE_GEAR,LATE_SLOTS,LATE_WEAPONS,activateLateSummon,
  allocateLateRpg,buyLateRpg,chooseLateArt,chooseLateSummon,craftLateRpg,createLateRpg,
  equipLateRpg,lateRewardDelta,lateRewardText,lateRpgStats,lateRpgView,restLateRpg,
  strikeLateRpg,unequipLateRpg,upgradeLateRpg
} from '../game/late-rpg.mjs';

const base=createForestRpg(createRpg(),null);
const plain=v=>JSON.parse(JSON.stringify(v));
const key='late-world-test';
const signature=v=>createHmac('sha256',key).update(JSON.stringify(v)).digest('hex');
const verify=({proof,...record})=>proof===signature(record);
const config={run:'late-world',verifyReceipt:verify};
const inCombat={armed:true,alive:true,inCombat:true};

function host(cfg=config,forestBase=base){
  const chron=createChronicle(cfg);
  let t=chron.begin(), s=createLateRpg(forestBase,chron,t), id=0;
  return {
    get state(){return s},
    get truth(){return t},
    get view(){return lateRpgView(s)},
    get chron(){return chron},
    move(fn,...args){s=fn(s,...args);return s},
    load(saved){s=createLateRpg(forestBase,chron,t,saved);return s},
    act(event,value){
      const q=chron.proposal(t,{event,value});
      assert.equal(q.ok,true,event+': '+JSON.stringify(q));
      const receipt={...q.expected,id:'late-'+(++id)};
      const r=chron.record(t,{...receipt,proof:signature(receipt)});
      assert.equal(r.ok,true,event+': '+JSON.stringify(r));
      t=r.state;s=createLateRpg(forestBase,chron,t,s);
      return s;
    },
    go(route){this.act('cross',route)},
    list(...l){for(const e of l)Array.isArray(e)?this.act(...e):this.act(e)},
    rehydrate(otherCfg=cfg){
      const other=createChronicle(otherCfg), result=other.restore(chron.pack(t));
      assert.equal(result.ok,true);
      return createLateRpg(forestBase,other,result.state,plain(s));
    }
  };
}
function openCity(h,{mask='mercy',vow='return'}={}){
  h.list('dam-leaf','dam-mirror','dam-gate','dam-sen','dam-stairs','dam-husk','dam-bell',
    ['dam-vow',vow],'dam-oath','dam-tide','dam-rite');
  h.go('dam-forest');
  h.list('forest-dew-ward','forest-dew','forest-reed-ward','forest-reed','forest-mask-break',
    'forest-decree','forest-village',['forest-mask',mask],'forest-mist','forest-rite');
  h.go('forest-city');
}
function city(h,faction='ash',witness=false){
  h.list(['city-faction',faction],faction==='ash'?'city-banner':'city-debt','city-general','city-writ');
  if(witness)h.list('city-ash-witness','city-lime-witness','city-witness');
}
function peak(h,faction='ash',pilgrim=false){
  h.go('city-peak-'+faction);h.list('peak-tethers','peak-dragon','peak-water');
  if(pilgrim)h.act('peak-pilgrim');
}
function sea(h){h.go('peak-sea');h.list('sea-reflection','sea-sky')}
function deep(h){h.act('sea-stone');h.go('sea-deep');h.list('deep-lesson','deep-warden','deep-page','deep-exit')}
function court(h){h.go('sea-court');h.list('court-ward','court-shadow','court-king')}
function arm(h,id){return h.view.weapons.find(w=>w.id===id)}
function gear(h,id){return h.view.stash.find(g=>g.id===id)}

test('Invalid world objects, signed-looking JSON and fake inventory cannot create late rewards',()=>{
  const h=host(), before=h.state;
  assert.equal(h.view.active,false);
  assert.equal(h.view.stats,forestRpgView(base).stats);
  const fake={...before,run:h.truth.run,version:3,claimed:['city-banner'],materials:{ash:1000},
    orders:[['late-999','forge','nameless']],equipped:'nameless',
    loadout:{relic1:'deo-ten-nguoi-tho'},arts:{nameless:'quen-ten'},spent:true};
  for(const t of [null,{...h.truth,weapons:[{id:'eclipsed',rank:10}]},h.chron.pack(h.truth)]){
    const s=createLateRpg(base,h.chron,t,fake), v=lateRpgView(s);
    assert.equal(v.active,false);
    assert.equal(s.equipped,'broken');
    assert.equal(v.totalXp,0);
    assert.deepEqual(s.orders,[]);
    assert.equal(v.stash.length,0);
    assert.equal(v.lateSummons.length,0);
    assert.equal(v.wallet.ash,0);
  }
  assert.throws(()=>lateRpgView(fake),/recognized chronicle/);
  openCity(h);
  const copy=h.chron.pack(h.truth), other=createChronicle(config);
  assert.equal(lateRpgView(createLateRpg(base,other,h.truth,fake)).active,false);
  const altered=plain(copy);altered.receipts[13].proof='forged-proof';
  assert.equal(other.restore(altered).code,'world-proof');
  assert.equal(lateRpgView(createLateRpg(base,other,other.restore(copy).state,fake)).active,true);
});

test('City shops, counter styles and armory are exclusive by actual faction decision',()=>{
  for(const name of ['ash','lime']){
    const h=host();openCity(h);h.act('city-faction',name);
    assert.equal(h.view.shop,null);
    const bounty=name==='ash'?'city-banner':'city-debt', id=name==='ash'?'ash-spear':'lime-fan';
    const prior=h.state;
    h.act(bounty);
    assert.deepEqual(lateRewardDelta(prior,h.state).map(r=>r.id),[bounty]);
    assert.ok(lateRewardText(bounty).includes(LATE_WEAPONS[id].name));
    assert.equal(h.view.shop,name+'-vendor');
    assert.equal(h.view.wallet.cash,5);
    assert.equal(h.view.forge,null);
    assert.equal(h.view.merchant.length,2);
    assert.equal(h.view.merchant.filter(x=>x.canBuy).length,1);
    assert.ok(arm(h,id));
    assert.equal(arm(h,name==='ash'?'lime-fan':'ash-spear'),undefined);
    assert.equal(arm(h,id).styles.length,1);
    h.move(equipLateRpg,id);
    if(name==='ash'){
      assert.equal(strikeLateRpg(h.state,{kind:'parry'}).guardCounter.damageMult,1.30);
      assert.equal(strikeLateRpg(h.state,{kind:'cut'}).range,.9);
    }else{
      assert.equal(strikeLateRpg(h.state,{kind:'cut',combo:1}).bleed,undefined);
      const sweep=strikeLateRpg(h.state,{kind:'cut',combo:2});
      assert.equal(sweep.targets,3);assert.equal(sweep.bleed.dps,3);
    }
    h.list('city-general','city-writ','city-ash-witness','city-lime-witness','city-witness');
    assert.equal(h.view.forge,'kiln-smith');
    assert.equal(arm(h,id).styles.length,2);
    h.move(chooseLateArt,id,name==='ash'?'chan-hoa':'han-mai');
    if(name==='ash')assert.equal(strikeLateRpg(h.state,{kind:'heavy'}).armorBreak.amount,.21);
    else assert.equal(strikeLateRpg(h.state,{kind:'heavy'}).zone.radius,2.6);
  }
});

test('Four armor slots, three relic slots, real tradeoffs, five tiers and seven families',()=>{
  const h=host();openCity(h);city(h,'ash',true);peak(h,'ash',true);sea(h);deep(h);
  assert.equal(Object.keys(LATE_SLOTS).length,7);
  assert.equal(new Set(Object.values(LATE_GEAR).map(g=>g.rarity)).size,5);
  assert.ok(gear(h,'tally'));assert.ok(gear(h,'root-greaves'));
  const original=h.view.stats;
  h.move(equipLateRpg,'tally','head');
  assert.equal(h.view.stats.defense,original.defense+.04);
  assert.equal(h.view.stats.dodgeCostMult,1.07);
  h.move(equipLateRpg,'root-greaves','feet');
  assert.equal(h.view.stats.maxHp,original.maxHp+10);
  const before=h.state;
  h.move(equipLateRpg,'root-greaves','arms');
  assert.equal(h.state,before);
  for(const id of ['lamp-chip','reflection','no-name'])h.move(equipLateRpg,id);
  assert.deepEqual(Object.values(h.state.loadout).slice(-3),['lamp-chip','reflection','no-name']);
  h.move(equipLateRpg,'reflection','relic2');assert.equal(h.state.loadout.relic2,'reflection');
  h.move(equipLateRpg,'reflection','relic1');
  assert.equal(h.state.loadout.relic1,'reflection');assert.equal(h.state.loadout.relic2,undefined);
  h.move(unequipLateRpg,'head');assert.equal(h.state.loadout.head,undefined);
  assert.equal(h.view.stats.defense,original.defense);
  const families=new Set(['sword','spear','saber','bell',...Object.values(LATE_WEAPONS).map(w=>w.family)]);
  assert.equal(families.size,7);
});

test('All six attributes buy distinct real gameplay outcomes and cannot exceed proof or cap',()=>{
  const h=host();openCity(h);city(h,'ash',true);peak(h,'ash',true);sea(h);deep(h);
  h.go('deep-sea');h.go('sea-court');h.list('court-ward','court-shadow','court-king');
  const before=h.view.stats, points=h.view.points;
  assert.ok(points>=6);
  for(const id of Object.keys(LATE_ATTRIBUTES))h.move(allocateLateRpg,id);
  const after=lateRpgStats(h.state);
  assert.equal(after.maxHp,before.maxHp+4);
  assert.equal(after.maxEnergy,before.maxEnergy+3);
  assert.equal(after.attack,before.attack+3);
  assert.ok(after.dodgeCostMult<before.dodgeCostMult);
  assert.equal(after.moon,before.moon+1);
  assert.ok(after.statusResist>before.statusResist);
  assert.equal(h.view.points,points-6);
  for(let i=0;i<20;i++)h.move(allocateLateRpg,'strength');
  assert.ok(h.view.attributes.strength.points<=6);
  assert.equal(h.view.points,0);
  const spent=h.state;
  assert.equal(h.move(allocateLateRpg,'moon'),spent);
  assert.deepEqual(lateRpgView(h.rehydrate()).attributes,h.view.attributes);
});

test('The main route can temper a weapon all the way to +10 without the dungeon or a pilgrim',()=>{
  for(const faction of ['ash','lime']){
    const h=host();openCity(h,{vow:'keep',mask:'execute'});city(h,faction);
    const id=faction==='ash'?'ash-spear':'lime-fan';
    h.move(equipLateRpg,id);
    for(let i=0;i<8;i++)h.move(upgradeLateRpg,id);
    assert.equal(arm(h,id).rank,3);
    assert.equal(h.view.wallet.ash,4);
    peak(h,faction);sea(h);court(h);
    assert.equal(h.view.wallet.pin,1);
    assert.equal(h.view.forge,null);
    const before=h.state;
    assert.equal(h.move(upgradeLateRpg,id),before);
    h.go('court-sea');h.go('sea-peak');h.go('peak-city-'+faction);
    for(let i=0;i<15;i++)h.move(upgradeLateRpg,id);
    assert.equal(arm(h,id).rank,10);
    assert.equal(h.view.wallet.pin,0);
    assert.equal(h.view.wallet.shade,1);
    assert.equal(h.view.wallet.scale,2);
    assert.equal(h.view.wallet.glass,2);
    assert.equal(h.view.forge,faction+'-vendor');
    assert.deepEqual(lateRpgView(h.rehydrate()),h.view);
  }
});

test('Craft versus temper consumes the same scarce choice with no stock reset on load',()=>{
  const h=host();openCity(h);city(h,'ash');
  h.move(buyLateRpg,'smoke-coat');
  assert.ok(gear(h,'smoke-coat'));
  assert.equal(h.view.wallet.cash,8);
  const spent=h.state;
  assert.equal(h.move(buyLateRpg,'smoke-coat'),spent);
  peak(h,'ash',true);
  assert.ok(h.view.craft.some(x=>x.id==='skyweave'&&x.canBuy));
  h.move(craftLateRpg,'skyweave');
  assert.equal(h.view.wallet.scale,9);
  h.move(equipLateRpg,'skyweave');assert.equal(h.state.loadout.body,'skyweave');
  const held=h.state;
  assert.equal(h.move(craftLateRpg,'skyweave'),held);
  const rehydrated=h.rehydrate();
  assert.deepEqual(lateRpgView(rehydrated),h.view);
  assert.ok(lateRpgView(rehydrated).craft.some(x=>x.id==='skyweave'&&x.stock===0));
  h.go('peak-sea');h.list('sea-reflection','sea-sky');
  assert.equal(h.view.wallet.glass,9);
  h.move(craftLateRpg,'ford-lining');
  assert.equal(h.view.wallet.glass,6);
  assert.equal(h.view.wallet.scale,6);
  h.go('sea-peak');
  for(let i=0;i<10;i++)h.move(upgradeLateRpg,'ash-spear');
  // The route only supports two level-4..6 steps after competing crafts.
  assert.equal(arm(h,'ash-spear').rank,5);
  assert.equal(h.view.wallet.scale,1);
});

test('Early/stale/future/fabricated spend anchors, duplicate stock, and impossible equipment fail closed',()=>{
  const h=host();openCity(h);h.act('city-faction','ash');
  const before=h.chron.pack(h.truth).receipts.at(-1).id;
  h.act('city-banner');
  const banner=h.chron.pack(h.truth).receipts.at(-1).id;
  h.list('city-general','city-writ');
  const anchor=h.chron.pack(h.truth).receipts.at(-1).id;
  const bad=plain(h.state);
  bad.orders=[[before,'buy','coal-visor'],[banner,'buy','smoke-coat'],[banner,'forge','ash-spear'],
    ['not-a-receipt','point','moon'],[anchor,'buy','coal-visor'],[anchor,'buy','coal-visor'],
    [anchor,'craft','skyweave'],[banner,'point','moon'],[anchor,'point','constructor']];
  bad.wallet={cash:100000};
  bad.equipped='eclipsed';bad.loadout={head:'coal-visor',body:'skyweave',relic2:'no-name'};
  bad.arts={'ash-spear':'chan-hoa'};bad.summon='sen';bad.spent=true;
  h.load(bad);
  assert.deepEqual(h.state.orders,[[anchor,'buy','coal-visor']]);
  assert.equal(h.view.wallet.cash,11);
  assert.equal(h.state.equipped,'broken');
  assert.equal(h.state.loadout.head,'coal-visor');
  assert.equal(h.state.loadout.relic2,undefined);
  assert.equal(h.state.arts['ash-spear'],'cam-co');
  assert.equal(h.state.summon,'');assert.equal(h.state.spent,false);
  assert.equal(h.view.points,1);
  assert.equal(arm(h,'ash-spear').rank,0);
});

test('Optional chain, dungeon and two summons produce positional gameplay, not generic flat damage',()=>{
  const h=host();openCity(h);city(h,'ash',true);peak(h,'ash',true);
  h.move(equipLateRpg,'dragon');
  assert.equal(strikeLateRpg(h.state,{kind:'heavy'}).range,2.05);
  assert.equal(strikeLateRpg(h.state,{kind:'heavy'}).poiseMult,1.7);
  h.move(chooseLateArt,'dragon','dau-xich');
  assert.equal(strikeLateRpg(h.state,{kind:'cut',combo:3}).zone.poisePerTick,9);
  assert.equal(strikeLateRpg(h.state,{kind:'cut',combo:2}).zone,undefined);
  assert.equal(activateLateSummon(h.state,{...inCombat,inCombat:false}).ok,false);
  const cast=activateLateSummon(h.state,inCombat);
  assert.equal(cast.id,'ly');assert.equal(cast.perk.energy,16);assert.equal(cast.duration,8);
  h.load(plain(cast.state));
  assert.equal(activateLateSummon(h.state,inCombat).ok,false);
  assert.equal(strikeLateRpg(h.state,{kind:'heavy',summonId:'ly',summonSeconds:8}).poiseMult,1.30);
  assert.equal(strikeLateRpg(h.state,{kind:'heavy',summonId:'ly',summonSeconds:8.1}).poiseMult,1);
  h.move(restLateRpg);assert.equal(activateLateSummon(h.state,inCombat).ok,true);
  sea(h);h.act('sea-glass');h.go('sea-dam');h.act('dam-memory');
  h.move(chooseLateSummon,'sen');
  const second=activateLateSummon(h.state,inCombat);
  assert.equal(second.id,'sen');assert.equal(second.perk.heal,8);
  assert.equal(activateLateSummon(chooseLateSummon(second.state,'ly'),inCombat).ok,false);
  h.go('dam-sea');
  deep(h);h.move(equipLateRpg,'nameless');
  assert.equal(strikeLateRpg(h.state,{kind:'finish'}).execute.under,.22);
  assert.equal(strikeLateRpg(h.state,{kind:'cut',combo:3}).execute,undefined);
  h.move(chooseLateArt,'nameless','quen-ten');
  assert.equal(strikeLateRpg(h.state,{kind:'parry'}).armorBreak.seconds,4.5);
  assert.equal(lateRpgView(h.rehydrate()).weapon.art,'Quên Tên');
});

test('World overflow never counts the same reward twice after a chapter or action refresh',()=>{
  const h=host();openCity(h);city(h,'ash');
  const s=h.state, wallet={...h.view.wallet};
  assert.equal(createLateRpg(base,h.chron,h.truth,s),s);
  assert.deepEqual(lateRewardDelta(s,h.rehydrate()),[]);
  assert.equal(h.chron.proposal(h.truth,{event:'city-writ'}).code,'already-done');
  peak(h);
  assert.equal(h.view.wallet.ash,wallet.ash);
  const after=h.state;h.go('peak-city-ash');h.go('city-peak-ash');
  assert.deepEqual(lateRewardDelta(after,h.state),[]);
  assert.equal(h.view.wallet.scale,11);
});

test('NG+ preserves equip and spends, resets faction stock, unlocks only the actual second-cycle duel',()=>{
  const h=host();openCity(h);city(h,'ash');
  h.move(equipLateRpg,'ash-spear');
  h.move(buyLateRpg,'coal-visor');h.move(equipLateRpg,'coal-visor');
  h.move(upgradeLateRpg,'ash-spear');
  peak(h);sea(h);
  assert.equal(h.chron.proposal(h.truth,{event:'ng-sky-duel'}).code,'first-journey');
  court(h);h.act('end-watch');
  assert.ok(gear(h,'bac-den-an-trong'));
  h.go('court-sea');h.go('sea-dam');
  const first=h.state, funds={...h.view.wallet}, count=first.orders.length;
  h.act('ng-plus');
  assert.equal(h.view.cycle,2);
  assert.equal(h.state.equipped,'ash-spear');
  assert.equal(arm(h,'ash-spear').rank,1);
  assert.equal(h.state.loadout.head,'coal-visor');
  assert.equal(h.state.orders.length,count);
  assert.equal(h.view.wallet.cash,funds.cash);
  assert.equal(h.view.shop,null);
  assert.ok(gear(h,'bac-den-an-trong'));
  assert.equal(h.truth.decisions.faction,'');
  assert.equal(h.truth.keys.length,0);
  assert.equal(arm(h,'lime-fan'),undefined);
  openCity(h,{mask:'shatter',vow:'keep'});
  city(h,'lime',true);
  assert.ok(arm(h,'ash-spear'));assert.ok(arm(h,'lime-fan'));
  assert.equal(h.view.shop,'lime-vendor');
  peak(h,'lime',true);sea(h);h.act('ng-sky-duel');
  h.move(equipLateRpg,'eclipsed');
  const normal=strikeLateRpg(h.state,{kind:'cut',combo:2});
  const fresh=strikeLateRpg(h.state,{kind:'cut',combo:2,sinceDodge:.22});
  assert.ok(fresh.damageMult>normal.damageMult);
  assert.equal(fresh.targets,2);assert.equal(fresh.energy,8);
  assert.equal(strikeLateRpg(h.state,{kind:'cut',sinceDodge:.4}).energy,0);
  assert.deepEqual(lateRpgView(h.rehydrate()),h.view);
  assert.ok(Object.isFrozen(h.state.orders));
});

test('Every story ending gives only its evidence-backed keepsake; alternate endings need a new cycle',()=>{
  for(const ending of ['end-light','end-release','end-watch']){
    const h=host();openCity(h,{mask:ending==='end-release'?'shatter':'mercy'});
    if(ending==='end-release'){h.go('city-forest');h.go('forest-dam');
      h.list('dam-ford-mourner','dam-field-mourner','dam-vigil');h.go('dam-forest');h.go('forest-city')}
    city(h,'ash',ending==='end-light');peak(h);sea(h);
    if(ending==='end-light'){h.act('sea-glass');h.go('sea-dam');h.act('dam-memory');h.go('dam-sea')}
    if(ending==='end-release'){deep(h);h.go('deep-sea')}
    court(h);h.act(ending);
    const expected={'end-light':'giuong-guong-hai-vang','end-release':'deo-ten-nguoi-tho','end-watch':'bac-den-an-trong'}[ending];
    for(const id of ['giuong-guong-hai-vang','deo-ten-nguoi-tho','bac-den-an-trong'])assert.equal(!!gear(h,id),id===expected);
    assert.equal(h.chron.proposal(h.truth,{event:ending==='end-watch'?'end-light':'end-watch'}).code,'ended');
    assert.ok(lateRpgView(h.rehydrate()).stash.some(x=>x.id===expected));
  }
});



test('A late summon on a legacy weapon does not accidentally multiply a spent Forest summon',()=>{
  const snapshot=['non','ran','gate','sen','husk','memorial-return','mirror-oath','undertow','crypt-clear']
    .reduce(rewardRpg,createRpg());
  const profile={win:true,cryptCleared:true,oath:true,cryptEntered:true,senFallen:true,
    vow:'return',bosses:['husk','undertow']};
  const oldForest=createChuong(profile,{version:1,reed:true,dew:true,decree:true,village:true,
    mask:'mercy',fallen:['reed-guard','dew-guard','mask-broken']});
  const old=activateForestSummon(createForestRpg(snapshot,oldForest),inCombat);
  assert.equal(old.ok,true);
  const h=host(config,old.state);openCity(h);city(h);peak(h,'ash',true);
  const call=activateLateSummon(h.state,inCombat);
  assert.equal(call.ok,true);
  assert.equal(h.view.weapon.id,'broken');
  assert.equal(strikeLateRpg(call.state,{kind:'heavy',summonSeconds:7}).poiseMult,1.25);
  assert.equal(strikeLateRpg(call.state,{kind:'heavy',summonId:'ly',summonSeconds:7}).poiseMult,1.30);
});
