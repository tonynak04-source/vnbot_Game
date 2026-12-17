// Rừng Chuông Mù • chapter-local overlay. The previous chapter stays a valid
// standalone save. Rebuild this overlay after a world change or JSON load with
// createForestRpg(campaign.rpg, campaign.chuong, saved.forestRpg). Only the
// normalized world can issue receipts. The saved overlay pays for its orders
// again from earned funds; XP, prices, stats and stock are never trusted.
import { createRpg, equipRpg, rpgView, strikeRpg } from './rpg.mjs';
import { createChuong, chuongRewards } from './chuong-world.mjs';

const freeze = Object.freeze;
const own = (table,id)=>typeof id==='string' && Object.hasOwn(table,id);
const assets = new WeakMap();
const reward = (xp,ore,ember,coin,needs=[],bonus='')=>({xp,ore,ember,coin,needs,bonus});
const rewards = {
  'reed-tone':reward(50,2,0,2),
  'dew-tone':reward(50,2,0,2),
  'bell-hunt':reward(70,3,1,3),
  'anvil-rescue':reward(60,4,1,2,['dew-tone'],'Bác Than mở lò'),
  'anvil-fall':reward(60,4,1,2,['dew-tone']),
  'mask-broken':reward(110,5,1,2,['reed-tone','dew-tone']),
  'memories-complete':reward(65,2,0,2),
  'mask-mercy':reward(120,4,1,1,['mask-broken'],'Hộ vệ Nón Khuyết'),
  'mask-execute':reward(120,4,1,1,['mask-broken'],'Chuông Táng Thần'),
  'mask-shatter':reward(120,4,1,1,['mask-broken'],'Mặt Vỡ'),
  'hollow-below':reward(100,4,1,2,['mask-execute']),
  'mist-lord':reward(180,6,1,3,['mask-broken'])
};
const market = {
  resin:{name:'Nhựa đồng',price:7,description:'Đổi lấy 8 Quặng trăng và 1 Tàn lửa để rèn vũ khí.'},
  charm:{name:'Bùa gốc đa',price:6,description:'Đeo vĩnh viễn. Tăng 8 máu tối đa.'},
  tonic:{name:'Nước sương',price:4,description:'Uống một lần. Tăng vĩnh viễn 6 thể lực tối đa.'},
  strap:{name:'Dây đeo chuông',price:8,description:'Đòn nặng trúng đích hồi thêm 5 thể lực.'}
};
const deathbell = freeze({
  id:'deathbell',name:'Chuông Táng Thần',rarity:'Thần thoại',art:'Vạn Chung',
  description:'Nhát nhẹ thứ ba đánh bốn địch, phá thế gấp 2,4 lần. Đòn nặng trúng đích hồi 14 thể lực.'
});
const guardian = freeze({
  id:'non',name:'Nón Khuyết',duration:9,
  description:'Nhấn T trong trận để hồi 12 máu và tăng 25% phá thế trong 9 giây. Nghỉ để gọi lại.',
  perk:freeze({heal:12,poiseMult:1.25})
});
const names = {ore:'Quặng trăng',ember:'Tàn lửa',coin:'Đồng chuông'};
const thresholds = [0,40,100,180,275,375,500,650,820,990,1170,1370,1590];
const branchIds = ['mask-mercy','mask-execute','mask-shatter'];
const prices = Array.from({length:10},(_,rank)=>freeze({
  ore:2+Math.floor(rank/2),ember:rank===9?2:Number(rank>=3 && rank%2===1)
}));
const afford = (bag,price)=>!!price && bag.ore>=price.ore && bag.ember>=price.ember;
const rows = list=>freeze(list.map(row=>freeze(row)));

export function forestRewardText(id) {
  if (!own(rewards,id)) return '';
  const r = rewards[id];
  return [r.xp+' XP',...Object.entries(names).map(([k,name])=>r[k] && r[k]+' '+name),
    r.bonus].filter(Boolean).join(' · ');
}
export function forestRewardDelta(prev,next) {
  const before = new Set(assets.get(prev)?.claimed);
  return rows((assets.get(next)?.claimed??[]).filter(id=>!before.has(id))
    .map(id=>({id,name:forestRewardText(id)})));
}

// The outer Campaign has already validated the chapter-1 profile. Check it
// again against the receipts before allowing a discarded forest save to load.
function evidence(base,world) {
  const has = id=>base.claimed.includes(id);
  if (!has('crypt-clear') || !has('gate') || world?.available!==true || world.version!==1) return null;
  const q = createChuong({
    win:true,cryptCleared:has('undertow'),oath:has('mirror-oath'),cryptEntered:has('husk'),
    senFallen:has('sen'),vow:has('memorial-return')?'return':'keep',
    bosses:['husk','undertow'].filter(has)
  },world);
  if (!q.available) return null;
  const proven = new Set(chuongRewards(q));
  const claimed = [];
  for (const [id,d] of Object.entries(rewards)) {
    if (!proven.has(id) || !d.needs.every(key=>claimed.includes(key))) continue;
    if (branchIds.includes(id) && (id!=='mask-'+q.mask || !(q.fort||q.village||q.barter))) continue;
    if (id==='anvil-rescue' && !q.rescue) continue;
    if (id==='anvil-fall' && (q.rescue || !q.fallen.includes(id))) continue;
    if (id==='hollow-below' && !q.vault) continue;
    if (id==='mist-lord' && !branchIds.some(key=>claimed.includes(key))) continue;
    claimed.push(id);
  }
  return freeze({claimed:freeze(claimed),trade:q.trade || (q.barter?'barter':'')});
}

export function createForestRpg(baseRpg,world,saved) {
  const base = createRpg(baseRpg), proof = evidence(base,world);
  const previous = assets.get(saved);
  if (previous?.base===base && previous.active===!!proof &&
      previous.proof?.trade===proof?.trade &&
      previous.claimed.join() === (proof?.claimed||[]).join()) return saved;
  return rebuild(base,proof,saved?.version===2?saved:{});
}

// A purchase or upgrade has one slot in an ordered ledger; a merchant discount
// is recorded at purchase time so rescuing the smith cannot refund earlier buys.
function rebuild(base,proof,data) {
  const active = !!proof, claimed = proof?.claimed || freeze([]), has = id=>claimed.includes(id);
  const trade = proof?.trade||'';
  const liability = trade==='credit' ? 4 : trade==='steal' ? 7 : 0;
  const marker = 'terms:'+trade;
  let debt = 0, opened=false, settled=false;
  const b = rpgView(base);
  const bag = {...b.materials,coin:0};
  let totalXp=b.totalXp;
  for (const id of claimed) {
    const d = rewards[id];
    totalXp+=d.xp;
    for(const k of Object.keys(names)) bag[k]+=d[k];
  }
  const smith = has('anvil-rescue'), cursed = has('mask-shatter');
  const available = [...b.weapons];
  if (has('mask-execute')) available.push({...deathbell,rank:0,attack:97+b.level-1});
  const ranks = Object.fromEntries(available.map(w=>[w.id,w.rank]));
  const bought = new Set(), orders = [];
  // Each arm can only be tempered ten times; stock never respawns on rest.
  const maxOrders=available.length*10+Object.keys(market).length+2;
  const requested = active && Array.isArray(data.orders) ? data.orders.slice(0,maxOrders) : [];
  // A legitimate visit before choosing a bell route must not retroactively
  // lose purchases. Only a live transition can append a new debt after them.
  if (liability && !requested.includes(marker)) {
    if (assets.has(data) && assets.get(data).proof?.trade==='') requested.push(marker);
    else requested.unshift(marker);
  }
  for (const entry of requested) {
    if (typeof entry!=='string' || entry.length>32) continue;
    const [type,id,extra] = entry.split(':');
    if (extra!==undefined) continue;
    if (entry===marker && liability && !opened) {
      debt=liability; opened=true;
    } else if (type==='settle' && id===trade && debt>0 && bag.coin>=debt) {
      bag.coin-=debt; debt=0; settled=true;
    } else if (type==='forge' && own(ranks,id)) {
      const cost = prices[ranks[id]];
      if (!afford(bag,cost)) continue;
      bag.ore-=cost.ore; bag.ember-=cost.ember;
      ranks[id]++;
    } else if ((type==='buy'||type==='ally') && own(market,id)) {
      if (debt || (type==='ally' && !smith) || bought.has(id)) continue;
      const cost = market[id].price-Number(type==='ally');
      if (bag.coin<cost) continue;
      bag.coin-=cost;
      bought.add(id);
      if (id==='resin') {bag.ore+=8;bag.ember++}
    } else continue;
    orders.push(entry);
  }
  const equipped = active && own(ranks,data.equipped) ? data.equipped : base.equipped;
  const spent = has('mask-mercy') && data.spent===true;
  const state = freeze({version:2,equipped,claimed,orders:freeze(orders),spent});
  const level = active ? thresholds.filter(n=>n<=totalXp).length : b.level;
  const xp = totalXp-thresholds[level-1];
  const nextXp = !active ? b.nextXp :
    level===thresholds.length ? 0 : thresholds[level]-thresholds[level-1];
  const gain = level-b.level;
  const weapons = rows(available.map(w=>{
    const rank=ranks[w.id], cost=prices[rank]||null;
    return {...w,rank,cost,equipped:w.id===equipped,
      attack:w.attack+3*(rank-w.rank)+gain+(cursed?8:0),
      canUpgrade:afford(bag,cost)};
  }));
  const weapon = weapons.find(w=>w.equipped);
  const stance = equipRpg(base,equipped==='deathbell'?'broken':equipped);
  const baseStats = rpgView(stance).stats;
  const stats = freeze({...baseStats,
    maxHp:baseStats.maxHp+3*gain+8*Number(bought.has('charm'))-8*Number(cursed),
    maxEnergy:baseStats.maxEnergy+2*gain+6*Number(bought.has('tonic')),
    attack:weapon.attack, vitality:baseStats.vitality+gain, endurance:baseStats.endurance+gain,
    strength:baseStats.strength+gain,dexterity:baseStats.dexterity+gain,
    moon:10+Math.floor((level-1)/2)
  });
  const account = freeze({
    trade,debt,settled,
    attitude:debt ? trade==='steal'?'closed':'waiting' : settled?'reconciled':trade==='barter'?'grateful':'open',
    line:debt ? trade==='steal' ? 'Bà Lựu đã khép sạp. Đền 7 Đồng chuông để bà mở lại.'
      : 'Còn nợ Bà Lựu 4 Đồng chuông. Trả xong mới lấy thêm hàng.'
      : settled ? 'Sổ nợ đã gạch tên. Bà Lựu mở sạp trở lại.'
      : trade==='barter' ? 'Bà Lựu treo chiếc dùi đồng của Chưng bên sạp.' : 'Mỗi món chỉ có một.'
  });
  const offers = active ? Object.entries(market).map(([id,p])=>{
    const coin=p.price-Number(smith), stock=Number(!bought.has(id));
    return {id,name:p.name,description:p.description,stock,
      cost:freeze({coin}),canBuy:!debt && !!stock && bag.coin>=coin};
  }) : [];
  if (debt) offers.unshift({id:'settle',name:trade==='steal'?'Đền chuông':'Trả nợ',
    description:account.line,stock:1,cost:freeze({coin:debt}),canBuy:bag.coin>=debt});
  const merchant = rows(offers);
  const summons = has('mask-mercy') ? rows([{...guardian,charges:spent?0:1}]) : freeze([]);
  const gear = [...b.gear];
  if (cursed) gear.push({id:'mask-shatter',name:'Mặt Vỡ',count:1,rarity:'Sử thi',
    description:'Tăng 8 điểm sức đánh, nhưng giảm 8 máu tối đa. Bóng oan đã theo về Đầm Vọng.'});
  for (const id of bought) if (id!=='resin') gear.push({
    id,name:market[id].name,description:market[id].description,count:1,rarity:'Hiếm'});
  const items = b.items.filter(i=>!own(names,i.id));
  for (const [id,name] of Object.entries(names)) if (bag[id]) items.push({
    id,name,count:bag[id],rarity:'Thường',
    description:id==='coin'?'Đổi hàng với Bà Lựu ở bìa rừng.':'Dùng tại lò rèn.'
  });
  const view = freeze({
    level,xp,nextXp,totalXp,progress:nextXp?xp/nextXp:1,weapon,weapons,gear:rows(gear),
    items:rows(items),materials:freeze(bag),stats,canUpgrade:weapon.canUpgrade,
    cost:weapon.cost,merchant,summons,account
  });
  assets.set(state,{active,base,proof,claimed,view,stance,bought,smith});
  return state;
}

function read(s) {
  const ctx = assets.get(s);
  if (!ctx) throw new TypeError('Call createForestRpg(base, world, save) before reading a forest save');
  return ctx;
}
function revise(s,change) {
  const a = read(s);
  return rebuild(a.base,a.proof,{...s,...change});
}
export function forestRpgView(s) {return read(s).view}
export function forestRpgStats(s) {return read(s).view.stats}
export function equipForestRpg(s,id) {
  const a=read(s);
  if (!a.active || id===s.equipped || !a.view.weapons.some(w=>w.id===id)) return s;
  return revise(s,{equipped:id});
}
export function upgradeForestRpg(s,id=s.equipped) {
  const a=read(s);
  if (!a.active || !a.view.weapons.some(w=>w.id===id && w.canUpgrade)) return s;
  return revise(s,{orders:[...s.orders,'forge:'+id]});
}
export function buyForestRpg(s,id) {
  const a=read(s);
  if (!a.view.merchant.some(p=>p.id===id && p.canBuy)) return s;
  const entry = id==='settle' ? 'settle:'+a.view.account.trade : (a.smith?'ally:':'buy:')+id;
  return revise(s,{orders:[...s.orders,entry]});
}

// A summon is an explicit action, not a passive proc. The field owns its clock,
// positioning and life/stance application. A spent charge survives a reload;
// only a successful shrine rest restores it. No elapsed time is trusted on load.
export function activateForestSummon(s,context={}) {
  const ally=read(s).view.summons[0];
  if (!ally?.charges || context?.armed!==true || context.inCombat!==true || context.alive!==true) {
    return {ok:false,state:s,duration:0,charges:ally?.charges||0,perk:null};
  }
  return {ok:true,state:revise(s,{spent:true}),duration:ally.duration,charges:0,perk:ally.perk};
}
export function restForestRpg(s) {return s.spent ? revise(s,{spent:false}) : s}

export function strikeForestRpg(s,move={}) {
  const a=read(s), v=a.view;
  const {kind,combo,summonSeconds}=move;
  const result = strikeRpg(a.stance,move);
  if (s.equipped==='deathbell') {
    // Reuse the same shrine passives but never inherit the prior weapon art.
    const ward=v.gear.some(g=>g.id==='ward') && kind==='parry';
    const eye=v.gear.some(g=>g.id==='eye') && kind==='finish';
    Object.assign(result,{damageMult:v.weapon.attack/100,poiseMult:1,range:0,
      targets:kind==='heavy'?2:1,heal:ward?4:0,energy:eye?10:0,art:ward?'Phù Hộ Bến':eye?'Mắt Thủy Triều':''});
    if (kind==='cut' && combo===3) Object.assign(result,{poiseMult:2.4,range:1.65,targets:4,art:deathbell.art});
    if (kind==='heavy') Object.assign(result,{energy:14,art:deathbell.art});
  } else {
    result.damageMult*=v.weapon.attack/rpgView(a.stance).weapon.attack;
  }
  if (a.bought.has('strap') && kind==='heavy') {result.energy+=5;result.art||=market.strap.name}
  if (s.spent && Number.isFinite(summonSeconds) && summonSeconds>0 && summonSeconds<=guardian.duration) {
    result.poiseMult*=guardian.perk.poiseMult;
    result.summon=guardian.name;
  }
  return result;
}
