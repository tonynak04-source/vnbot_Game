// Thất Vực — a late-game economy projected from accepted chronicle observations.
// The browser host owns proximity, combat clocks and persistence. This is an
// offline progression layer, not anti-cheat: never trust a JSON "claimed" list.
import {equipForestRpg,forestRpgView,strikeForestRpg} from './forest-rpg.mjs';

const freeze=Object.freeze;
const own=(o,id)=>typeof id==='string'&&Object.hasOwn(o,id);
function deep(v) {
  if(v&&typeof v==='object'&&!Object.isFrozen(v)){for(const x of Object.values(v))deep(x);freeze(v)}
  return v;
}
const DAM='dam-vong', FOREST='rung-chuong-mu', CITY='kinh-thanh-tro', PEAK='thien-son-vo', SEA='bien-guong', DEEP='dia-cung-vo-danh', COURT='nguyet-dai';
const materials=deep({
  ash:{name:'Thỏi tro',rarity:'Thường',description:'Rèn bậc +1 đến +3 hoặc chế trang bị Kinh Thành.'},
  scale:{name:'Vảy long',rarity:'Hiếm',description:'Rèn bậc +4 đến +6 hoặc dệt giáp Thiên Sơn.'},
  glass:{name:'Kính muối',rarity:'Hiếm',description:'Rèn bậc +7, +8 hoặc chế bùa Biển Gương.'},
  shade:{name:'Tàn chữ',rarity:'Sử thi',description:'Rèn bậc +9 hoặc khắc dấu bậc sâu.'},
  pin:{name:'Mảnh đinh trăng',rarity:'Thần thoại',description:'Rèn bậc +10. Dấu giũa không trở lại sau khi chốt.'},
  cash:{name:'Đồng triện',rarity:'Thường',description:'Trao đổi ở chợ tro, chợ vôi và am hành hương.'}
});
export const LATE_MATERIALS=materials;
const EMPTY=freeze([]);
const rarity={plain:'Thường',fine:'Tinh xảo',rare:'Hiếm',epic:'Sử thi',myth:'Thần thoại'};
export const LATE_ATTRIBUTES=deep({
  vitality:{name:'Sinh lực',detail:'+4 máu tối đa mỗi điểm.'},
  endurance:{name:'Thể lực',detail:'+3 thể lực tối đa mỗi điểm.'},
  strength:{name:'Sức mạnh',detail:'+3 sức đánh; họ đao và chuông nhận thêm phá thế.'},
  dexterity:{name:'Khéo léo',detail:'Lăn tốn ít thể lực hơn; họ thương, quạt, liềm và đoản kiếm đánh mạnh hơn.'},
  moon:{name:'Nguyệt lực',detail:'Chiêu riêng đánh mạnh hơn và hiệu ứng đồng hành mạnh hơn.'},
  resistance:{name:'Kiên định',detail:'Giảm sát thương và kháng tích lũy hiệu ứng.'}
});
export const LATE_SLOTS=deep({
  head:'Đầu', body:'Thân', arms:'Tay', feet:'Chân',
  relic1:'Bùa I', relic2:'Bùa II', relic3:'Bùa III'
});
const armor=(name,slot,quality,description,stats)=>({name,slot,rarity:rarity[quality],description,stats});
export const LATE_GEAR=deep({
  tally:armor('Ấn Quân Vô Diện','head','rare','Tăng chống chịu; đội mũ nặng khiến lăn tốn sức hơn.',{defense:.04,dodgeCostMult:.07}),
  'chalk-veil':armor('Mạng vôi của thợ khắc','head','fine','Bước lăn nhẹ hơn, không có giáp cứng.',{dodgeCostMult:-.07}),
  'coal-visor':armor('Mặt nạ tráng tro','head','fine','Lấy 6 máu tối đa đổi lấy ít thể lực hơn.',{maxHp:6,maxEnergy:-2}),
  'salt-hood':armor('Mũ trùm muối biển','head','epic','Chống tích lũy hiệu ứng; giảm 3 điểm sức đánh.',{statusResist:.14,attack:-3}),
  'paper-mail':armor('Giáp Gấp Bốn','body','rare','Bền trước đòn đánh, nhưng di chuyển né tốn hơn.',{defense:.075,dodgeCostMult:.11}),
  'smoke-coat':armor('Áo Tàn Tro','body','fine','Né tiết kiệm; mỏng hơn thiết giáp.',{dodgeCostMult:-.11,maxHp:-4}),
  skyweave:armor('Áo Vảy Trời','body','epic','Tăng cả phòng ngự lẫn kháng hiệu ứng, đổi lại 4 thể lực.',{defense:.055,maxEnergy:-4,statusResist:.08}),
  'ford-lining':armor('Áo lót rêu gương','body','epic','Giảm sát thương vừa phải và thêm 8 máu, không tăng trọng lăn.',{defense:.035,maxHp:8}),
  'rope-cuff':armor('Dây Cổ Tay Qua Dốc','arms','fine','Sức đánh +4; độ bền đòn đánh tốt hơn.',{attack:4,poiseBonus:.025}),
  'shadow-cuff':armor('Vòng Cổ Tay Bóng Đầu Tiên','arms','epic','Tăng 10% phá thế, nhưng giảm 5 thể lực.',{poiseBonus:.10,maxEnergy:-5}),
  'mirror-wrap':armor('Băng Tay Bạc Mặt Nước','arms','rare','Tăng 4 thể lực tối đa và 5% kháng hiệu ứng.',{maxEnergy:4,statusResist:.05}),
  'sky-sandals':armor('Hài Chùa Treo','feet','rare','Lăn nhẹ hơn nữa trên đường leo, không tăng sát thương.',{dodgeCostMult:-.085}),
  'root-greaves':armor('Xà Cạp Cửa Rễ','feet','epic','Tăng 10 máu; rễ khóa bước lăn nặng hơn.',{maxHp:10,dodgeCostMult:.08}),
  'glass-shoes':armor('Giày Thủy Tinh Dẻo','feet','rare','Lăn nhẹ đi 6%, tăng 3 thể lực.',{dodgeCostMult:-.06,maxEnergy:3}),
  'lamp-chip':armor('Vảy Bấc Đèn','relic','plain','Một chút ánh sáng giữ lại thêm 4 máu.',{maxHp:4}),
  reflection:armor('Mảnh Gương Tỉnh','relic','rare','Tăng kháng hiệu ứng và thể lực thay vì phòng ngự thô.',{statusResist:.16,maxEnergy:3}),
  'no-name':armor('Dấu Người Vô Danh','relic','epic','Chấp nhận mất 4 máu tối đa để nhận +7 sức đánh.',{attack:7,maxHp:-4}),
  'rope-knot':armor('Nút Dây của Lý','relic','fine','Né nhẹ hơn 5%; dây không chống sát thương.',{dodgeCostMult:-.05}),
  'tide-pin':armor('Đinh Triều','relic','rare','Tăng phá thế 6% và phòng ngự nhẹ.',{poiseBonus:.06,defense:.02}),
  'sen-petal':armor('Cánh Sen Đã Nhớ','relic','epic','Tăng 12 máu; cân nhắc giữa sống lâu và sức đánh.',{maxHp:12}),
  'giuong-guong-hai-vang':armor('Gương Hai Vầng','relic','myth','Giữ sức lực và thêm nguyệt lực từ hồi kết Hai vầng trăng.',{maxEnergy:6,moon:2}),
  'deo-ten-nguoi-tho':armor('Dấu Tên Người Thợ','relic','myth','Tăng kháng hiệu ứng và lực phá thế từ hồi kết Trả lại tên.',{statusResist:.12,poiseBonus:.055}),
  'bac-den-an-trong':armor('Bấc Đèn Án Trống','relic','myth','Thêm máu và phòng ngự từ hồi kết Người giữ bấc.',{maxHp:10,defense:.03})
});
const art=(id,name,description,requires='')=>({id,name,description,requires});
const arms=(name,quality,family,attack,style,alt)=>({name,rarity:rarity[quality],family,attack,styles:[style,alt]});
export const LATE_WEAPONS=deep({
  'ash-spear':arms('Thương Tro','rare','spear',108,
    art('cam-co','Cắm Cờ','Đỡ chuẩn đánh dấu mục tiêu, đòn kế tiếp gây thêm 30% sát thương.'),
    art('chan-hoa','Chặn Hỏa','Đòn nặng thủng giáp trong 4 giây. Mở ở lò chung.','city-witness')),
  'lime-fan':arms('Phiến Vôi','rare','fan',101,
    art('vo-mat','Vỡ Mặt','Nhát nhẹ thứ hai trúng địch mở quạt rộng, gây chảy máu ba mục tiêu.'),
    art('han-mai','Hàn Mai','Đòn nặng để lại vùng bụi làm yếu thế đứng. Mở ở lò chung.','city-witness')),
  dragon:arms('Liềm Xiềng Long','epic','chain',112,
    art('neo-may','Neo Mây','Đòn nặng đánh rất xa, phá thế mạnh. Đổi góc trước khi vung.'),
    art('dau-xich','Đầu Xích','Đòn nhẹ thứ ba để lại vòng xích 3 giây thay cho lực kéo. Học qua người hành hương.','peak-pilgrim')),
  nameless:arms('Kiếm Không Tên','epic','sword',113,
    art('bo-qua-bong','Bỏ Qua Bóng','Đòn kết liễu gây thêm sát thương trên đối thủ dưới 22% máu.'),
    art('quen-ten','Quên Tên','Đỡ chuẩn làm giáp mục tiêu suy yếu, hồi thêm chút thể lực. Học khi mở cửa rễ.','deep-exit')),
  eclipsed:arms('Đoản Kiếm Phản Nguyệt','myth','dagger',104,
    art('lan-qua','Lăn Qua','Tấn công trong nhịp ngắn sau né làm phản nguyệt xuyên hai địch và hồi thể lực.'),
    art('mot-trang','Một Trăng','Nhát nhẹ thứ ba gây chảy máu, tốt khi không thể né liên tục. Mở ở trận bóng không đèn.','ng-sky-duel'))
});
const legacyArms=deep({
  broken:{name:'Kiếm Gãy',rarity:rarity.plain,family:'sword',attack:100,art:'Lấy Đà',description:'Kết liễu hồi 16 thể lực.'},
  reed:{name:'Thương Lau',rarity:rarity.rare,family:'spear',attack:98,art:'Rẽ Sóng',description:'Đâm xa. Đòn nặng xuyên hai địch, hồi 8 thể lực.'},
  moon:{name:'Nguyệt Đao Vọng Sinh',rarity:rarity.epic,family:'saber',attack:101,art:'Trăng Tròn',description:'Nhát nhẹ thứ ba quét rộng và hồi thể lực.'},
  bell:{name:'Chuông Vỡ',rarity:rarity.epic,family:'bell',attack:94,art:'Dư Chấn',description:'Đòn nặng phá thế nhiều địch.'},
  vow:{name:'Kiếm Thệ Ước',rarity:rarity.epic,family:'sword',attack:99,art:'Hồi Âm',description:'Đỡ chuẩn và kết liễu đều hồi máu.'},
  deathbell:{name:'Chuông Táng Thần',rarity:rarity.myth,family:'bell',attack:97,art:'Vạn Chung',description:'Nhát thứ ba lan 4 địch, đòn nặng hồi thể lực.'}
});
const ally=(name,event,duration,perk,description)=>({name,event,duration,perk,description});
const allies=deep({
  ly:ally('Lý Hành Hương','peak-pilgrim',8,{heal:0,energy:16,poiseMult:1.30},
    'Kéo dây khi đang giao chiến: thêm 16 thể lực và tăng 30% phá thế trong 8 giây.'),
  sen:ally('Sen Pha Sương','dam-memory',7,{heal:8,energy:0,poiseMult:1.12,damageMult:1.12},
    'Gọi cánh sen đã nhớ: hồi 8 máu, tăng 12% sức đánh và phá thế trong 7 giây.')
});
const prize=(xp,wallet,extra={})=>({xp,wallet,...extra});
const rewards=deep({
  'city-banner':prize(105,{ash:4,cash:5},{weapon:'ash-spear'}),
  'city-debt':prize(105,{ash:4,cash:5},{weapon:'lime-fan'}),
  'city-general':prize(185,{ash:6,cash:6},{gear:'tally',point:1}),
  'city-writ':prize(75,{ash:3,cash:5},{gear:'lamp-chip'}),
  'city-ash-witness':prize(30,{cash:1}),
  'city-lime-witness':prize(30,{cash:1}),
  'city-witness':prize(100,{ash:4,cash:5},{point:1}),
  'peak-tethers':prize(60,{scale:2,cash:1}),
  'peak-dragon':prize(220,{scale:5,cash:6},{weapon:'dragon',point:1}),
  'peak-water':prize(80,{scale:4,cash:2}),
  'peak-pilgrim':prize(90,{scale:3,cash:3},{ally:'ly',gear:'rope-knot'}),
  'sea-reflection':prize(190,{glass:5,cash:4},{gear:'reflection',point:1}),
  'sea-sky':prize(85,{glass:4,cash:2}),
  'sea-glass':prize(45,{glass:2,cash:1}),
  'sea-stone':prize(50,{glass:2}),
  'dam-memory':prize(210,{glass:3,cash:4},{ally:'sen',gear:'sen-petal',point:1}),
  'deep-lesson':prize(60,{shade:1}),
  'deep-warden':prize(220,{shade:2,cash:4},{point:1}),
  'deep-page':prize(105,{shade:2},{weapon:'nameless',gear:'no-name'}),
  'deep-exit':prize(55,{shade:1},{gear:'root-greaves'}),
  'court-ward':prize(110,{shade:1,cash:2}),
  'court-shadow':prize(155,{shade:2,cash:2},{gear:'shadow-cuff',point:1}),
  'court-king':prize(300,{pin:1,cash:4},{point:1}),
  'end-light':prize(120,{}, {gear:'giuong-guong-hai-vang'}),
  'end-release':prize(120,{}, {gear:'deo-ten-nguoi-tho'}),
  'end-watch':prize(120,{}, {gear:'bac-den-an-trong'}),
  'ng-sky-duel':prize(240,{pin:1,glass:3},{weapon:'eclipsed',point:1})
});
const shop=(id,price,spot,needs)=>({id,cost:{cash:price},spot,needs});
const shops=deep({
  'coal-visor':shop('coal-visor',5,'ash-vendor','city-banner'),
  'smoke-coat':shop('smoke-coat',8,'ash-vendor','city-banner'),
  'chalk-veil':shop('chalk-veil',5,'lime-vendor','city-debt'),
  'paper-mail':shop('paper-mail',8,'lime-vendor','city-debt'),
  'rope-cuff':shop('rope-cuff',6,'pilgrim-vendor','peak-pilgrim'),
  'sky-sandals':shop('sky-sandals',9,'pilgrim-vendor','peak-pilgrim'),
  'mirror-wrap':shop('mirror-wrap',7,'shipwright','sea-sky'),
  'glass-shoes':shop('glass-shoes',8,'shipwright','sea-sky')
});
const craft=(id,cost,spot,needs)=>({id,cost,spot,needs});
export const LATE_RECIPES=deep({
  skyweave:craft('skyweave',{scale:5,cash:5},'pilgrim-vendor','peak-dragon'),
  'salt-hood':craft('salt-hood',{glass:4,ash:2},'kiln-smith','sea-reflection'),
  'ford-lining':craft('ford-lining',{glass:3,scale:3},'shipwright','sea-sky'),
  'tide-pin':craft('tide-pin',{shade:3,ash:3},'kiln-smith','court-shadow')
});
const ranks=deep([
  {ash:2},{ash:3},{ash:4},{scale:2},{scale:3},{scale:4},{glass:3},{glass:4},{shade:2},{pin:1}
]);
const xpThresholds=freeze([0,40,100,180,275,375,500,650,820,990,1170,1370,1590,1830,
  2100,2400,2730,3100,3520,3990,4510,5090,5730,6440,7220,8070,8990]);
const mem=new WeakMap();
const histories=new WeakMap();
const validSlots=Object.keys(LATE_SLOTS);
const zBag=()=>Object.fromEntries(Object.keys(materials).map(id=>[id,0]));
const pointsBlank=()=>Object.fromEntries(Object.keys(LATE_ATTRIBUTES).map(id=>[id,0]));
const affordable=(wallet,cost)=>!!cost&&Object.entries(cost).every(([id,n])=>wallet[id]>=n);
const add=(wallet,delta,multiplier=1)=>Object.entries(delta).forEach(([id,n])=>{wallet[id]+=n*multiplier});
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const has=(obj,id)=>Object.hasOwn(obj,id);

function history(chronicle,state) {
  const old=histories.get(state);
  if(old&&old.chronicle===chronicle)return old.value;
  if(!state || typeof state!=='object' || typeof chronicle?.pack!=='function')return null;
  const packed=chronicle.pack(state);
  if(!packed||state.run!==packed.run||state.step!==packed.receipts?.length)return null;
  const value=freeze({run:packed.run,rows:packed.receipts,head:packed.receipts.at(-1)?.id||'',
    region:state.region,cycle:state.cycle,weapons:state.weapons});
  histories.set(state,{chronicle,value});
  return value;
}

export function createLateRpg(base,chronicle,chronicleState,saved) {
  const h=history(chronicle,chronicleState), prev=mem.get(saved);
  if(prev?.base===base&&prev.h===h)return saved;
  const input=saved?.version===3&&saved.run===h?.run?saved:{};
  return build(base,h,input);
}

const spots=world=>{
  const f=id=>world.facts.has(id), faction=world.facts.get('city-faction');
  return {
    market:world.region===CITY && f(faction==='ash'?'city-banner':'city-debt')?
      (faction==='ash'?'ash-vendor':faction==='lime'?'lime-vendor':null):
      world.region===PEAK&&f('peak-pilgrim')?'pilgrim-vendor':
      world.region===SEA&&f('sea-sky')?'shipwright':null,
    forge:world.region===CITY&&f('city-witness')?'kiln-smith':
      world.region===CITY&&f('city-writ')?(faction==='ash'?'ash-vendor':'lime-vendor'):
      world.region===PEAK&&f('peak-pilgrim')?'pilgrim-vendor':null
  };
};

function applyOrder(a,kind,id) {
  if(!a.active || typeof id!=='string')return false;
  const {market,forge}=spots(a);
  if(kind==='buy'||kind==='craft'){
    const p=(kind==='buy'?shops:LATE_RECIPES)[id];
    if(!own(LATE_GEAR,id)||!p||a.owned.has(id)||!a.facts.has(p.needs)||
        (kind==='buy'?market!==p.spot:market!==p.spot&&forge!==p.spot)||
        !affordable(a.wallet,p.cost))return false;
    add(a.wallet,p.cost,-1);a.owned.add(id);
  }else if(kind==='forge'){
    const price=ranks[a.ranks.get(id)];
    if(!forge||!a.ranks.has(id)||!affordable(a.wallet,price))return false;
    add(a.wallet,price,-1);a.ranks.set(id,a.ranks.get(id)+1);
  }else if(kind==='point'){
    if(!own(LATE_ATTRIBUTES,id)||a.points<1||a.alloc[id]>=6)return false;
    a.points--;a.alloc[id]++;
  }else return false;
  return true;
}
function rewardAt(a,r) {
  if(r.event==='ng-plus'){
    a.facts.clear();a.earned.clear();a.region=DAM;
  }else if(r.event==='cross'){
    // Chronicle already checks both ends; use the next row's region or the
    // authoritative final region as the arrival for orders stamped at a gate.
    a.arrival=true;
  } else a.facts.set(r.event,r.value);
  if(r.event==='forest-rite')a.active=true;
  if(!a.active||!own(rewards,r.event)||a.earned.has(r.event))return;
  const d=rewards[r.event];
  a.earned.add(r.event);a.seen.add(r.event);
  add(a.wallet,d.wallet);
  a.xp+=d.xp;
  if(d.point&&a.points+Object.values(a.alloc).reduce((x,y)=>x+y,0)<18)a.points+=d.point;
  if(d.weapon&&!a.ranks.has(d.weapon))a.ranks.set(d.weapon,0);
  if(d.gear)a.owned.add(d.gear);
  a.awards.push(freeze({cycle:r.cycle,id:r.event,receipt:r.id,
    name:lateRewardText(r.event)}));
}
function build(base,h,data) {
  const b=forestRpgView(base);
  const a={active:false,region:DAM,facts:new Map(),seen:new Set(),earned:new Set(),owned:new Set(),
    ranks:new Map(),wallet:zBag(),xp:0,points:0,alloc:pointsBlank(),awards:[]};
  const orders=[], at=new Map();
  if(h){
    const accepted=h.rows;
    const indices=new Map(accepted.map((r,i)=>[r.id,i]));
    let last=-1;
    for(const order of Array.isArray(data.orders)?data.orders.slice(0,192):EMPTY){
      if(!Array.isArray(order)||order.length!==3)continue;
      const [tag,kind,id]=order, index=indices.get(tag);
      if(index===undefined||index<last||typeof kind!=='string'||typeof id!=='string')continue;
      last=index;
      if(!at.has(tag))at.set(tag,[]);
      at.get(tag).push([tag,kind,id]);
    }
    for(let i=0;i<accepted.length;i++){
      const r=accepted[i];a.region=r.region;
      rewardAt(a,r);
      if(a.arrival){a.region=accepted[i+1]?.region||h.region;a.arrival=false}
      for(const row of at.get(r.id)||EMPTY)if(applyOrder(a,row[1],row[2]))orders.push(freeze(row));
    }
    a.region=h.region;
  }
  const alloc=a.alloc;
  const layout={}, used=new Set();
  if(a.active)for(const slot of validSlots){
    const id=data.loadout?.[slot];
    if(!a.owned.has(id)||used.has(id))continue;
    const spec=LATE_GEAR[id];
    if(slot.startsWith('relic')?spec.slot!=='relic':spec.slot!==slot)continue;
    used.add(id);layout[slot]=id;
  }
  const mods={maxHp:0,maxEnergy:0,attack:0,defense:0,moon:0,statusResist:0,dodgeCostMult:0,poiseBonus:0};
  for(const id of used)add(mods,LATE_GEAR[id].stats);
  const baseList=new Map(b.weapons.map(w=>[w.id,w]));
  // NG+ resets world flags, but a canonical chronicle retains legacy arms.
  // An old weapon can still be equipped even while that boss is undefeated
  // again. Its rank is never added twice to the current forest/crypt rank.
  for(const w of a.active?h.weapons||EMPTY:EMPTY){
    if(!own(legacyArms,w.id))continue;
    const known=baseList.get(w.id), d=legacyArms[w.id];
    if(!known)baseList.set(w.id,{...d,id:w.id,rank:w.rank,attack:d.attack+w.rank*3,cost:null});
    else if(w.rank>known.rank)baseList.set(w.id,{...known,rank:w.rank,attack:known.attack+(w.rank-known.rank)*3});
  }
  const chose=a.active&&typeof data.equipped==='string'?data.equipped:'';
  const equipped=baseList.has(chose)||a.ranks.has(chose)?chose:b.weapon.id;
  const totalXp=b.totalXp+a.xp;
  const level=a.active?xpThresholds.filter(n=>n<=totalXp).length:b.level;
  const startXp=xpThresholds[level-1];
  const nextXp=a.active?(xpThresholds[level]||startXp)-startXp:b.nextXp;
  const xp=a.active?totalXp-startXp:b.xp;
  const choose={};
  const progressAt=spots(a);
  const lowerForge=a.region===DAM||a.region===FOREST;
  const canStudy=style=>!style.requires||a.seen.has(style.requires);
  const inherited=[...baseList.values()].map(w=>{
    const family=legacyArms[w.id]?.family||'sword';
    return {...w,family,attack:w.attack+mods.attack+alloc.strength*3+
      (['spear','fan','chain','dagger'].includes(family)?alloc.dexterity*2:0),
      equipped:w.id===equipped,canUpgrade:lowerForge&&w.canUpgrade===true};
  });
  const extended=[...a.ranks].map(([id,rank])=>{
    const arm=LATE_WEAPONS[id];
    const unlocked=arm.styles.filter(canStudy);
    const selected=unlocked.find(x=>x.id===data.arts?.[id])||unlocked[0];
    choose[id]=selected.id;
    const cost=ranks[rank]||null;
    const attack=arm.attack+rank*3+Math.max(0,level-b.level)+mods.attack+alloc.strength*3+
      (['spear','fan','chain','dagger'].includes(arm.family)?alloc.dexterity*2:0);
    return {id,name:arm.name,family:arm.family,rarity:arm.rarity,rank,cost,attack,
      art:selected.name,artId:selected.id,styles:unlocked,description:selected.description,
      equipped:id===equipped,canUpgrade:!!progressAt.forge&&affordable(a.wallet,cost)};
  });
  // Preserve the V2 view (including its forge usability) until the actual
  // chapter transition is verified. No late overlay is required in V1/V2.
  const weapons=a.active?[...inherited,...extended]:b.weapons;
  const weapon=weapons.find(w=>w.id===equipped)||b.weapon;
  const rankGain=Math.max(0,level-b.level);
  const stats=deep(a.active?{
    ...b.stats,maxHp:b.stats.maxHp+alloc.vitality*4+mods.maxHp,
    maxEnergy:b.stats.maxEnergy+alloc.endurance*3+mods.maxEnergy,
    attack:weapon.attack,defense:clamp(b.stats.defense+mods.defense+alloc.resistance*.008,0,.34),
    vitality:b.stats.vitality+alloc.vitality,endurance:b.stats.endurance+alloc.endurance,
    strength:b.stats.strength+alloc.strength,dexterity:b.stats.dexterity+alloc.dexterity,
    resistance:(b.stats.resistance||10)+alloc.resistance,moon:b.stats.moon+alloc.moon+mods.moon,
    dodgeCostMult:clamp(1+mods.dodgeCostMult-alloc.dexterity*.024,.66,1.25),
    statusResist:clamp(mods.statusResist+alloc.resistance*.026,0,.6),
    poiseBonus:mods.poiseBonus+(weapon.family==='saber'||weapon.family==='bell'?alloc.strength*.02:0),
    guard:clamp(1-alloc.resistance*.018,.8,1),lateLevels:rankGain
  }:b.stats);
  const spend=!!(data.spent===true&&Object.values(allies).some(p=>a.seen.has(p.event)));
  const summon=Object.keys(allies).find(id=>a.seen.has(allies[id].event)&&id===data.summon)||
    Object.keys(allies).find(id=>a.seen.has(allies[id].event))||'';
  const findings=Object.entries(allies).filter(([,p])=>a.seen.has(p.event))
    .map(([id,p])=>({id,...p,charges:spend?0:1,armed:summon===id}));
  const stash=[...a.owned].map(id=>({id,...LATE_GEAR[id],count:1,equipped:used.has(id),
    equippedIn:validSlots.find(slot=>layout[slot]===id)||''}));
  const wallet=a.wallet;
  const items=a.active?[...b.items,...Object.entries(materials).filter(([id])=>wallet[id]>0)
    .map(([id,d])=>({id,...d,count:wallet[id]}))]:b.items;
  const materialsView={...b.materials,...wallet};
  const offers=(catalog,kind)=>Object.values(catalog).filter(p=>
    a.facts.has(p.needs)&&(progressAt.market===p.spot||kind==='craft'&&progressAt.forge===p.spot))
    .map(p=>({id:p.id,...LATE_GEAR[p.id],cost:p.cost,stock:Number(!a.owned.has(p.id)),spot:p.spot,
      canBuy:!a.owned.has(p.id)&&affordable(wallet,p.cost)}));
  const attributes=Object.fromEntries(Object.entries(LATE_ATTRIBUTES)
    .map(([id,d])=>[id,{...d,points:alloc[id],max:6,canAllocate:a.points>0&&alloc[id]<6}]));
  const state=deep({version:3,run:h?.run||'',orders,equipped,loadout:layout,arts:choose,summon,spent:spend});
  const view=deep({...b,active:a.active,cycle:h?.cycle||1,level,xp,nextXp,totalXp,progress:nextXp?xp/nextXp:1,
    lateXp:a.xp,wallet,points:a.points,attributes,weapon,weapons,stats,materials:materialsView,items,
    gear:[...b.gear,...stash],stash,loadout:layout,canUpgrade:weapon.canUpgrade,cost:weapon.cost,
    merchant:a.active&&a.region!==FOREST?offers(shops,'buy'):b.merchant,craft:offers(LATE_RECIPES,'craft'),
    forge:progressAt.forge,shop:progressAt.market,learnedArts:extended.flatMap(w=>w.styles),currencyNames:materials,
    summons:[...b.summons,...findings],lateSummons:findings
  });
  mem.set(state,{base,h,view,awards:a.awards,seen:a.seen});
  return state;
}
function read(s) {
  const a=mem.get(s);
  if(!a)throw new TypeError('Call createLateRpg with a recognized chronicle state before reading this save.');
  return a;
}
function revise(s,d) {const a=read(s);return build(a.base,a.h,{...s,...d})}
function order(s,kind,id) {
  const a=read(s);
  if(!a.h?.head)return s;
  const next=revise(s,{orders:[...s.orders,[a.h.head,kind,id]]});
  return next.orders.length>s.orders.length?next:s;
}
export const lateRpgView=s=>read(s).view;
export const lateRpgStats=s=>read(s).view.stats;
export const buyLateRpg=(s,id)=>read(s).view.merchant.some(o=>o.id===id&&o.canBuy)&&read(s).view.active?order(s,'buy',id):s;
export const upgradeLateRpg=(s,id=s.equipped)=>read(s).view.weapons.some(w=>w.id===id&&w.canUpgrade)&&read(s).view.active?order(s,'forge',id):s;
export const craftLateRpg=(s,id)=>read(s).view.craft.some(o=>o.id===id&&o.canBuy)?order(s,'craft',id):s;
export const allocateLateRpg=(s,id)=>own(LATE_ATTRIBUTES,id)&&read(s).view.attributes[id].canAllocate?order(s,'point',id):s;
export function equipLateRpg(s,id,slot) {
  const v=read(s).view;
  if(!v.active)return s;
  if(!slot&&v.weapons.some(w=>w.id===id))return s.equipped===id?s:revise(s,{equipped:id});
  const item=v.stash.find(g=>g.id===id);
  if(!item)return s;
  const target=slot||(item.slot==='relic'?Object.keys(LATE_SLOTS).find(key=>key.startsWith('relic')&&!s.loadout[key]):item.slot);
  if(!own(LATE_SLOTS,target)||(target.startsWith('relic')?item.slot!=='relic':item.slot!==target)||
      s.loadout[target]===id)return s;
  const loadout={...s.loadout};
  for(const key of validSlots)if(loadout[key]===id)delete loadout[key];
  loadout[target]=id;
  return revise(s,{loadout});
}
export function unequipLateRpg(s,slot) {
  read(s);
  if(!own(LATE_SLOTS,slot)||!s.loadout[slot])return s;
  const loadout={...s.loadout};delete loadout[slot];return revise(s,{loadout});
}
export function chooseLateArt(s,weaponId,artId) {
  const w=read(s).view.weapons.find(w=>w.id===weaponId);
  return w?.artId!==artId&&w?.styles?.some(a=>a.id===artId)?
    revise(s,{arts:{...s.arts,[weaponId]:artId}}):s;
}
export function lateRewardText(id) {
  if(!own(rewards,id))return '';
  const d=rewards[id];
  return [d.xp+' XP',...Object.entries(d.wallet).map(([k,n])=>n+' '+materials[k].name),
    d.weapon&&LATE_WEAPONS[d.weapon].name,d.gear&&LATE_GEAR[d.gear].name,
    d.ally&&allies[d.ally].name,d.point&&'1 điểm thuộc tính'].filter(Boolean).join(' · ');
}
export function lateRewardDelta(prev,next) {
  const from=prev&&mem.get(prev), dest=read(next);
  if(!from?.h||from.h.run!==dest.h?.run)return EMPTY;
  const prior=new Set(from.awards.map(a=>a.receipt));
  return deep(dest.awards.filter(a=>!prior.has(a.receipt)));
}

export function chooseLateSummon(s,id) {
  return s.summon!==id&&read(s).view.lateSummons.some(x=>x.id===id)?revise(s,{summon:id}):s;
}
export function activateLateSummon(s,context={}) {
  const v=read(s).view, a=v.lateSummons.find(x=>x.id===s.summon);
  if(!a?.charges||(context.id&&context.id!==a.id)||context.armed!==true||
      context.inCombat!==true||context.alive!==true){
    return {ok:false,state:s,duration:0,charges:a?.charges||0,perk:null};
  }
  const moon=v.attributes.moon.points;
  const p=a.perk;
  return {ok:true,id:a.id,name:a.name,state:revise(s,{spent:true}),duration:a.duration,
    charges:0,perk:deep({...p,heal:p.heal? p.heal+moon:0,energy:p.energy? p.energy+moon:0,
      poiseMult:p.poiseMult+moon*.015})};
}
export const restLateRpg=s=>s.spent?revise(s,{spent:false}):s;
function carriedLegacy(v,move){
  const {kind,combo}=move, id=v.weapon.id, art=v.weapon.art;
  const heavy=kind==='heavy', finish=kind==='finish', parry=kind==='parry', cut=kind==='cut';
  const e={damageMult:v.stats.attack/100,poiseMult:1,range:0,targets:heavy?2:1,heal:0,energy:0,art:''};
  const apply=mods=>Object.assign(e,{art},mods);
  if(id==='broken'&&finish)apply({energy:16});
  if(id==='reed'&&(cut||heavy))apply({range:1.15,energy:heavy?8:0});
  if(id==='moon'&&cut&&combo===3)apply({damageMult:e.damageMult*1.34,range:.95,targets:3,energy:10});
  if(id==='bell'&&heavy)apply({range:1.25,targets:3,poiseMult:1.6});
  if(id==='vow'&&(parry||finish))apply({heal:parry?7:8});
  if(id==='deathbell'&&heavy)apply({energy:14});
  if(id==='deathbell'&&cut&&combo===3)apply({poiseMult:2.4,range:1.65,targets:4});
  if(parry&&v.gear.some(x=>x.id==='ward')){e.heal+=4;e.art||='Phù Hộ Bến'}
  if(finish&&v.gear.some(x=>x.id==='eye')){e.energy+=10;e.art||='Mắt Thủy Triều'}
  if(heavy&&v.gear.some(x=>x.id==='strap')){e.energy+=5;e.art||='Dây đeo chuông'}
  return e;
}

// All NPC/time reactions are opt-in outcomes from a connected strike. The
// caller applies them once, and owns collision, cooldowns and target lifetime.
export function strikeLateRpg(s,move={}) {
  const a=read(s), v=a.view;
  if(!v.active)return strikeForestRpg(a.base,move);
  const {kind,combo=0,summonSeconds=0,sinceDodge}=move;
  const w=v.weapon, heavy=kind==='heavy', cut=kind==='cut', finish=kind==='finish', parry=kind==='parry';
  let e;
  if(!own(LATE_WEAPONS,w.id)){
    const carried=equipForestRpg(a.base,w.id), old=forestRpgView(carried).weapon;
    const baseMove=own(allies,move.summonId)?{...move,summonSeconds:0}:move;
    e=old.id===w.id?strikeForestRpg(carried,baseMove):carriedLegacy(v,move);
    if(old.id===w.id)e.damageMult*=w.attack/old.attack;
  }else{
    const moon=v.attributes.moon.points;
    e={damageMult:w.attack/100,poiseMult:1,range:0,targets:heavy?2:1,heal:0,energy:0,art:''};
    const proc=extra=>Object.assign(e,{art:w.art},extra);
    switch(w.id){
    case 'ash-spear':
      if(cut||heavy)e.range=.9;
      if(w.artId==='cam-co'&&parry)proc({guardCounter:{seconds:4,damageMult:1.30+.025*moon}});
      if(w.artId==='chan-hoa'&&heavy)proc({armorBreak:{seconds:4,amount:.21+.015*moon}});
      break;
    case 'lime-fan':
      if(w.artId==='vo-mat'&&cut&&combo===2)proc({targets:3,range:1.2,damageMult:e.damageMult*.88,
        bleed:{seconds:3.2,dps:3+.35*moon}});
      if(w.artId==='han-mai'&&heavy)proc({damageMult:e.damageMult*.85,
        zone:{seconds:3,radius:2.6,dps:2+.32*moon,poisePerTick:7}});
      break;
    case 'dragon':
      if(cut||heavy)e.range=1.15;
      if(w.artId==='neo-may'&&heavy)proc({poiseMult:1.7+moon*.045,range:2.05,targets:2});
      if(w.artId==='dau-xich'&&cut&&combo===3)proc({targets:3,range:1.45,
        zone:{seconds:3.3,radius:3,dps:3+moon*.35,poisePerTick:9}});
      break;
    case 'nameless':
      if(w.artId==='bo-qua-bong'&&finish)proc({execute:{under:.22,damageMult:1.65+moon*.045}});
      if(w.artId==='quen-ten'&&parry)proc({energy:10,
        armorBreak:{seconds:4.5,amount:.23+.015*moon}});
      break;
    case 'eclipsed':
      if(w.artId==='lan-qua'&&(cut||heavy)&&Number.isFinite(sinceDodge)&&sinceDodge>=0&&sinceDodge<=.35)
        proc({damageMult:e.damageMult*(1.28+moon*.024),energy:8,targets:2,range:.5});
      if(w.artId==='mot-trang'&&cut&&combo===3)proc({bleed:{seconds:4,dps:4+moon*.40}});
      break;
    }
    if(parry&&v.gear.some(x=>x.id==='ward')){e.heal+=4;e.art||='Phù Hộ Bến'}
    if(finish&&v.gear.some(x=>x.id==='eye')){e.energy+=10;e.art||='Mắt Thủy Triều'}
    if(heavy&&v.gear.some(x=>x.id==='strap')){e.energy+=5;e.art||='Dây đeo chuông'}
  }
  e.poiseMult*=1+(v.stats.poiseBonus||0);
  const active=v.lateSummons.find(x=>x.id===move.summonId);
  if(active&&s.spent&&Number.isFinite(summonSeconds)&&summonSeconds>0&&summonSeconds<=active.duration){
    e.poiseMult*=active.perk.poiseMult+v.attributes.moon.points*.015;
    e.damageMult*=active.perk.damageMult||1;
    e.summon=active.name;
  }
  return e;
}
