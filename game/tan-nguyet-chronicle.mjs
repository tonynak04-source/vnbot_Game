// Kỷ Nguyên Tàn Nguyệt · campaign rules for the seven-region roadmap.
// This does not render, move a player, award items in an existing build, or
// open any route by itself. The host must supply an actual world observation
// for each accepted rule. An offline save is not a tamper-proof security boundary.
const DAM = 'dam-vong', FOREST = 'rung-chuong-mu', CITY = 'kinh-thanh-tro',
  PEAK = 'thien-son-vo', SEA = 'bien-guong', DEEP = 'dia-cung-vo-danh', COURT = 'nguyet-dai';

function freezeTree(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const v of Object.values(value)) freezeTree(v);
    Object.freeze(value);
  }
  return value;
}

export const REGIONS = freezeTree([
  {id:DAM, name:'Đầm Vọng', chapter:1, arrival:'Bến Đèn', completion:'dam-rite'},
  {id:FOREST, name:'Rừng Chuông Mù', chapter:2, arrival:'Bến Tro', completion:'forest-rite'},
  {id:CITY, name:'Kinh Thành Tro', chapter:3, arrival:'Bậc Thành', completion:'city-writ'},
  {id:PEAK, name:'Thiên Sơn Vỡ', chapter:4, arrival:'Chùa Treo', completion:'peak-water'},
  {id:SEA, name:'Biển Gương', chapter:5, arrival:'Bến Dưới Trời', completion:'sea-sky'},
  {id:DEEP, name:'Địa Cung Vô Danh', chapter:6, arrival:'Giếng Không Đáy', completion:'deep-page', optional:true},
  {id:COURT, name:'Nguyệt Đài', chapter:7, arrival:'Thềm Không Bóng', completion:'completion'},
]);

const gear = {
  'broken':    {name:'Kiếm Gãy', art:'lay-da'},
  'reed':      {name:'Thương Lau', art:'re-song'},
  'vow':       {name:'Kiếm Thệ Ước', art:'hoi-am'},
  'bell':      {name:'Chuông Vỡ', art:'du-chan'},
  'moon':      {name:'Nguyệt Đao Vọng Sinh', art:'trang-tron'},
  'deathbell': {name:'Chuông Táng Thần', art:'van-chung'},
  'ash-spear': {name:'Thương Tro', art:'cam-co'},
  'lime-fan':  {name:'Phiến Vôi', art:'vo-mat'},
  'dragon':    {name:'Liềm Xiềng Long', art:'neo-may'},
  'nameless':  {name:'Kiếm Không Tên', art:'bo-qua-bong'},
  'eclipsed':  {name:'Đoản Kiếm Phản Nguyệt', art:'lan-qua'},
};

const event = (region, kind, subject, title, extra={}) => ({region,kind,subject,title,...extra});
const both = (first, second) => [{event:first}, {event:second}];
const need = (...ids) => ids.map(id=>({event:id}));
const decided = (id, value) => ({event:id,value});

// Do not represent a batch of statistics as one world observation. Each
// row is bound to one thing touched, overcome, said, or witnessed in-world.
const acts = {
  'dam-forge': event(DAM,'interact','forge','Ghé Lò Chênh ở cửa Hang Keng',{optional:true}),
  'dam-leaf': event(DAM,'fight','non','Lấy Ấn Lá từ Nón'),
  'dam-mirror': event(DAM,'fight','ran','Lấy Ấn Gương từ Rằn',{effects:{gear:'reed'}}),
  'dam-gate': event(DAM,'interact','gate','Khảm hai ấn ở Cổng Hồi Nguyệt',
    {needs:both('dam-leaf','dam-mirror')}),
  'dam-sen': event(DAM,'fight','sen','Đối mặt Sen tại Điện Hoa',
    {needs:need('dam-gate'), effects:{gear:'moon', changes:['dam-water-down']}}),
  'dam-stairs': event(DAM,'interact','crypt-entry','Xuống bậc đá Hậu Lăng',{needs:need('dam-sen')}),
  'dam-husk': event(DAM,'fight','husk','Hạ Hộ Chuông',{needs:need('dam-stairs')}),
  'dam-bell': event(DAM,'loot','bell-drop','Nhặt Chuông Tưởng Niệm',{needs:need('dam-husk')}),
  'dam-vow': event(DAM,'choice','memorial','Định đoạt Chuông Tưởng Niệm',{needs:need('dam-bell'), values:{
    'return':{effects:{changes:['ky-bridge-open','bell-rest-open'], awards:['ward']}},
    'keep':{effects:{gear:'bell',changes:['ky-bridge-unopened']}},
  }}),
  'dam-oath': event(DAM,'interact','oath','Giữ lời trước Gương Lời Thề',{needs:need('dam-vow')}),
  'dam-tide': event(DAM,'fight','undertow','Làm lặng Giếng Triều',{needs:need('dam-oath'),effects:{gear:'vow'}}),
  'dam-rite': event(DAM,'interact','moon-rise','Rước trăng ở cuối giếng',{needs:need('dam-tide'), effects:{changes:['forest-route-open']}}),

  // Subject IDs follow chuong-world.mjs, independent of its interior layers.
  'forest-reed-ward': event(FOREST,'fight','reed-guard','Vượt lính gác tán tre'),
  'forest-dew-ward': event(FOREST,'fight','dew-guard','Vượt lính giữ lối giếng'),
  'forest-reed': event(FOREST,'interact','reed','Rung Chuông Gió trên tán tre',{needs:need('forest-reed-ward')}),
  'forest-dew': event(FOREST,'interact','dew','Rung Chuông Sương bên giếng',{needs:need('forest-dew-ward')}),
  'forest-mask-break': event(FOREST,'fight','mask-broken','Đối mặt Nón Khuyết',{needs:both('forest-reed','forest-dew')}),
  'forest-fort-ward': event(FOREST,'fight','dry-post','Vượt bóng lính bỏ đồn',{optional:true}),
  'forest-fort': event(FOREST,'interact','fort','Tìm con diều và chuông ở đồn bỏ ngỏ',
    {needs:need('forest-fort-ward'),optional:true}),
  'forest-listen': event(FOREST,'inspect','listen','Lắng nghe đầu ống tre',{optional:true}),
  'forest-child': event(FOREST,'interact','ghost','Đem diều giấy cho Mầm',
    {needs:both('forest-fort','forest-listen'),optional:true}),
  'forest-hunt': event(FOREST,'fight','bell-hunt','Hạ Thợ Săn Mất Đầu',{optional:true}),
  'forest-smith-pledge': event(FOREST,'choice','ash','Định đoạt bùa giam lò',
    {needs:need('forest-dew'),optional:true,values:{seal:{},give:{}}}),
  'forest-smith-guard': event(FOREST,'fight','jailer','Qua cai ngục dưới giếng',
    {needs:[decided('forest-smith-pledge','seal')],optional:true}),
  'forest-smith-save': event(FOREST,'interact','captive','Tháo xích cho Bác Than',
    {needs:need('forest-smith-guard'),optional:true,effects:{changes:['forest-smith-open']}}),
  'forest-smith-fall': event(FOREST,'fight','anvil-fall','Đối mặt Bác Than trúng lời nguyền',
    {needs:[decided('forest-smith-pledge','give')],optional:true,effects:{changes:['forest-smith-lost']}}),
  'forest-third': event(FOREST,'merchant','leaves','Lấy chuông Bà Lựu giữ',{optional:true,values:{
      'credit':{effects:{changes:['forest-debt']}},
      'barter':{needs:[{any:['forest-hunt','forest-smith-save','forest-smith-fall']}]},
      'steal':{effects:{changes:['forest-merchant-wary']}},
  }}),
  'forest-decree': event(FOREST,'inspect','decree','Mở tờ lệnh có hai ấn trên đường suối',
    {needs:both('forest-reed','forest-dew'),optional:true}),
  'forest-village': event(FOREST,'interact','village','Đối chiếu bia xóm với tờ lệnh đóng cổng',
    {needs:need('forest-decree'),optional:true}),
  'forest-mask': event(FOREST,'choice','mask','Gặp Nón Khuyết bên mộ',
    {needs:[...need('forest-mask-break'),{any:['forest-fort','forest-third','forest-village']}], values:{
      'mercy':{effects:{changes:['forest-summon-non']}},
      'execute':{effects:{gear:'deathbell',changes:['forest-tomb-receptive']}},
      'shatter':{effects:{changes:['dam-haunted']}},
    }}),
  'forest-round': event(FOREST,'inspect','grave-inscription','Nối các lời khai ở Mộ Không Tên',
    {needs:need('forest-fort','forest-child','forest-third','forest-village','forest-mask'),
     optional:true,effects:{changes:['forest-memories-complete']}}),
  'forest-vault': event(FOREST,'interact','vault','Mở mộ dưới lò bằng vành nón',
    {needs:[decided('forest-mask','execute'),{any:['forest-smith-save','forest-smith-fall']}], optional:true,
     effects:{changes:['forest-tomb-open']}}),
  'forest-tomb-ward': event(FOREST,'fight','hollow-below','Vượt Mẹ Đúc Đồng',
    {needs:need('forest-vault'),optional:true,effects:{awards:['hollow-below']}}),
  'forest-mist': event(FOREST,'fight','mist-lord','Đối mặt kẻ mượn tiếng tại Đình Rỗng',{needs:need('forest-mask')}),
  'forest-rite': event(FOREST,'loot','finish','Nhặt mảnh trăng trong mái đình',
    {needs:need('forest-mist'),effects:{changes:['city-road-open']}}),

  'dam-ford-mourner': event(DAM,'fight','ford-curse','Dẹp tiếng oan ở Bến Đèn',
    {needs:[decided('forest-mask','shatter')],optional:true}),
  'dam-field-mourner': event(DAM,'fight','mirror-curse','Đưa Vong Gõ Mõ qua Ruộng Gương',
    {needs:[decided('forest-mask','shatter')],optional:true}),
  'dam-vigil': event(DAM,'interact','ben-den-vigil','Cùng dân bến giải lời nguyền',
    {needs:both('dam-ford-mourner','dam-field-mourner'),optional:true,
     effects:{changes:['dam-haunt-quiet'],remove:['dam-haunted']}}),

  'city-faction':event(CITY,'choice','ash-court','Thề với một phe trước án cũ',{values:{
    'ash':{effects:{changes:['ash-market','ash-stairs']}},
    'lime':{effects:{changes:['lime-market','lime-lift']}},
  }}),
  'city-banner':event(CITY,'interact','fallen-banner','Đưa người giữ cờ tới kho bạc',{needs:[decided('city-faction','ash')]}),
  'city-debt':event(CITY,'merchant','debt-ledger','Đổi vật chứng lấy sổ nợ của phố vôi',{needs:[decided('city-faction','lime')]}),
  'city-general':event(CITY,'fight','faceless-general','Đấu Đại Tướng Vô Diện',{needs:[{any:['city-banner','city-debt']}]}),
  'city-writ':event(CITY,'loot','ridge-writ','Lấy lệnh qua núi ở chân ngai',
    {needs:need('city-general'),effects:{changes:['peak-road-open']}}),
  'city-ash-witness':event(CITY,'interact','ash-survivor','Dẫn người sống sót qua cổng sau',
    {needs:need('city-writ'),optional:true}),
  'city-lime-witness':event(CITY,'inspect','public-debts','Tìm tên người làm chứng trong sổ chợ',
    {needs:need('city-writ'),optional:true}),
  'city-witness':event(CITY,'interact','common-table','Mời hai người kể chuyện bên bàn chung',
    {needs:both('city-ash-witness','city-lime-witness'),optional:true,effects:{changes:['city-shared-kiln']}}),

  'peak-tethers':event(PEAK,'interact','sky-tethers','Neo hai đầu cầu Chùa Treo'),
  'peak-dragon':event(PEAK,'fight','chained-dragon','Đấu Long Vương Bị Xiềng',{needs:need('peak-tethers'),effects:{gear:'dragon'}}),
  'peak-water':event(PEAK,'interact','spring-sluice','Thả nước qua bậc đá xuống biển',
    {needs:need('peak-dragon'),effects:{changes:['sea-path-open']}}),
  'peak-pilgrim':event(PEAK,'interact','cloud-refuge','Đưa người hành hương về am',
    {needs:need('peak-tethers'),optional:true,effects:{changes:['peak-refuge-open']}}),

  'sea-reflection':event(SEA,'fight','still-water-double','Thắng bản sao dưới mặt gương'),
  'sea-sky':event(SEA,'interact','star-map','Đặt lại bản đồ sao trên tàu chìm',
    {needs:need('sea-reflection'),effects:{changes:['moon-stairs-open','dam-canal-open']}}),
  'sea-glass':event(SEA,'loot','unbroken-lotus','Lấy bóng sen nguyên trong lòng tàu',
    {needs:need('sea-reflection'),optional:true,effects:{questItems:['bong-sen']}}),
  'sea-stone':event(SEA,'inspect','blank-headstone','Đọc bia chỉ hiện chữ dưới nước',
    {needs:need('sea-sky'),optional:true,hidden:true,effects:{changes:['deep-path-discovered']}}),
  'dam-memory':event(DAM,'fight','sen-memory','Đưa bóng sen đến ký ức Điện Hoa',
    {needs:both('dam-sen','sea-glass'),optional:true,effects:{changes:['sen-remembered'],consume:['bong-sen']}}),

  'deep-lesson':event(DEEP,'inspect','unscripted-wall','Tìm tên bị xóa trong hốc đá'),
  'deep-warden':event(DEEP,'fight','nameless-warden','Vượt người gác không tên',{needs:need('deep-lesson')}),
  'deep-page':event(DEEP,'loot','first-roster','Lấy trang sổ đầu tiên',
    {needs:need('deep-warden'),effects:{questItems:['trang-so-dau'],gear:'nameless'}}),
  'deep-exit':event(DEEP,'interact','root-door','Đẩy cửa rễ thông với Chùa Treo',
    {needs:need('deep-page'),optional:true,effects:{changes:['peak-deep-connection']}}),

  'court-ward':event(COURT,'fight','stair-warden','Vượt người gác thềm'),
  'court-shadow':event(COURT,'fight','first-shadow','Đối mặt chiếc bóng đầu tiên',{needs:need('court-ward')}),
  'court-king':event(COURT,'fight','nail-king','Đối mặt người giữ đinh',{needs:need('court-shadow')}),
  'end-light':event(COURT,'interact','two-moon-channel','Cùng Sen thắp lửa ở rãnh hai trăng',
    {needs:[...need('court-king','dam-memory','city-witness'), decided('dam-vow','return')], ending:'hai-trang'}),
  'end-release':event(COURT,'interact','last-nail','Đọc tên người chết trước đinh cuối',
    {needs:[...need('court-king','deep-page','dam-vigil'), decided('forest-mask','shatter')], ending:'tra-ten',effects:{consume:['trang-so-dau']}}),
  'end-watch':event(COURT,'interact','empty-seat','Đưa tay giữ đèn ở án trống',
    {needs:need('court-king'),ending:'giu-bac'}),
  'ng-sky-duel':event(SEA,'fight','double-without-lantern','Đấu bản sao không có bóng',
    {minCycle:2,needs:need('sea-reflection'),optional:true,hidden:true,effects:{gear:'eclipsed',changes:['ng-reflection-cleared']}}),
};

const gate = (route, from, to, port, arrival, needs=[], reveal=[]) => (
  {route,from,to,port,arrival,needs,reveal}
);

// These are directed portals, not teleport targets. "arrival" is an authored
// spawn label for the destination; the host validates proximity to each port.
export const CONNECTIONS = freezeTree([
  gate('dam-forest',DAM,FOREST,'forest-entry','Bến Tro',need('dam-rite')),
  gate('forest-dam',FOREST,DAM,'forest-return','Giếng Triều'),
  gate('forest-city',FOREST,CITY,'ash-road','Bậc Thành',need('forest-rite')),
  gate('city-forest',CITY,FOREST,'forest-stairs','Đình Rỗng'),
  gate('city-peak-ash',CITY,PEAK,'red-stairs','Chùa Treo',[...need('city-writ'),decided('city-faction','ash')]),
  gate('city-peak-lime',CITY,PEAK,'white-lift','Chùa Treo',[...need('city-writ'),decided('city-faction','lime')]),
  gate('peak-city-ash',PEAK,CITY,'red-pylon','Cổng Hội Tro',[decided('city-faction','ash')]),
  gate('peak-city-lime',PEAK,CITY,'white-pylon','Giếng Hội Vôi',[decided('city-faction','lime')]),
  gate('peak-sea',PEAK,SEA,'spring-path','Bến Dưới Trời',need('peak-water')),
  gate('sea-peak',SEA,PEAK,'rope-ladder','Bậc Nước Chùa Treo'),
  gate('sea-dam',SEA,DAM,'drained-canal','Bến Đèn',need('sea-sky'),need('sea-sky')),
  gate('dam-sea',DAM,SEA,'canal-well','Tàu Không Buồm',need('sea-sky'),need('sea-sky')),
  gate('sea-deep',SEA,DEEP,'blank-headstone','Giếng Không Đáy',need('sea-stone'),need('sea-stone')),
  gate('deep-sea',DEEP,SEA,'oar-lintel','Bia Không Chữ'),
  gate('deep-peak',DEEP,PEAK,'root-door','Hang Rễ Chùa Treo',need('deep-exit'),need('deep-exit')),
  gate('peak-deep',PEAK,DEEP,'root-stair','Mặt Trong Cửa Rễ',need('deep-exit'),need('deep-exit')),
  gate('sea-court',SEA,COURT,'star-stairs','Thềm Không Bóng',need('sea-sky')),
  gate('court-sea',COURT,SEA,'low-pavilion','Tàu Không Buồm'),
]);

const FINAL = freezeTree({
  'hai-trang':{
    title:'Hai vầng trăng', cinematic:'hai-trang', keepsake:'giuong-guong-hai-vang',
    world:['moon-paired','sen-tends-ferry','city-shared-kiln'],
  },
  'tra-ten':{
    title:'Trả lại tên', cinematic:'tra-ten', keepsake:'deo-ten-nguoi-tho',
    world:['one-moon','bells-silent','ferry-unbound'],
  },
  'giu-bac':{
    title:'Người giữ bấc', cinematic:'giu-bac', keepsake:'bac-den-an-trong',
    world:['moon-shuttered','ferry-guarded','chung-seat-marked'],
  },
});
freezeTree(acts);
freezeTree(gear);

const routeBy = new Map(CONNECTIONS.map(r=>[r.route,r]));
const regionBy = new Map(REGIONS.map(r=>[r.id,r]));
const ID = /^[a-zA-Z0-9_-]{1,80}$(?![\s\S])/;
const PROOF = /^[a-zA-Z0-9_.:=+-]{1,512}$(?![\s\S])/;
const maxReceipts = 2400, maxSaveBytes = 3000000;
const own = (x,k)=>Object.hasOwn(x,k);
const error = (code, missing)=> freezeTree(missing ? {ok:false,code,missing} : {ok:false,code});
const has = (s,id)=>s.facts.has(id);
const testCondition = (s,r)=>r.any
  ? r.any.some(id=>has(s,id))
  : has(s,r.event) && (r.value === undefined || s.facts.get(r.event) === r.value);
const unmet = (s,r=[])=>r.filter(t=>!testCondition(s,t)).map(t=>t.any ? t.any.join('|') : t.event);

function initial(keepsakes=[],armory=new Map()) {
  const inventory = new Map(armory);
  if (!inventory.has('broken')) inventory.set('broken', 0);
  return {
    cycle:1, region:DAM, arrival:'Bến Đèn', visited:new Set([DAM]),
    facts:new Map(), armory:inventory, keyItems:new Set(), awards:new Set(), keepsakes:new Set(keepsakes),
    ending:'', history:[], ids:new Set(), marks:new Set(),
  };
}

function copy(s) {
  return {
    ...s, history:[...s.history], ids:new Set(s.ids), visited:new Set(s.visited),
    facts:new Map(s.facts), armory:new Map(s.armory), keyItems:new Set(s.keyItems),
    awards:new Set(s.awards), keepsakes:new Set(s.keepsakes), marks:new Set(s.marks),
  };
}

function routeStatus(s,r) {
  if (unmet(s,r.reveal).length) return null;
  const missing = unmet(s,r.needs);
  return { route:r.route, from:r.from, to:r.to, port:r.port, arrival:r.arrival,
    open:missing.length === 0, missing };
}

function checkAction(s,requested,run) {
  if (!requested || typeof requested !== 'object' || typeof requested.event !== 'string') return error('intent');
  const id = requested.event, value = requested.value ?? '';
  if (typeof value !== 'string' || value.length > 80) return error('intent');
  let kind, subject, rank=0;
  if (id === 'cross') {
    const r=routeBy.get(value);
    if (!r || r.from!==s.region) return error('wrong-crossing');
    if (!routeStatus(s,r)) return error('unseen-crossing');
    const missing = unmet(s,r.needs);
    if (missing.length) return error('route-locked',missing);
    kind='crossing';subject=r.port;
  } else if (id === 'ng-plus') {
    if (s.region!==DAM) return error('wrong-region');
    if (value!=='' || !s.ending) return error('no-ending');
    kind='confirm';subject='journal-bench';
  } else if (id === 'temper') {
    if (s.ending) return error('ended');
    if (s.region!==DAM || !has(s,'dam-forge')) return error('forge-unavailable');
    if (!s.armory.has(value)) return error('weapon-absent');
    rank = s.armory.get(value)+1;
    if (rank>10) return error('rank-limit');
    kind='forge';subject='forge';
  } else {
    if (!own(acts,id)) return error('intent');
    const e=acts[id];
    if (s.ending) return error('ended');
    if (s.region!==e.region) return error('wrong-region');
    if (s.facts.has(id)) return error('already-done');
    if (e.minCycle && s.cycle<e.minCycle) return error('first-journey');
    if (e.values ? !own(e.values,value) : value!=='') return error('choice');
    const missing=unmet(s,[...(e.needs||[]), ...(e.values?.[value]?.needs||[])]);
    if (missing.length) return error('missing',missing);
    kind=e.kind;subject=e.subject;
  }
  return freezeTree({ok:true, expected:{
    run, cycle:s.cycle, step:s.history.length+1, previous:s.history.at(-1)?.id || '',
    region:s.region, event:id, value, kind, subject, rank,
  }});
}

function putEffects(s,defs,unlocks) {
  if (!defs) return;
  for (const k of defs.consume || []) s.keyItems.delete(k);
  for (const k of defs.questItems || []) s.keyItems.add(k);
  for (const k of defs.remove || []) s.marks.delete(k);
  for (const k of defs.changes || []) {s.marks.add(k);unlocks.push({type:'world',id:k});}
  for (const k of defs.awards || []) {s.awards.add(k);unlocks.push({type:'award',id:k});}
  if (defs.gear && !s.armory.has(defs.gear)) {
    s.armory.set(defs.gear,0);unlocks.push({type:'gear',id:defs.gear});
  }
}

function effect(s,r) {
  const unlocks=[];
  const {event:id,value} = r;
  if (id === 'cross') {
    const g=routeBy.get(value);
    s.region=g.to;s.arrival=g.arrival;s.visited.add(g.to);
    unlocks.push({type:'arrival',region:g.to,at:g.arrival});
  } else if (id === 'ng-plus') {
    const next = initial(s.keepsakes,s.armory);
    // The original ledger and consumed receipt IDs remain for lineage.
    // Nothing from one cycle can be submitted using its proof in a new cycle.
    const {history,ids,cycle}=s;
    Object.assign(s,next,{history,ids,cycle:cycle+1});
    unlocks.push({type:'new-journey',cycle:s.cycle});
  } else if (id==='temper') {
    s.armory.set(value,r.rank);
    unlocks.push({type:'tempered',id:value,rank:r.rank});
  } else {
    const e=acts[id];
    s.facts.set(id,value);
    putEffects(s,e.effects,unlocks);putEffects(s,e.values?.[value]?.effects,unlocks);
    if (id==='city-banner') putEffects(s,{gear:'ash-spear'},unlocks);
    if (id==='city-debt') putEffects(s,{gear:'lime-fan'},unlocks);
    if (e.ending) {
      s.ending=e.ending;
      const f=FINAL[s.ending];
      if (!s.keepsakes.has(f.keepsake)) {
        s.keepsakes.add(f.keepsake);unlocks.push({type:'keepsake',id:f.keepsake});
      }
      for (const id of f.world) s.marks.add(id);
      unlocks.push({type:'cinematic',id:f.cinematic});
    }
  }
  s.ids.add(r.id);s.history.push(r);
  return freezeTree(unlocks);
}

function publicState(s,run) {
  return freezeTree({
    run, cycle:s.cycle, step:s.history.length, region:s.region,
    arrival:s.arrival, visited:[...s.visited], keys:[...s.keyItems], world:[...s.marks],
    weapons:[...s.armory].map(([id,rank])=>({id,rank,art:gear[id].art,name:gear[id].name})),
    keepsakes:[...s.keepsakes], awards:[...s.awards], decisions:{
      bell:s.facts.get('dam-vow')||'', non:s.facts.get('forest-mask')||'',
      merchant:s.facts.get('forest-third')||'', smith:s.facts.get('forest-smith-pledge')||'',
      faction:s.facts.get('city-faction')||'',
    },
    ending:s.ending ? {id:s.ending,title:FINAL[s.ending].title} : null,
    completed:REGIONS.filter(r=> r.completion==='completion'? !!s.ending : has(s,r.completion)).map(r=>r.id),
  });
}

// The verifier must be supplied by the host. It must bind the proof to the
// ENTIRE expected receipt, including run, prior ID and step. For example, a
// registry kept by the combat host can verify a one-shot witness id recorded
// when HP actually hit zero. The host must be able to re-verify historical
// observations on restore. Client-generated IDs alone are not observations.
export function createChronicle({run,verifyReceipt}={}) {
  if (typeof run!=='string' || !ID.test(run)) throw new TypeError('A chronicle run ID is required');
  if (typeof verifyReceipt!=='function') throw new TypeError('A world-receipt verifier is required');
  const states=new WeakMap();
  let head=null, evaluating=false;
  function publish(s) {
    const view=publicState(s,run);
    states.set(view,s);
    head=view;
    return view;
  }
  const begin=()=>head || publish(initial());
  function proposal(state,intent) {
    const s=states.get(state);
    return s ? checkAction(s,intent,run) : error('unknown-state');
  }
  function receive(s,input,clone) {
    if (!input || typeof input!=='object' || !own(input,'id') || !own(input,'proof') ||
        typeof input.id!=='string' || !ID.test(input.id) ||
        typeof input.proof!=='string' || !PROOF.test(input.proof)) return error('receipt');
    if (s.history.length>=maxReceipts) return error('receipt-limit');
    if (s.ids.has(input.id)) return error('duplicate-receipt');
    const p=checkAction(s,input,run);
    if (!p.ok) return p;
    for (const [key,value] of Object.entries(p.expected)) {
      if (!own(input,key) || input[key]!==value) return error('receipt-binding');
    }
    const canonical=freezeTree({...p.expected,id:input.id,proof:input.proof});
    // Accept only a synchronous, explicit true, never reported flags or a
    // success-looking object. Exceptions/async verification fail closed.
    try {
      if (verifyReceipt(canonical)!==true) return error('world-proof');
    } catch { return error('world-proof'); }
    const next=clone ? copy(s) : s;
    const effects=effect(next,canonical);
    return {ok:true,next,effects};
  }
  function record(state,input) {
    if (evaluating) return error('busy');
    const s=states.get(state);
    if (!s) return error('unknown-state');
    if (state!==head) return error('stale-state');
    evaluating=true;
    try {
      const r=receive(s,input,true);
      return r.ok ? freezeTree({ok:true,state:publish(r.next),effects:r.effects}) : r;
    } finally {evaluating=false;}
  }
  function routes(state) {
    const s=states.get(state);
    return s ? freezeTree(CONNECTIONS.filter(r=>r.from===s.region).map(r=>routeStatus(s,r)).filter(Boolean)) : null;
  }
  function journal(state) {
    const s=states.get(state);
    if (!s) return null;
    return freezeTree(Object.entries(acts)
      .filter(([,e])=> e.region===s.region && !e.ending && (e.minCycle||1)<=s.cycle)
      .flatMap(([id,e])=>{
        const done=has(s,id), missing=unmet(s,e.needs);
        if (missing.length || (s.ending || e.hidden) && !done) return [];
        return [{id,title:e.title,optional:!!e.optional,done}];
      }));
  }
  function pack(state) {
    const s=states.get(state);
    return s ? freezeTree({version:1,run,receipts:[...s.history]}) : null;
  }
  function restore(payload) {
    if (evaluating) return error('busy');
    let saved=payload;
    if (typeof payload==='string') {
      if (payload.length>maxSaveBytes || new TextEncoder().encode(payload).byteLength>maxSaveBytes) return error('save-size');
      try { saved=JSON.parse(payload); } catch {return error('save-format');}
    }
    if (!saved || saved.version!==1 || saved.run!==run ||
        !Array.isArray(saved.receipts) || saved.receipts.length>maxReceipts) return error('save-format');
    const replay=initial();
    evaluating=true;
    try {
      for (const input of saved.receipts) {
        const r=receive(replay,input,false);
        if (!r.ok) return freezeTree({ok:false,code:r.code,step:replay.history.length+1});
      }
      // Restoring state emits no cinematic, loot, sound or payment side effects.
      return freezeTree({ok:true,state:publish(replay),effects:[]});
    } finally {evaluating=false;}
  }
  return Object.freeze({begin,proposal,record,routes,journal,pack,restore});
}
