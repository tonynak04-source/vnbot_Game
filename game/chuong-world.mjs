// Rừng Chuông Mù • world rules, geometry and story. No three.js or storage.
// The campaign owns player transforms, enemies and combat. It applies the
// returned state and warp together; it must never save free-form coordinates.
// Scene, collider, minimap and interactions share these same active footprints.
const forest='forest', canopy='canopy', well='well';
const height={forest:0,canopy:5.4,well:-7.2};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const near=(a,b,r)=>a && b && dist(a,b)<=r;
const past=(s,id)=>s.fallen.includes(id);
const twin=s=>s.reed && s.dew;
const archive=s=>s.fort && s.child && s.barter && s.village;
const gate=s=>past(s,'mask-broken');
const tookSmith=s=>s.rescue || past(s,'anvil-fall');
const clapper=s=>past(s,'bell-hunt') || tookSmith(s);
const choice=(id,label)=>({id,label});
export const chuongBounds={minX:-49,maxX:51,minZ:-23,maxZ:83};
export const chuongEntrance={id:'forest-entry',kind:'forest-entry',name:'Sang Rừng Chuông Mù',x:-48.35,z:-50.6};
export const chuongReturn={realm:'crypt',x:-48.35,z:-50.6,dir:2.4};
export const chuongSpawn={layer:forest,x:0,z:72,dir:Math.PI};
const stone=(layer,x,z,r,name,needs='')=>({layer,x,z,r,name,needs});
export const chuongRooms={
  ford:stone(forest,0,68,11.1,'Bến Tro'),
  fork:stone(forest,0,48,7.1,'Cổng Hai Tiếng'),
  root:stone(forest,-24,40,7.65,'Gốc Trăm Năm','west'),
  fort:stone(forest,-39,24,7.25,'Đồn Bỏ Ngỏ','west'),
  wellhead:stone(forest,25,41,9.25,'Giếng Không Dây','east'),
  den:stone(forest,40,55,7.25,'Hang Đom Đóm','den'),
  grave:stone(forest,0,18,9.55,'Mộ Không Tên','twin'),
  training:stone(forest,-39,51,6.42,'Sân Tập Sau Rào','yard'),
  barrow:stone(forest,-20,0,6.14,'Mộ Không Bóng','mound'),
  temple:stone(forest,0,-8,11.35,'Đình Rỗng','north'),
  foot:stone(canopy,-24,40,4.85,'Thang Mây'),
  crown:stone(canopy,-24,19,4.85,'Đầu Ngọn Tre'),
  watch:stone(canopy,-40,9,6.55,'Tháp Cờ Rách'),
  aviary:stone(canopy,-9,9,7,'Chòi Đón Gió'),
  descent:stone(well,25,44.6,5.45,'Bậc Giếng'),
  censer:stone(well,11,33,6.75,'Khám Tro'),
  cell:stone(well,15,13,8.95,'Lò Chôn Sống','pledged'),
  tomb:stone(well,-8,6,9.6,'Mộ Người Đúc Nón','vault'),
};
const path=(id,layer,points,w,style,needs='')=>({id,layer,points,w,style,needs});
export const chuongRoutes=[
  path('entry',forest,[[0,69],[.5,58],[0,48]],2.9,'stone'),
  path('west',forest,[[0,48],[-8,46],[-14,48],[-19,44],[-24,40]],2.25,'reed','west'),
  path('bastion',forest,[[-24,43],[-32,42],[-37,36],[-40,32],[-39,24]],2.1,'ruin','west'),
  path('east',forest,[[0,48],[9,45],[16,46],[21,44],[25,45]],2.35,'water','east'),
  path('fireflies',forest,[[28,46],[33,48],[36,54],[40,55]],1.83,'secret','den'),
  path('ridge',forest,[[-24,40],[-20,32],[-26,26],[-21,15],[-12,13],[-6,19],[0,18]],2.12,'reed','westRidge'),
  path('creek',forest,[[21,41],[23,29],[18,27],[15,16],[8,13],[0,18]],2.23,'water','eastRidge'),
  path('guyline',forest,[[0,48],[0,18]],1.62,'shortcut','rope'),
  path('quiet',forest,[[-30,41],[-34,46],[-39,51]],1.83,'secret','yard'),
  path('shadows',forest,[[-4,14],[-9,8],[-16,5],[-20,0]],1.81,'secret','mound'),
  path('funeral',forest,[[0,18],[0,-8]],2.55,'bridge','north'),
  // Deck dimensions match chuong-art's bridge exactly. Rounded caps end
  // inside the platforms; no phantom walkway at either end.
  path('ropes',canopy,[[-24,36],[-24,23]],1.25,'canopy'),
  path('branchWest',canopy,[[-24,19],[-30,18],[-34,12],[-40,9]],1.84,'reed'),
  path('branch',canopy,[[-24,19],[-17,17],[-14,12],[-9,9]],1.7,'reed'),
  path('tunnel',well,[[25,44.6],[21,40],[14,39],[11,33]],2.16,'stone'),
  path('flue',well,[[11,33],[10,26],[15,22],[15,13]],2.09,'forge','pledged'),
  path('grave-stair',well,[[15,13],[7,9],[-1,9],[-8,6]],2.1,'undercroft','vault'),
];
export const chuongProps=[
  {kind:'canopy',layer:forest,x:0,z:48,light:'west'},
  {kind:'tree',layer:forest,x:-28,z:40,light:'reed'},
  {kind:'well',layer:forest,x:25,z:41,light:'dew'},
  {kind:'forge',layer:forest,x:-7,z:68,light:'rescue'},
  {kind:'bridge',layer:canopy,x:-24,z:29.5,span:13,light:'reed'},
];
// Props and walkable ground share model-space, including solid roots, forge
// apron and well lip. Authored stones need to be drawn as well as collided.
export const chuongSolids={
  forest:[[-2.35,48,.61],[2.35,48,.61],[-28,40,2.48],[25,41,2.866],[-7,66.5,1.38],
    [-4.65,68,.42],[-9.35,68,.42],[7.2,70,.92],[5.5,50,.64],[-42,22,1.02],[-36.2,27,.71],
    [-22,44.5,.77],[30,38,1.16],[43.4,57,.91],[-5.7,15.5,1.26],[5.1,21,1.02],
    [-6.9,-5,1.48],[6.9,-11,1.48]],
  canopy:[[-27,40,1.65],[-26.3,17.1,.51],[-5.9,10.7,.73]],
  well:[[27.4,42.9,.85],[11.9,30.2,1.13],[11.8,9.6,1.04],[18.5,12.7,.84],[-11.4,10.5,1.28]],
};
const mark=(id,kind,layer,x,z,name,needs='',dir=0)=>({id,kind,layer,x,z,name,needs,dir});
export const chuongActors=[
  mark('leaves','merchant',forest,5,67,'Bà Lựu','',-.85),
  mark('coal','smith',forest,-7,69,'Bác Than','rescue'),
  mark('ghost','child',forest,41,55,'Mầm, đứa trẻ đợi gió','den',-1),
  mark('ferry','boatman',forest,-4,22,'Chú Sáu kéo đò','twin',1.55),
  mark('mask','warden',forest,3.1,16,'Nón Khuyết','kneeling',-1),
  mark('ash','acolyte',well,9,32,'Sứ giả Hội Tro','',1.02),
  mark('wounded','soldier',canopy,-37,10,'Người bị thương','wounded'),
  mark('sleeper','keeper',forest,-20,0,'Người không bóng','mound'),
  mark('dealer','merchant',forest,-4.5,63,'Người bán đồng rỗng','exposed'),
  mark('captive','smith',well,14,10,'Bác Than bị xích','prison'),
];
export const chuongFindings=[
  mark('return','back',forest,0,75,'Trở lại Giếng Triều'),
  mark('lamp','rest',forest,0,64.5,'Đèn Bến Tro'),
  mark('fork','bell',forest,0,48,'Đổi tiếng chuông'),
  mark('tracks','listen',forest,-21,40,'Dấu dép đi ngược trăng','tracks'),
  mark('trail','listen',forest,-35,38.5,'Lật bẹ tre khô','trail'),
  mark('spars','rest',forest,-41,48,'Nghỉ ở sân tập','spar'),
  mark('moth','lantern',forest,2,60.5,'Treo đèn mồi','bait1'),
  mark('coat','flare',forest,-3,51,'Khoác áo rơm lên hình nhân','bait2'),
  mark('shadow','door',forest,-5,13,'Xếp bóng tre quanh mộ','shadow'),
  mark('balance','tuning',forest,7.5,64,'Cân thử đồng ở chợ','stall'),
  mark('weight','resin',well,14,36.5,'Quả cân khắc vảy cá'),
  mark('hammock','rest',canopy,-22.3,42,'Võng dưới mái lá'),
  mark('climb','ascend',forest,-24,40,'Leo lên tán tre','west'),
  mark('fort','bell',forest,-41,20,'Chuông người bỏ đồn','west'),
  mark('listen','listen',forest,29.5,46.5,'Nghe tiếng thở trong ống tre','east'),
  mark('dew','bell',forest,25,35.5,'Chuông Sương','east'),
  mark('sink','descend',forest,25,44.7,'Thả gàu xuống giếng','east'),
  mark('decree','memory',forest,23,29,'Thư niêm sáp đỏ','eastRidge'),
  mark('tail','flare',forest,-36.5,22,'Về tháp cờ','hoist'),
  mark('fireflies','lantern',forest,37,57,'Hứng đom đóm vào ống tre','flame'),
  mark('village','memory',forest,4,23,'Bia xóm đóng cổng','twin'),
  mark('rest-north','rest',forest,-3.5,16,'Đèn Mộ Không Tên','lamp'),
  mark('summon','summon',forest,0,8,'Mời Nón Khuyết hộ chiến','mercy'),
  mark('finish','epilogue',forest,0,-15.8,'Nhặt mảnh trăng trong mái đình','cleared'),
  mark('down','descend',canopy,-24,40,'Xuống Gốc Trăm Năm'),
  mark('braid','resin',canopy,-22.2,19,'Tháo dây buộc cầu dự phòng'),
  mark('watch','flare',canopy,-41,7,'Dựng lại cờ đồn'),
  mark('reed','bell',canopy,-8,6.5,'Chuông Gió'),
  mark('lift','ascend',well,25,44.7,'Kéo gàu lên Giếng Không Dây'),
  mark('shaft','lantern',well,20,13,'Ống khói tắt lửa','pledged'),
  mark('vault','door',well,8.5,13,'Cửa gắn vành nón bằng đồng','pledged'),
];
const foe=(id,kind,layer,x,z,hp,name,needs='',role='mob')=>({
  id,kind,layer,x,z,hp,name,needs,role,
});
export const chuongFighters=[
  foe('root-cutter','spirit',forest,-14,48,77,'Kẻ chặt gốc','west'),
  foe('swordsman','ran',forest,-39,51,170,'Hồn lính tập trận','yard','elite'),
  foe('dry-post','non',forest,-39,24,183,'Lính giữ đồn không đầu','west','elite'),
  foe('watchman','spirit',canopy,-39,9,141,'Bóng kéo cờ'),
  foe('reed-guard','ran',canopy,-10,10,197,'Lính gác tán tre','','elite'),
  foe('dew-guard','non',forest,22,35,193,'Lính canh chuông sương','east','elite'),
  foe('bell-hunt','ran',forest,1,45.4,243,'Thợ Săn Mất Đầu','hunting','hunt'),
  foe('mask-broken','non',forest,0,18,304,'Nón Khuyết, anh cả Vệ Rừng','twin','warden'),
  foe('jailer','spirit',well,14,15,128,'Than canh lò','prison'),
  foe('anvil-fall','husk',well,15,14,304,'Bác Than, Thợ Rèn Trúng Lời Nguyền','tainted','smith'),
  foe('hollow-below','undertow',well,-8,6,479,'Mẹ Đúc Đồng','vault','secret'),
  foe('mist-lord','undertow',forest,0,-9,538,'Mẫu Chuông, Kẻ Mượn Tiếng','north','lord'),
];
// These V1 placements only become candidates for the host on an actual
// return trip to Đầm Vọng. They are not decorative quest log side effects.
const haunted=[
  foe('ford-curse','spirit','surface',-2.8,61.8,106,'Tiếng oan ở Bến Đèn'),
  foe('mirror-curse','ran','surface',24,46.5,155,'Vong gõ mõ bên Ruộng Gương'),
];
export const chuongHaunt=s=>s?.mask==='shatter'?haunted.map(e=>({...e})):[];
export function canEnterChuong(q) {
  return !!q && q.win===true && q.cryptCleared===true && q.oath===true &&
    q.cryptEntered===true && q.senFallen===true && ['return','keep'].includes(q.vow) &&
    Array.isArray(q.bosses) && ['husk','undertow'].every(id=>q.bosses.includes(id));
}
const checks={
  west:s=>s.tone==='west', east:s=>s.tone==='east',
  tracks:s=>s.tone==='west'&&s.night&&!s.trail,
  trail:s=>s.tone==='west'&&s.night&&s.trail===1,
  yard:s=>s.tone==='west'&&!s.night&&s.trail===2,
  spar:s=>s.tone==='west'&&!s.night&&past(s,'swordsman'),
  wounded:s=>!s.patient,
  shadow:s=>!!s.mask&&archive(s)&&!s.mound,
  mound:s=>s.mound&&s.night,
  bait1:s=>s.night&&!s.lure,
  bait2:s=>s.night&&s.lure===1,
  hunting:s=>s.night&&s.lure===2,
  stall:s=>s.weight&&!s.exposed,exposed:s=>s.exposed,
  hoist:s=>s.tone==='west'&&s.flag,
  flame:s=>s.tone==='east'&&s.child&&!s.embers,
  den:s=>s.tone==='east'&&s.heard,
  westRidge:s=>s.tone==='west'&&twin(s),eastRidge:s=>s.tone==='east'&&twin(s),
  twin,north:s=>!!s.mask,rope:s=>twin(s)&&s.rope==='bridge',lamp:s=>s.rope==='light',
  rescue:s=>s.rescue, night:s=>s.night, reed:s=>s.reed, dew:s=>s.dew,
  pledged:s=>!!s.pledge,prison:s=>s.pledge==='seal'&&!s.rescue,
  tainted:s=>s.pledge==='give',
  vault:s=>s.mask==='execute'&&tookSmith(s)&&s.vault,
  kneeling:s=>gate(s)&&!s.mask,mercy:s=>s.mask==='mercy'&&!past(s,'mist-lord'),
  cleared:s=>past(s,'mist-lord')&&!s.win,
};
const allows=(key,s)=>!key || (Object.hasOwn(checks,key)&&checks[key](s));
export function activeChuongRoute(item,s) {
  if(!s?.available||item.layer!==s.layer)return false;
  if(item.layer===canopy&&s.tone!=='west')return false;
  if(item.layer===well&&(s.tone!=='east'||!s.dew))return false;
  return allows(item.needs,s);
}
const seal=s=>Object.freeze({...s,fallen:Object.freeze([...s.fallen])});
function clean(profile,raw) {
  const available=canEnterChuong(profile);
  const p=available && raw?.version===1?raw:{};
  const killed=id=>Array.isArray(p.fallen)&&p.fallen.includes(id);
  const tone=p.tone==='east'?'east':'west';
  const reed=killed('reed-guard')&&p.reed===true, dew=killed('dew-guard')&&p.dew===true;
  const both=reed&&dew;
  const pledge=dew&&['give','seal'].includes(p.pledge)?p.pledge:'';
  const rescue=pledge==='seal'&&killed('jailer')&&p.rescue===true;
  const smithDead=pledge==='give'&&killed('anvil-fall');
  const heard=p.heard===true, fort=killed('dry-post')&&p.fort===true;
  const child=fort&&heard&&p.child===true;
  const offer=p.trade??(p.barter===true?'barter':'');
  const trade=['credit','steal'].includes(offer)?offer:offer==='barter'&&(killed('bell-hunt')||rescue||smithDead)?'barter':'';
  const barter=!!trade;
  const decree=both&&p.decree===true, village=decree&&p.village===true;
  const braid=p.braid===true,flag=fort&&killed('watchman')&&p.flag===true;
  const embers=child&&p.embers===true,chimney=embers&&(rescue||smithDead)&&p.chimney===true;
  const knee=both&&killed('mask-broken');
  const mask=knee&&(fort||barter||village)&&['mercy','execute','shatter'].includes(p.mask)?p.mask:'';
  const vault=mask==='execute'&&(rescue||smithDead)&&p.vault===true;
  const rope=both&&braid&&['bridge','light'].includes(p.rope)?p.rope:'';
  const layer=p.layer===canopy&&tone==='west'?canopy:p.layer===well&&tone==='east'&&dew?well:forest;
  const trail=[1,2].includes(p.trail)?p.trail:0;
  const lure=killed('bell-hunt')?2:[1,2].includes(p.lure)?p.lure:0;
  const patient=killed('watchman')&&(p.patient==='safe'||p.patient==='carry'&&layer===canopy)?p.patient:'';
  const weight=dew&&p.weight===true,exposed=weight&&p.exposed===true;
  const mound=!!mask&&child&&village&&barter&&p.mound===true,shade=mound&&p.shade===true;
  const done=!!mask&&killed('mist-lord');
  const fallen=chuongFighters.filter(e=>{
    if(!killed(e.id))return false;
    switch(e.id) {
      case 'swordsman':return trail===2;
      case 'mask-broken':return knee;
      case 'jailer':return pledge==='seal';
      case 'anvil-fall':return smithDead;
      case 'hollow-below':return vault;
      case 'mist-lord':return done;
      default:return true;
    }
  }).map(e=>e.id);
  return seal({version:1,available,layer,tone,night:p.night===true,fallen,reed,dew,heard,
    fort,child,decree,village,barter,trade,braid,flag,embers,chimney,pledge,rescue,mask,vault,rope,win:done&&p.win===true,
    trail,lure,patient,weight,exposed,mound,shade,
    checkpoint:patient==='safe'&&p.checkpoint==='hammock'?'hammock':rope==='light'&&p.checkpoint==='grave'?'grave':'ford'});
}
// Use the normalized V1 profile, not an untrusted "access" flag in the save.
export function createChuong(profile,saved=profile?.chuong) {return clean(profile,saved)}
const patch=(s,fields)=>seal({...s,...fields});
const fail=(state,reason)=>({ok:false,state,reason,events:[]});
const success=(state,events=[],warp=null)=>({ok:true,state,events,warp});
const travel=(state,layer,x,z,dir=Math.PI)=>success(patch(state,{layer}),[{kind:'cross-layer',layer}],{layer,x,z,dir});
export function enterChuong(profile,p,saved=profile?.chuong) {
  const s=createChuong(profile,saved);
  if(!s.available || (p?.realm && p.realm!=='crypt') || !near(p,chuongEntrance,2.65))
    return fail(s,'Hãy rước trăng về ở Giếng Triều trước.');
  return success(patch(s,{layer:forest,patient:s.patient==='carry'?'':s.patient}),[{kind:'cross-realm',realm:forest}],{...chuongSpawn});
}
export function chuongRespawn(s) {
  if(!s?.available)return fail(s,'Rừng chưa mở.');
  if(s.checkpoint==='hammock'&&s.patient==='safe')
    return travel(patch(s,{tone:'west'}),canopy,-22.3,42);
  const pos=s.checkpoint==='grave'&&s.rope==='light'?{layer:forest,x:-3.5,z:16,dir:Math.PI}:chuongSpawn;
  return success(patch(s,{layer:forest,patient:s.patient==='carry'?'':s.patient}),[{kind:'restored'}],{...pos});
}

// Canonical one-shot proof order for forest-rpg; no gold or duplicate item
// counts in this snapshot. This module never consumes ledger state.
export function chuongRewards(s) {
  if(!s?.available)return [];
  return [s.reed&&'reed-tone',s.dew&&'dew-tone',past(s,'bell-hunt')&&'bell-hunt',
    s.rescue&&'anvil-rescue',past(s,'anvil-fall')&&'anvil-fall',
    gate(s)&&'mask-broken',archive(s)&&'memories-complete',s.mask&&'mask-'+s.mask,
    past(s,'hollow-below')&&'hollow-below',past(s,'mist-lord')&&'mist-lord'].filter(Boolean);
}
const scenes=new WeakMap();
const segments=e=>e.points.slice(1).map(([x1,z1],i)=>{
  const [x,z]=e.points[i],dx=x1-x,dz=z1-z;
  return {x,z,dx,dz,inv:1/(dx*dx+dz*dz),w:e.w};
});
const footprints=new Map(chuongRoutes.map(r=>[r,segments(r)]));
function visibleMark(item,s) {
  if(!activeChuongRoute(item,s))return false;
  switch(item.id) {
    case 'fort':case 'weight':case 'braid':case 'decree':case 'village':case 'reed':case 'dew':case 'vault':return !s[item.id];
    case 'listen':return !s.heard;
    case 'ash':return !s.pledge;
    default:return true;
  }
}
// Scene is a read-only view, not live mutable combatants. Instantiate enemy
// records by copying definitions; keep moving enemies in the host.
export function chuongScene(s) {
  if(scenes.has(s))return scenes.get(s);
  const active=item=>activeChuongRoute(item,s);
  const rooms=Object.fromEntries(Object.entries(chuongRooms).filter(([,r])=>active(r)));
  const routes=chuongRoutes.filter(active);
  const actors=chuongActors.filter(a=>visibleMark(a,s));
  const findings=chuongFindings.filter(a=>visibleMark(a,s));
  const fighters=chuongFighters.filter(a=>active(a)&&!past(s,a.id));
  const props=chuongProps.filter(active).map(item=>({...item,active:allows(item.light,s),
      left:s.tone==='west',right:s.tone==='east',
      // 'bridge' is authored above its origin rather than on it.
      y:item.kind==='bridge'?0:height[item.layer]}));
  const solids=s?.available?chuongSolids[s.layer]||[]:[];
  const markers=[...actors,...findings];
  const scene={rooms,routes,actors,findings,markers,fighters,solids,props,layer:s?.layer,
    y:height[s?.layer]??0,night:!!s?.night,areas:Object.values(rooms),lines:routes.flatMap(r=>footprints.get(r))};
  if(s && typeof s==='object' && Object.isFrozen(s))scenes.set(s,scene);
  return scene;
}
function surface(x,z,scene) {
  let d=Infinity;
  for(const a of scene.areas) {
    const u=x-a.x,v=z-a.z;
    d=Math.min(d,Math.sqrt(u*u+v*v)-a.r);
  }
  for(const a of scene.lines) {
    const u=x-a.x,v=z-a.z,t=Math.max(0,Math.min(1,(u*a.dx+v*a.dz)*a.inv));
    const dx=u-t*a.dx,dz=v-t*a.dz;
    d=Math.min(d,Math.sqrt(dx*dx+dz*dz)-a.w);
  }
  return d;
}
export const chuongLand=(x,z,s)=>surface(x,z,chuongScene(s));
export const chuongHeightAt=(x,z,s)=>height[s?.layer]??0;
function clearance(x,z,scene) {
  let room=-.23-surface(x,z,scene);
  if(room<0)return room;
  for(const [u,v,r] of scene.solids)room=Math.min(room,Math.sqrt((u-x)**2+(v-z)**2)-r-.32);
  return room;
}
export function chuongWalk(x,z,s) {
  return Number.isFinite(x)&&Number.isFinite(z)&&clearance(x,z,chuongScene(s))>=0;
}
// A segment may be longer than the gap between routes on a dropped frame.
// Signed clearance is 1-Lipschitz; advancing by at most that clearance never
// crosses a wall. Very small steps handle sliding along a tangent.
function passage(x,z,dx,dz,scene) {
  const span=Math.hypot(dx,dz);
  if(clearance(x+dx,z+dz,scene)<0)return false;
  if(span===0)return true;
  for(const [u,v,r] of scene.solids) {
    const t=Math.max(0,Math.min(1,((u-x)*dx+(v-z)*dz)/(span*span)));
    if((x+dx*t-u)**2+(z+dz*t-v)**2<(r+.32)**2)return false;
  }
  for(let d=0;d<span;) {
    const m=-.23-surface(x+d/span*dx,z+d/span*dz,scene);
    if(m<0)return false;
    d+=Math.max(.003,m);
  }
  return true;
}
export function moveChuong(p,dx,dz,s) {
  if(!p||!Number.isFinite(dx)||!Number.isFinite(dz)||!chuongWalk(p.x,p.z,s)||
      (p.layer&&p.layer!==s.layer))return false;
  // Bound corrupt input to avoid hanging on a huge number of subdivisions.
  const span=Math.hypot(dx,dz);
  if(span===0||span>200)return false;
  const n=Math.ceil(span/.27),ax=dx/n,az=dz/n,scene=chuongScene(s);
  const sx=p.x,sz=p.z;
  for(let i=0;i<n;i++) {
    if(passage(p.x,p.z,ax,az,scene)){p.x+=ax;p.z+=az;continue}
    let moved=false;
    if(ax&&passage(p.x,p.z,ax,0,scene)){p.x+=ax;moved=true}
    if(az&&passage(p.x,p.z,0,az,scene)){p.z+=az;moved=true}
    if(!moved)break;
  }
  return p.x!==sx||p.z!==sz;
}
export function chuongRoomAt(p,s) {
  let best=Infinity,room=null;
  for(const a of chuongScene(s).areas){
    const d=dist(p,a)-a.r;
    if(d<best){best=d;room=a}
  }
  return room;
}
const validPlayer=(p,s)=>p&&(!p.layer||p.layer===s.layer)&&chuongWalk(p.x,p.z,s);
function reachable(p,s,item) {
  return near(item,p,2.66)&&passage(p.x,p.z,item.x-p.x,item.z-p.z,chuongScene(s));
}
export function nearestChuong(p,s) {
  if(!validPlayer(p,s))return null;
  let best=null;
  for(const item of chuongScene(s).markers) {
    if((!best||dist(item,p)<dist(best,p))&&reachable(p,s,item))best=item;
  }
  return best;
}

export function chuongDefeat(s,p,enemy) {
  const f=chuongScene(s).fighters.find(e=>e.id===enemy?.id);
  // An enemy must have actually fallen in the current layer and close to the
  // player. Disallow stale fight messages from a different world or branch.
  if(!f || enemy.hp!==0 || !validPlayer(p,s) || !validPlayer(enemy,s) ||
      dist(f,enemy)>14.5 || dist(p,enemy)>9.25)return fail(s,'Trận đánh không còn ở đây.');
  const next=patch(s,{fallen:chuongFighters.map(e=>e.id).filter(id=>past(s,id)||id===f.id)});
  const events=[{kind:'faint',id:f.id,name:f.name}];
  if(f.id==='mask-broken')events.push({kind:'dialogue',speaker:'Nón Khuyết',lines:[
    'Em ta đã để ngươi qua Hang Keng. Ta không được phép rời mộ.',
    'Nghe đi. Trong ngực ta còn một tiếng. Tìm một người làm chứng rồi hẵng phán xét.']});
  if(f.id==='bell-hunt')events.push({kind:'collect',id:'clapper',name:'Dùi đồng của Thợ Săn'});
  return success(next,events);
}

export function chuongInteract(s,p,id,decision='',engaged=false) {
  const item=chuongScene(s).markers.find(a=>a.id===id);
  if(!item||!validPlayer(p,s)||!reachable(p,s,item))return fail(s,'Hãy đến gần dấu sáng.');
  if(engaged)return fail(s,'Tách khỏi trận đánh trước.');
  const deny=reason=>fail(s,reason);
  const say=(...lines)=>success(s,[{kind:'dialogue',speaker:item.name,lines}]);
  const ask=(title,lines,options)=>success(s,[{kind:'choice',id,title,lines,options:options.map(a=>choice(...a))}]);
  const change=(fields,kind,name)=>success(patch(s,fields),[{kind,id,name}]);
  if(s.patient==='carry'&&(id==='watch'||id==='down'))
    return deny('Đưa người bị thương qua cầu treo, tới võng cạnh chân thang trước.');
  switch(id) {
    case 'moth':return change({lure:1},'reveal','Thứ đang đuổi theo ánh sáng cần một cái bóng. Đến hình nhân trước cổng.');
    case 'coat':return change({lure:2},'reveal','Bóng rơm đã cử động. Thợ Săn ở phía bên kia cổng.');
    case 'tracks':return change({trail:1},'reveal','Mũi dép quay về phía bến nhưng gót lại dẫn tới đồn tây.');
    case 'trail':return change({trail:2},'reveal','Sau rào tre có sân tập. Chỉ nhìn thấy đường vào khi trời sáng.');
    case 'spars':return change({night:false},'rest',item.name);
    case 'weight':return change({weight:true},'collect','Quả cân ở đáy giếng khắc hai vảy cá. Đem đến chiếc cân phía đông chợ.');
    case 'balance':
      if(!decision)return ask('Cân đồng',['Cùng một khuôn, cùng một vạch cân. Đĩa bên phải cao hơn một đốt tay.'],
        [['left','Lô bên trái bị rút lõi'],['right','Lô bên phải bị rút lõi']]);
      if(decision!=='right')return deny('Lô đồng rỗng phải nhẹ hơn. Xem đĩa nào nâng lên.');
      return change({exposed:true},'reveal','Kẻ bán đồng rỗng đã bỏ chạy sang mé chợ phía tây.');
    case 'dealer':return say('Đồng đã bị rút lõi từ trước khi vào chợ. Hội Tro dạy ta làm thế.',
      'Bóng cái cây trong mộ không nằm dưới gốc. Hãy chụm ba ngọn tre vào giữa.');
    case 'shadow':
      if(!s.night)return deny('Chờ trăng lên tại đèn Bến Tro.');
      if(!decision)return ask('Ba vệt sáng trong mộ',['Ba ngọn tre không có bóng, trừ nơi chúng chạm nhau.'],
        [['together','Xếp ngọn chụm vào nhau'],['apart','Bẻ ngọn về ba hướng']]);
      if(decision!=='together')return deny('Bóng vẫn rời nhau.');
      return change({mound:true},'reveal','Một lối mòn đổ bóng về tây bắc. Người dưới mộ chỉ chờ trong đêm.');
    case 'sleeper':
      if(s.shade)return say('Đừng sợ. Một ngày nào đó, chúng ta cũng sẽ được nghe nhắc tên.');
      return change({shade:true},'memory','Người dưới mộ tháo nón. Trên đầu là vết khâu của một mảnh trăng.');
    case 'wounded':
      if(!past(s,'watchman'))return deny('Dẹp bóng kéo cờ để cõng người lính về võng.');
      return change({patient:'carry'},'rescue','Cõng người lính qua cầu tới võng ở đầu thang. Đừng gõ Chuông Gió.');
    case 'hammock':
      if(s.patient==='safe')return change({checkpoint:'hammock'},'rest',item.name);
      if(!s.patient)return say('Mái lá còn ấm. Chủ võng đi gác tháp cờ ở ngọn tre tây bắc.');
      return change({patient:'safe',checkpoint:'hammock'},'rescue','Người lính đã thở đều. Võng trở thành chỗ nghỉ.');
    case 'return':
      return success(s,[{kind:'cross-realm',realm:'crypt'}],{...chuongReturn});
    case 'lamp':
      if(!decision)return ask('Đèn Bến Tro',['Ban đêm, có người săn bóng mình ngay dưới Cổng Hai Tiếng.'],
        [['rest','Nghỉ cho hồi sức'],['wait',s.night?'Đợi đến sáng':'Đợi đến đêm']]);
      if(decision!=='wait'&&decision!=='rest')return deny('Chọn lúc nghỉ.');
      return change({checkpoint:'ford',night:decision==='wait'?!s.night:s.night},'rest',item.name);
    case 'rest-north':
      return change({checkpoint:'grave'},'rest',item.name);
    case 'fork':
      return change({tone:s.tone==='west'?'east':'west'},'ring',
        s.tone==='west'?'Đường tây chìm · qua Giếng Không Dây phía đông':'Nước rút về đông · leo tán tre phía tây');
    case 'climb':return travel(s,canopy,-24,39);
    case 'down':return travel(s,forest,-23.2,41.2,1.1);
    case 'reed':
      if(!past(s,'reed-guard'))return deny('Lính gác còn nắm dây Chuông Gió.');
      if(s.patient==='carry')return change({patient:''},'alarm','Chuông đánh thức lính gác. Người bị thương đã trốn về tháp cờ.');
      return change({reed:true},'ring',s.dew?'Hai chuông cộng hưởng · đã có đường lên mộ':'Chuông Gió đáp · về cổng đổi sang đường đông');
    case 'dew':
      if(!past(s,'dew-guard'))return deny('Hãy gỡ khiên của lính canh trước.');
      return change({dew:true},'ring',s.reed?'Hai chuông cộng hưởng · đường lên mộ và gàu giếng đã hạ':'Chuông Sương đáp · gàu giếng đã hạ');
    case 'listen':
      return change({heard:true},'reveal','Bên kia vách tre, một đứa trẻ đang đếm đom đóm.');
    case 'fort':
      if(!past(s,'dry-post'))return deny('Người lính không đầu vẫn gác đồn.');
      return change({fort:true},'memory','“Tôi bỏ đồn để đi tìm con.” · Nhặt con diều giấy và cờ đồn bên chuông.');
    case 'ghost':
      if(s.child)return say('Con diều đã bay qua ngọn tre rồi. Cha có nhìn thấy con không?');
      if(!s.fort)return say('Chú ơi, trong đồn phía tây có con diều giấy. Cha con còn giữ nó chứ?');
      if(!decision)return ask('Mầm ôm chiếc chuông',[
        'Tiếng sói cạnh cửa hang chợt lặng. Trên cánh diều có nửa câu ru: “Gió ơi đừng động dây chuông…”'],
        [['silence','“Để cha qua bến.” Buộc diều vào dây.'],['ring','Gõ chuông để gọi cha']]);
      if(decision==='ring')return say('Tiếng sói át cả tiếng chuông. Mầm co mình trong bóng tối. Hãy thử câu ru trên diều.');
      if(decision!=='silence')return deny('Con diều giấy vẫn còn trên tay.');
      return change({child:true},'memory','Một con diều bay lên. Mầm trao chuông mà không làm nó kêu.');
    case 'leaves': {
      const lines={
        barter:'Hai đứa ấy có tìm được nhau không?',
        steal:'Dấu tay ngươi còn trên hộp. Chuyện cũ muốn tính thế nào, cứ mở sổ.',
        credit:'Ta vẫn giữ tên người đã mua chịu. Cứ mở sổ để xem lại.',
      };
      if(!decision)return ask('Bà Lựu',[
        lines[s.trade]||'Ta giữ chuông của người chết. Dùi đồng đổi được chuông. Bí quá thì ghi nợ.'],
        s.barter?[['shop','Xem hàng và sổ nợ']]:[['shop','Mua hàng'],['barter','Đổi dùi đồng lấy chuông'],
          ['credit','Mua chịu · nợ 4 đồng'],['steal','Cướp chuông · chợ đóng đến khi đền 7 đồng']]);
      if(decision==='shop')return success(s,[{kind:'shop',id}]);
      if(!['credit','steal','barter'].includes(decision)||s.barter)return deny('Không còn chuông để đổi.');
      if(decision==='barter'&&!clapper(s))return deny('Thiếu dùi đồng. Tìm Thợ Săn ban đêm hoặc xuống đáy giếng.');
      return change({barter:true,trade:decision},'memory',decision==='credit'?'Bà ghi tên con nợ lên sổ. Mặt sau chuông là giá một chuyến đò.':
        decision==='steal'?'Bà kéo sập cửa hàng. Một đồng tiền đò rơi khỏi vành chuông.':
        '“Một đồng tiền đò. Họ bảo chỉ thiếu một chỗ.” Bà Lựu trả lại tiền lẻ.');
    }
    case 'decree':
      return change({decree:true},'memory','Tờ lệnh trên đường suối có hai ấn. Thử đọc chúng ở bia cạnh mộ.');
    case 'village':
      if(!s.decree)return say('Sáp đỏ còn dính trên bia. Tờ lệnh bị gió cuốn về con suối phía đông.');
      if(!decision)return ask('Đọc lại lệnh đóng cổng',[
        '“Gió thổi lần đầu thì đóng cổng. Sương xuống lần sau, đừng mở. Dẫu là tiếng người nhà.”',
        'Hai dây chuông cùng vắt qua tấm bia.'],
        [['wind-dew','Gió, rồi Sương'],['dew-wind','Sương, rồi Gió']]);
      if(decision!=='wind-dew')return deny('Tấm bia không đáp. Đọc lại thứ tự trong lệnh cách ly.');
      return change({village:true},'memory','Sau cổng không có dịch bệnh. Cả xóm đã bị bỏ lại vì một tờ lệnh giả.');
    case 'braid':
      return change({braid:true},'collect','Dây mây bện chặt. Có thể dùng để kéo đò hoặc giữ đèn.');
    case 'ferry':
      if(!s.braid)return say('Chú hết dây rồi. Bên kia cầu trên tán tre có một cuộn dây mây dự phòng.');
      if(s.rope)return say(s.rope==='bridge'?'Dây đã căng từ mộ về cổng. Chẳng còn dây để treo đèn.':'Giữ được lửa ở mộ rồi. Muốn về bến, cứ theo lối cũ.');
      if(!decision)return ask('Chỉ còn một sợi dây',[
        'Dùng làm cầu thì về bến nhanh. Treo đèn thì lúc ngã, con có thể tỉnh lại ngay cạnh mộ.'],
        [['bridge','Buộc cầu thẳng về cổng'],['light','Treo đèn, giữ chỗ nghỉ']]);
      if(!['bridge','light'].includes(decision))return deny('Dây vẫn còn nguyên.');
      return change({rope:decision},'choice-made',decision==='bridge'?'Cầu Chỉ nối thẳng về Cổng Hai Tiếng':'Đèn nghỉ bật phía tây mộ');
    case 'watch':
      if(s.flag)return travel(s,forest,-37.7,22,0);
      if(!s.fort)return say('Cột cờ còn nguyên dây, nhưng lá cờ đã rơi xuống đồn bên dưới.');
      if(!past(s,'watchman'))return deny('Cái bóng dưới chân cột đang kéo cờ xuống.');
      return change({flag:true},'reveal','Cờ bay. Lính đồn kéo thang từ tháp xuống, chạm cờ để đi.');
    case 'tail':return travel(s,canopy,-41,8,Math.PI);
    case 'fireflies':
      if(!s.night)return deny('Mầm bảo đom đóm chỉ đáp xuống hang lúc đêm. Đợi tại đèn Bến Tro.');
      return change({embers:true},'collect','Đom đóm tìm chỗ nào tối nhất. Chỗ nào sâu hơn giếng?');
    case 'shaft':
      if(s.chimney)return travel(s,forest,-5.4,71,1.85);
      if(!tookSmith(s))return deny('Búa lò còn rung, khói phủ kín lối.');
      if(!s.embers)return say('Từng vệt sáng bám vào muội than. Chúng giống đom đóm ở cái hang phía đông.');
      return change({chimney:true},'reveal','Đom đóm men vách lò, vẽ ra lối về Bến Tro. Chạm lần nữa để đi.');
    case 'sink':
      if(!s.dew)return deny('Gàu không dây. Gióng Chuông Sương ở bờ bắc giếng.');
      return travel(s,well,25,43.5);
    case 'lift':return travel(s,forest,25,45.6,0);
    case 'ash':
      if(!decision)return ask('Một chuông không có bóng',[
        '“Chủ lò đã bán tiếng mình cho Hội Tro. Trao chuông, ta mở cửa cho ngươi.”',
        'Sau song sắt có tiếng búa gõ: “Đừng trả cho chúng.”'],
        [['seal','Bịt chuông bằng tro nguội'],['give','Trao chuông cho Hội Tro']]);
      if(!['seal','give'].includes(decision))return deny('Chiếc chuông vẫn nằm trên giá.');
      return change({pledge:decision},'choice-made',decision==='seal'?'Xích lò mở. Còn một cai ngục.':'Lửa lò hóa đen. Có tiếng búa kéo trên đá.');
    case 'captive':
      if(!past(s,'jailer'))return deny('Cai ngục vẫn còn giữ chìa.');
      return change({rescue:true},'rescue','Bác Than trao dùi đồng. Lò ở Bến Tro lại đỏ lửa.');
    case 'coal':return success(s,[{kind:'forge',id}]);
    case 'mask':
      if(!s.fort&&!s.village&&!s.barter)return say('Chỗ này có năm ngôi mộ. Chỉ một ngôi có xác.',
        'Tìm một người làm chứng. Đọc lệnh cách ly cạnh mộ, qua đồn phía tây hoặc hỏi bà Lựu ở bến.');
      if(!decision)return ask('Tiếng Chuông Của Người Chết',[
        'Nón Khuyết tự gỡ tấm che ngực. Chiếc chuông thứ năm đập như quả tim.',
        s.village?'Lệnh giả đã giữ cả xóm sau cổng.' : s.fort?'Người lính rời đồn tìm con. Vì lệnh cách ly, hai cha con đã không bao giờ gặp lại.':'Tiền mua đò đã trả đủ. Lệnh cách ly khiến người ta bỏ lại một xóm.',
        '“Ta là kẻ viết lệnh. Ta không nghĩ có người làm theo.”'],
        [['mercy','Tha, gọi Nón hộ chiến. Hồn còn vướng lại.'],['execute','Xử trảm, lấy Chuông Táng Thần và mở mộ dưới giếng.'],
         ['shatter','Đập chuông giải oan. Lời nguyền theo về Đầm Vọng.']]);
      if(!['mercy','execute','shatter'].includes(decision))return deny('Nón Khuyết vẫn đang đợi.');
      return change({mask:decision},'judgement',decision==='mercy'?'Dấu gọi Nón đã hiện ở đầu cầu':
        decision==='execute'?'Chuông Táng Thần · cửa mộ dưới lò nhận vành nón':'Năm linh hồn được thả. Hai vong đã sang Đầm Vọng.');
    case 'summon':return say('Khi giao chiến, nhấn T để gọi Nón Khuyết. Nghỉ ở đèn để gọi lại.');
    case 'vault':
      if(s.mask!=='execute')return deny('Dấu tròn khuyết nửa vành. Cửa chỉ nhận nón của người đã chết.');
      if(!tookSmith(s))return deny('Xích cửa còn dính với lò nung.');
      return change({vault:true},'reveal','Vành nón khớp vào cửa. Dưới đá, đồng bắt đầu sôi.');
    case 'finish':return change({win:true},'chapter-win','Rừng Chuông Mù đã yên tiếng');
    default:return deny('Dấu đã phai.');
  }
}

export function chuongHint(s) {
  if(!s?.available)return 'Làm lễ cuối Giếng Triều để tìm đường vào rừng.';
  if(s.win)return 'Rừng yên tiếng. Đường về Giếng Triều ở phía nam Bến Tro.';
  if(s.layer===well)return 'Tuyến chính ở trên mặt đất. Đến gàu nước phía đông nam để trở lên.';
  if(s.layer===canopy) {
    if(s.patient==='carry')return 'Cõng người lính về võng phía nam cầu. Đừng gõ chuông.';
    if(s.reed)return 'Xuống thang phía nam cầu treo để về gốc tre.';
    return past(s,'reed-guard')?'Gióng Chuông Gió ở Chòi Đón Gió.':'Qua cầu treo, rẽ phải hạ lính gác Chòi Đón Gió.';
  }
  if(s.tone==='east'&&!s.dew)return past(s,'dew-guard')?'Gióng Chuông Sương ở bờ bắc giếng.':'Hạ lính canh ở bờ bắc Giếng Không Dây.';
  if(s.tone==='west'&&!s.reed)return 'Đi lối tây. Leo thang lên tán tre cạnh Gốc Trăm Năm.';
  if(!twin(s))return 'Đổi nhịp ở Cổng Hai Tiếng để sang lối '+(s.tone==='west'?'đông.':'tây.');
  if(!gate(s))return 'Theo đường vòng phía bắc tới Mộ Không Tên. Khuất phục Nón Khuyết.';
  if(!s.mask) {
    if(s.fort||s.village||s.barter)return 'Đến gặp Nón Khuyết cạnh mộ. Chọn số phận người giữ chuông.';
    if(s.decree)return 'Đem lệnh cách ly đến bia phía đông nam Mộ Không Tên.';
    return 'Tìm một chứng cứ: đồn tây, bà Lựu ở bến hoặc thư đỏ trên đường suối đông.';
  }
  return past(s,'mist-lord')?'Nhặt mảnh trăng phía bắc Đình Rỗng.':'Qua cầu phía bắc Mộ Không Tên. Đánh bại Mẫu Chuông.';
}

export function chuongQuests(s) {
  if(!s?.available)return [];
  const main=chuongHint(s);
  const log=(id,title,category,done,objective,reward,visible=true,started=true)=>{
    const status=done?'done':!visible?'hidden':started?'active':'open';
    return status==='hidden'?{id,title:'Chưa khám phá',category,status,objective:'',reward:''}
      :{id,title,category,status,objective:done?reward:objective,reward};
  };
  const echoes=[s.fort,s.child,s.barter,s.village,gate(s)].filter(Boolean).length;
  const missing=!s.fort?'Lấy cờ và diều ở đồn tây.':!s.child?'Nghe ống tre cạnh giếng, đưa diều cho Mầm.':
    !s.barter?'Tìm chuông bà Lựu.':!s.village?s.decree?'Đọc bia cách ly cạnh mộ.':'Tìm tờ lệnh phía bắc giếng.':'Gặp Nón ở mộ.';
  const hunt=past(s,'bell-hunt'), smith=tookSmith(s);
  return [
    log('tones','Rừng đi bằng tai','Chính',twin(s),main,'Hai lối lên mộ mở theo nhịp chuông.'),
    log('sentence','Tiếng chuông của người chết','Chính',!!s.mask,
      gate(s)?main:'Khuất phục Nón Khuyết. Một lời chứng là đủ để phán xét.',
      s.mask==='mercy'?'Nhấn T trong trận để gọi Nón. Các hồn còn vướng lại.':s.mask==='execute'?'Chuông Táng Thần và cửa mộ giếng.':
      s.mask==='shatter'?'Năm hồn được thả. Đầm Vọng mang lời nguyền.':'Quyết định số phận Nón và mở đường vào đình.',twin(s)),
    log('lord','Mẫu Chuông','Chính',s.win,main,'Lấy mảnh trăng trên mái đình.',!!s.mask),
    log('hunt','Mồi cho thợ săn','Phụ',hunt,!s.night?'Đợi đêm tại đèn Bến Tro.':s.lure===0?'Treo đèn mồi trên đường ra cổng.':
      s.lure===1?'Cho hình nhân ở chân cổng mặc áo rơm.':'Đánh Thợ Săn sau cổng.','Lấy dùi đồng. Kẻ đi săn không trở lại.',true,s.night||s.lure>0),
    log('market','Đèn chợ tắt','Phụ',s.barter,clapper(s)?'Đổi dùi tại gánh bà Lựu.':'Đổi dùi, ghi nợ hoặc cướp chuông ở Bến Tro.',
      s.trade==='credit'?'Ghi nợ 4 đồng. Xem sổ để trả.':s.trade==='steal'?'Cướp chuông. Bà ghi giá đền 7 đồng.':
      'Tiếng của người cuối cùng trên đò.',true,clapper(s)),
    log('forge-well','Giếng cạn','Phụ',smith,!s.dew?'Đánh Chuông Sương ở mé bắc giếng.':!s.pledge?'Xuống giếng, tìm Hội Tro ở Khám Tro.':
      s.pledge==='give'?'Đối mặt Bác Than ở lò.':past(s,'jailer')?'Tháo xích của bác thợ.':'Giải cứu Bác Than khỏi cai ngục.',
      s.rescue?'Thợ rèn đã về Bến Tro.':smith?'Lò tắt. Bác Than để lại dùi đồng.':'Số phận thợ rèn và dùi đồng.',true,s.dew),
    log('ferry','Hai bờ dây chão','Phụ',!!s.rope,s.braid?'Gặp chú Sáu phía nam mộ.':'Nhặt cuộn dây bên kia cầu treo.',
      s.rope==='bridge'?'Cầu Chỉ nối mộ và cổng.':s.rope==='light'?'Đã mở đèn nghỉ cạnh mộ.':'Mở cầu tắt hoặc một điểm nghỉ.',s.braid||twin(s)),
    log('track','Dấu chân đi ngược','Ẩn',past(s,'swordsman'),s.trail===2?'Ban ngày, đi qua rào ở gốc tre tới sân tập.':
      s.trail===1?'Theo gót dép về phía đồn.':'Ban đêm, nhìn dưới Gốc Trăm Năm.','Sân tập ban ngày có chỗ nghỉ.',s.night||s.trail>0),
    log('aid','Một chiếc võng trống','Phụ',s.patient==='safe',s.patient==='carry'?'Qua cầu về võng. Không đánh chuông.':
      'Cứu người lính ở tháp cờ trên tán tre.','Điểm nghỉ trên cao.',s.layer===canopy||s.reed||!!s.patient),
    log('scale','Cân đồng','Ẩn',s.exposed,s.weight?'So hai lô hàng trên cân phía đông chợ.':'Tìm quả cân trên lối xuống Khám Tro.',
      'Kẻ bán đồng rỗng xuất hiện ở mé tây chợ.',s.layer===well||s.weight),
    log('flag','Măng mọc trên trời','Phụ',s.flag,!s.fort?'Tìm lá cờ ở Đồn Bỏ Ngỏ phía tây.':'Dẹp bóng lính, dựng cờ trên tháp tây.',
      'Thang tắt hai chiều từ đồn lên tán tre.',true,s.fort||past(s,'watchman')),
    log('lullaby','Bài ru dở','Phụ',s.child,!s.heard?'Nghe ống tre phía đông nam miệng giếng.':!s.fort?'Mang diều giấy từ đồn về.':
      'Đưa diều cho Mầm mà không đánh thức cha.','Mầm chỉ chỗ bắt đom đóm ban đêm.',s.heard||s.fort),
    log('flue','Sao dưới giếng','Ẩn',s.chimney,s.embers?'Sau khi lò yên, đến ống khói phía đông lò.':'Đến hang Mầm khi đêm xuống.',
      'Lối tắt từ đáy giếng về Bến Tro.',s.child),
    log('shade','Ngôi mộ không bóng','Ẩn',s.shade,echoes<5?echoes+'/5 · '+missing:!s.night?'Đợi trăng lên tại bến.':
      s.mound?'Tìm người đợi dưới mộ phía tây bắc.':'Xếp bóng tre ở mé tây mộ.',
      'Gặp người chỉ có bóng khi trăng tắt.',!!s.mask),
    log('bronze','Mộ người đúc nón','Ẩn',past(s,'hollow-below'),!smith?'Giải quyết chuyện ở lò dưới giếng.':
      !s.vault?'Đưa vành nón tới cửa đồng phía tây lò.':'Đánh bại Mẹ Đúc Đồng.','Mộ đồng dưới giếng yên tiếng.',s.mask==='execute'),
  ];
}
