// Reforged • deterministic offline progression. Store receipts, never a mutable
// XP/loot total. A reload derives the same bag and replays only affordable work.
// This guards against malformed saves and repeated events; it is not anti-cheat.
const freeze = Object.freeze;
const arms = {
  broken: {
    name:'Kiếm Gãy', rarity:'Thường', art:'Lấy Đà', base:100,
    description:'Kết liễu kẻ vỡ thế để hồi 16 thể lực.'
  },
  reed: {
    name:'Thương Lau', rarity:'Hiếm', art:'Rẽ Sóng', base:96,
    description:'Đâm xa hơn 1,15 m. Đòn nặng xuyên hai địch, hồi 8 thể lực.'
  },
  moon: {
    name:'Nguyệt Đao Vọng Sinh', rarity:'Sử thi', art:'Trăng Tròn', base:101,
    description:'Nhát nhẹ thứ ba quét ba địch, hồi 10 thể lực và tăng sát thương.'
  },
  bell: {
    name:'Chuông Vỡ', rarity:'Huyền thoại', art:'Dư Chấn', base:94,
    description:'Đòn nặng lan rộng, đánh tối đa ba địch và phá thế mạnh hơn 60%.'
  },
  vow: {
    name:'Kiếm Thệ Ước', rarity:'Huyền thoại', art:'Hồi Âm', base:99,
    description:'Đỡ chuẩn hồi 7 máu. Kết liễu hồi 8 máu.'
  }
};
const relics = {
  leaf:{name:'Ấn Lá', rarity:'Hiếm', description:'Tăng 3 máu tối đa.'},
  mirror:{name:'Ấn Gương', rarity:'Hiếm', description:'Tăng 2 thể lực tối đa.'},
  light:{name:'Bấc Đèn Bến', rarity:'Hiếm', description:'Giảm 2% sát thương nhận vào.'},
  ward:{name:'Phù Hộ Bến', rarity:'Sử thi', description:'Giảm 4% sát thương nhận vào và hồi 4 máu khi đỡ chuẩn.'},
  eye:{name:'Mắt Thủy Triều', rarity:'Thần thoại', description:'Kết liễu hồi thêm 10 thể lực.'}
};
const drop = (xp,ore=0,ember=0,needs=[],weapon='',gear='') => ({xp,ore,ember,needs,weapon,gear});
// Keep prerequisite rows before dependents. There is one reward per landmark,
// including monsters that can respawn. Both branches have the same forge budget.
const drops = {
  willow:drop(15,1), bramble:drop(15,1), reed:drop(15,1), pool:drop(15,1),
  non:drop(65,1,1,[],'','leaf'), ran:drop(65,3,1,[],'reed','mirror'),
  'ore-cache':drop(10,2,0,['non']),
  lamp1:drop(6), lamp2:drop(6), lamp3:drop(6), jar:drop(8),
  lit:drop(36,2,0,['lamp1','lamp2','lamp3'],'','light'),
  shortcut:drop(34,2,0,['jar']),
  gate:drop(14,0,0,['non','ran']),
  sen:drop(120,4,1,['non','ran'],'moon'),
  mire:drop(15,1,0,['sen']), 'echo-guard':drop(15,1,0,['sen']),
  husk:drop(75,3,0,['sen']),
  'memorial-return':drop(45,1,0,['husk'],'','ward'),
  'memorial-keep':drop(45,1,0,['husk'],'bell'),
  'crypt-chime':drop(30,3,0,['sen']),
  'mirror-oath':drop(60,3,1,['husk']),
  undertow:drop(160,6,1,['mirror-oath'],'vow'),
  'crypt-clear':drop(30,4,0,['undertow'],'','eye')
};
const events = Object.keys(drops);
const choices = ['memorial-return','memorial-keep'];
const weapons = Object.keys(arms);
const costs = [2,2,3,3,4,4,5,5,6,6].map((ore,i)=>freeze({
  ore,ember:i===9 ? 2 : [3,5,7].includes(i) ? 1 : 0
}));
const thresholds = [0,40,100,180,275,375,500,650,820];
const cache = new WeakMap();
const list = (v,n) => Array.isArray(v) ? v.slice(0,n) : [];
const owns = (obj,key) => typeof key==='string' && Object.hasOwn(obj,key);
const affordable = (bag,price) => !!price && bag.ore>=price.ore && bag.ember>=price.ember;

export function rewardText(id) {
  if (!owns(drops,id)) return '';
  const d = drops[id];
  return [d.xp+' XP', d.ore && d.ore+' Quặng trăng', d.ember && d.ember+' Tàn lửa',
    d.weapon && arms[d.weapon].name, d.gear && relics[d.gear].name].filter(Boolean).join(' · ');
}

function deriveStats(level,gear,id,rank) {
  const has = key=>Number(gear.includes(key));
  const vitality = 10+level-1+has('leaf');
  const endurance = 10+level-1+has('mirror');
  const strength = 10+level-1;
  const dexterity = 10+level-1+(id==='reed'?2:0);
  const moon = 10+Math.floor((level-1)/2);
  const resistance = 10+2*has('light')+4*has('ward');
  return freeze({
    vitality,endurance,strength,dexterity,moon,resistance,
    maxHp:100+3*(vitality-10), maxEnergy:100+2*(endurance-10),
    attack:arms[id].base+3*rank+(id==='reed'?dexterity:strength)-10,
    defense:(resistance-10)/100
  });
}
const item = (id,name,description,count=1,rarity='Thường')=>freeze({id,name,description,count,rarity});

export function createRpg(saved) {
  if (cache.has(saved)) return saved;
  const input = saved?.version===1 ? saved : {};
  // Rebuild in dependency order even if the JSON was reordered. For conflicting
  // memorial choices keep the first one only; never grant both sets of equipment.
  const offered = new Set(list(input.claimed,events.length*2));
  const choice = [...offered].find(id=>choices.includes(id));
  const claimed = [], forge = [], gearIds = [], ranks = {broken:0};
  const materials = {ore:0,ember:0};
  let totalXp = 0;
  for (const id of events) {
    if (!offered.has(id)) continue;
    const d = drops[id];
    if (!d.needs.every(key=>claimed.includes(key))) continue;
    if (choices.includes(id) && choice!==id) continue;
    if (id==='mirror-oath' && !claimed.includes(choice)) continue;
    claimed.push(id);
    totalXp+=d.xp;
    materials.ore+=d.ore;
    materials.ember+=d.ember;
    if (d.weapon) ranks[d.weapon]=0;
    if (d.gear) gearIds.push(d.gear);
  }
  for (const id of list(input.forge,weapons.length*costs.length)) {
    if (!owns(ranks,id)) continue;
    const price = costs[ranks[id]];
    if (!affordable(materials,price)) continue;
    materials.ore-=price.ore;
    materials.ember-=price.ember;
    ranks[id]++;
    forge.push(id);
  }
  const equipped = owns(ranks,input.equipped) ? input.equipped : 'broken';
  const state = freeze({version:1,claimed:freeze(claimed),forge:freeze(forge),equipped});
  const level = thresholds.filter(t=>totalXp>=t).length;
  const xp = totalXp-thresholds[level-1];
  const nextXp = level<thresholds.length ? thresholds[level]-thresholds[level-1] : 0;
  const stats = deriveStats(level,gearIds,equipped,ranks[equipped]);
  const arsenal = weapons.filter(id=>owns(ranks,id)).map(id=>{
    const rank = ranks[id], cost = costs[rank] || null;
    const {name,description,rarity,art} = arms[id];
    const attack = deriveStats(level,gearIds,id,rank).attack;
    return freeze({id,name,description,rarity,art,rank,attack,cost,
      canUpgrade:affordable(materials,cost),equipped:id===equipped});
  });
  const weapon = arsenal.find(w=>w.equipped);
  const gear = gearIds.map(id=>freeze({id,...relics[id],count:1}));
  const items = [];
  if (materials.ore) items.push(item('ore','Quặng trăng','Rèn vũ khí tại lò.',materials.ore));
  if (materials.ember) items.push(item('ember','Tàn lửa','Dùng để rèn các bậc +4, +6, +8 và +10.',materials.ember,'Hiếm'));
  if (claimed.includes('jar')&&!claimed.includes('shortcut')) items.push(item('jar','Vò men của Đốm','Mang về Bến Đèn.'));
  if (!claimed.includes('lit')) {
    const count = ['lamp1','lamp2','lamp3'].filter(key=>claimed.includes(key)).length;
    if (count) items.push(item('lamps','Đèn thất lạc','Trao cả ba đèn cho Áo Dài.',count));
  }
  cache.set(state,freeze({level,xp,nextXp,totalXp,progress:nextXp ? xp/nextXp : 1,stats,
    weapon,weapons:freeze(arsenal),gear:freeze(gear),items:freeze(items),
    materials:freeze(materials),canUpgrade:weapon.canUpgrade,cost:weapon.cost}));
  return state;
}

export function rpgView(state) {return cache.get(createRpg(state))}
export function rpgStats(state) {return rpgView(state).stats}

export function rewardRpg(state,id) {
  const s = createRpg(state);
  if (!owns(drops,id) || s.claimed.includes(id)) return s;
  const result = createRpg({...s,claimed:[...s.claimed,id]});
  return result.claimed.includes(id) ? result : s;
}
export function equipRpg(state,id) {
  const s = createRpg(state);
  if (id===s.equipped || !rpgView(s).weapons.some(w=>w.id===id)) return s;
  return createRpg({...s,equipped:id});
}
export function upgradeRpg(state,id) {
  const s = createRpg(state);
  if (id===undefined) id=s.equipped;
  if (!rpgView(s).weapons.some(w=>w.id===id && w.canUpgrade)) return s;
  return createRpg({...s,forge:[...s.forge,id]});
}

// Call only after the outer Expedition profile has been sanitized. This is
// idempotent on rest/reload, including a partially migrated V2 checkpoint.
export function migrateRpg(profile) {
  let s = createRpg(profile?.rpg);
  for (const id of list(profile?.seals,2)) if (id==='non'||id==='ran') s=rewardRpg(s,id);
  for (const id of list(profile?.lanterns,3)) if (['lamp1','lamp2','lamp3'].includes(id)) s=rewardRpg(s,id);
  for (const id of ['jar','lit','shortcut','gate']) if (profile?.[id]===true) s=rewardRpg(s,id);
  if (profile?.win===true && profile?.seen===true && s.claimed.includes('gate')) s=rewardRpg(s,'sen');
  return s;
}

// range is additive, damageMult includes the equipped weapon's attack. Apply
// energy/heal only once on contact, not per target or when starting a swing.
export function strikeRpg(state,{kind,combo=0}={}) {
  const v = rpgView(state), id = v.weapon.id;
  const heavy = kind==='heavy', finish = kind==='finish', parry = kind==='parry';
  const cut = kind==='cut';
  const effect = {damageMult:v.stats.attack/100,poiseMult:1,heal:0,energy:0,
    range:0,targets:heavy?2:1,art:''};
  const proc = fields=>Object.assign(effect,{art:v.weapon.art},fields);
  if (id==='broken' && finish) proc({energy:16});
  if (id==='reed' && (cut||heavy)) {
    effect.range=1.15;
    if (heavy) proc({energy:8,targets:2});
  }
  if (id==='moon' && cut && combo===3) {
    proc({damageMult:effect.damageMult*(1.30+(v.stats.moon-10)*.02),range:.95,targets:3,energy:10});
  }
  if (id==='bell' && heavy) proc({range:1.25,targets:3,poiseMult:1.6});
  if (id==='vow' && (parry||finish)) proc({heal:parry?7:8});
  for (const g of v.gear) {
    if (g.id==='ward' && parry) {effect.heal+=4; effect.art ||= g.name}
    if (g.id==='eye' && finish) {effect.energy+=10; effect.art ||= g.name}
  }
  return effect;
}
