// Story/progression layer for Đầm Vọng. All irreversible transitions are owned
// by this model; the HUD and the visuals only react to its events.
import {Run,clamp,dist,MOVES,turn} from './combat.mjs';
import {actors,findings,fighters,siteAt,spawn,moveOn} from './region.mjs';
const angle=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const idset=(xs,valid)=>new Set(Array.isArray(xs)?xs.filter(id=>valid.includes(id)):[]);
const Seal=['non','ran'], Lamps=['lamp1','lamp2','lamp3'];
export const INTRO_LEN=6.7;
const introLines=[
 {until:2.25,title:'LĂNG HỒI NGUYỆT',line:'Chưng bước lên mặt trống. Vệt trăng cuối cùng lặn dưới chân.'},
 {until:4.68,title:'SEN',line:'Những cánh sen tỉnh giấc, khép lại lối về.'},
 {until:INTRO_LEN,title:'NGƯỜI GIỮ ĐẦM',line:'“Muốn đem trăng về, hãy để ta nhìn thấy lòng ngươi.”'},
];
export const Profile='vnbot.mo-trang.dam-vong.v2';
const fresh=()=>({seals:[],lanterns:[],ao:false,lit:false,lost:false,jar:false,shortcut:false,gate:false,seen:false,win:false,checkpoint:'hub'});
function sanitize(v){
 const a=fresh();
 if(!v||typeof v!=='object')return a;
 for(const k of ['ao','lit','lost','jar','shortcut','gate','seen','win'])a[k]=v[k]===true;
 a.seals=[...idset(v.seals,Seal)];a.lanterns=[...idset(v.lanterns,Lamps)];
 a.lit=a.lit&&a.lanterns.length===3;
 a.shortcut=a.shortcut&&a.jar;
 a.gate=a.gate&&a.seals.length===2;
 a.seen=a.seen&&a.gate;a.win=a.win&&a.seen;
 a.checkpoint=v.checkpoint==='arena'&&a.seen?'arena':v.checkpoint==='north'&&a.lit?'north':'hub';
 return a;
}
const runtime=(def,hard)=>({x:def.x,z:def.z,home:{x:def.x,z:def.z},dir:0,hp:Math.round(def.hp*(hard?1.27:1)),max:Math.round(def.hp*(hard?1.27:1)),
 ...def,action:'idle',clock:0,duration:.7,cast:null,phase:1,move:'',poise:0,seq:0,cue:0,slide:0,inRange:false,patience:0});
export class Expedition extends Run {
 constructor(hard=false,initial=null){
  super(hard);this.sen=this.boss;this.mode='world';this.sen.id='sen';this.sen.name='Sen, Người Giữ Đầm';this.sen.kind='sen';
  this.profile=sanitize(initial);
  this.enemies=fighters.filter(e=>!this.profile.seals.includes(e.id)).map(e=>{
   const a=runtime(e,hard);a.hp=a.max;return a
  });
  this.focus=null;this.manual=false;this.silentTarget={x:Number.MAX_VALUE,z:Number.MAX_VALUE,action:'idle',hp:0,phase:1};
  this.boss=this.silentTarget;this.landmark='';this.intro=0;
  this.combatTime=0;
  this.maxPotions=this.profile.shortcut?3:2;this.player.potions=this.maxPotions;
  this.blessing='';this.senIntro=false;
  this.stats.miniboss=0;this.stats.kills=0;
  const at=this.profile.win?spawn:this.profile.checkpoint==='north'?{x:2,z:22.9}:this.profile.checkpoint==='arena'?{x:0,z:7.25}:spawn;
  this.player.x=at.x;this.player.z=at.z;
  if(this.profile.checkpoint==='arena'&&!this.profile.win)this.enterArena(true);
 }
 get isWorld(){return this.mode==='world'}
 get active(){return this.isWorld?this.focus:this.sen}
 get zone(){return siteAt(this.player.x,this.player.z)}
 get engaged(){return this.enemies.some(e=>e.hp>0&&e.inRange)}
 get yaw(){return this.mode==='battle'?super.yaw:0}
 get introCaption(){return introLines.find(l=>this.intro<l.until)||introLines.at(-1)}
 get routeStory(){
  const q=this.profile;
  if(q.win)return 'Trăng đã trở về Đầm Vọng'
  if(q.seals.length===2)return q.gate?'Qua cổng, vào điện Sen':'Mang hai ấn đến cổng lăng';
  if(q.seals.includes('non'))return 'Lấy ấn Gương từ Rằn ở phía đông';
  if(q.seals.includes('ran'))return 'Lấy ấn Lá từ Nón ở phía tây';
  return 'Tìm ấn Lá ở Rừng Nón và ấn Gương ở Ruộng Gương';
 }
 save(){return {hard:this.hard,profile:{...this.profile,seals:[...this.profile.seals],lanterns:[...this.profile.lanterns]}}}
 change(){this.emit('save',this.player,{save:this.save()})}
 restart(restartAll=false){return new Expedition(this.hard,restartAll?null:this.profile)}
 command(command){
  if(command==='interact'){this.interact();return}
  if(command==='lock'){this.lock();return}
  if(this.mode!=='intro')super.command(command);
 }
 bound(){return {shortcut:this.profile.shortcut,gate:this.profile.gate,arena:this.profile.gate}}
 walk(p,dx,dz){moveOn(p,dx,dz,this.bound())}
 displace(p,dx,dz){if(this.isWorld)this.walk(p,dx,dz);else super.displace(p,dx,dz)}
 lock(){
  if(!this.isWorld||this.outcome)return;
  if(this.manual){this.manual=false;this.emit('free');return}
  const rivals=this.enemies.filter(e=>e.hp>0&&dist(this.player,e)<14.2);
  rivals.sort((a,b)=>dist(this.player,a)-dist(this.player,b));
  this.focus=rivals[0]||null;this.manual=!!this.focus;
  this.emit(this.manual?'lock':'emptyLock',this.player,{name:this.focus?.name});
 }
 nearest(){
  const p=this.player;let t=null,best=9.4;
  for(const e of this.enemies){
   if(e.hp<=0)continue;const d=dist(p,e)-(e.inRange?.63:0);
   if(d<best){best=d;t=e}
  }
  return t;
 }
 refreshFocus(){
  if(this.manual&&this.focus&&this.focus.hp>0&&dist(this.focus,this.player)<15.4)return;
  this.manual=false;this.focus=this.nearest();
 }
 get interaction(){
  const p=this.player,q=this.profile;
  if(!this.isWorld)return null;
  const list=[...actors,...findings];let best=3.22,item=null;
  for(const e of list){
   let ok=true;
   if(e.kind==='lantern')ok=!q.lanterns.includes(e.id);
   if(e.kind==='jar')ok=!q.jar;
   if(e.kind==='altar')ok=q.lit||q.seals.length===2;
   if(e.kind==='gate')ok=!q.gate;
   if(e.kind==='shortcut')ok=!q.shortcut;
   if(ok){let d=dist(p,e);if(d<best){best=d;item=e}}
  }
  return item;
 }
 talk(speaker,lines){
  this.emit('dialogue',this.player,{speaker,lines});
 }
 interact(){
  if(this.mode==='intro'){this.enterArena(true);return}
  const e=this.interaction;if(!e)return;
  const p=this.player,q=this.profile,ls=q.lanterns.length;
  if(e.id==='ao'){
   if(q.lit){this.talk('Áo Dài',['Đèn cháy lại rồi. Lúc đi ngang chân lăng, em có thể nghỉ dưới ngọn đèn lớn.']);return}
   if(ls===3){
    q.ao=q.lit=true;this.change();this.emit('restore',e,{name:'Ba Ngọn Đèn'});
    this.talk('Áo Dài',['Cả ba đèn đều còn nguyên!','Giờ chúng sẽ soi đường lên lăng. Thắp đèn chân lăng để có chỗ nghỉ mới.']);return
   }
   if(!q.ao){q.ao=true;this.change();this.emit('side',e,{name:'Ba Ngọn Đèn'});this.talk('Áo Dài',['Ai đó đã mang ba ngọn đèn của bến đi mất. Tối thế này, thuyền chẳng biết về đâu.','Một chiếc ở đầu đường Rừng Nón, một chiếc sâu trong rừng, chiếc còn lại bên Ruộng Gương. Em tìm giúp chị nhé?']);return}
   this.talk('Áo Dài',['Chị còn thiếu '+(3-ls)+' chiếc đèn. Dấu đèn đã hiện lên trên bản đồ.']);return;
  }
  if(e.id==='lost'){
   if(q.shortcut){this.talk('Đốm',['Lối Cầu Sậy nối từ Ruộng Gương lên thẳng chân lăng. Giữ lấy chiếc bình ấy nhé!']);return}
   if(q.jar){
    q.lost=q.shortcut=true;this.maxPotions++;p.potions++;this.change();this.emit('shortcut',e);
    this.talk('Đốm',['Vò men! Tưởng nó trôi luôn xuống đầm rồi.','Anh đã mở Cầu Sậy. Cầm thêm một bình ngọc, đường vào lăng sẽ không dễ đâu.']);return;
   }
   if(!q.lost){q.lost=true;this.change();this.emit('side',e,{name:'Vò Men Lạc'});}
   this.talk('Đốm',['Chiếc vò men xanh của anh rơi ở bờ đông Ruộng Gương. Đem về nhé. Anh biết lối tắt lên lăng.']);return;
  }
  if(e.kind==='lantern'){
   q.lanterns.push(e.id);this.emit('collect',e,{name:e.name,item:e.id});this.change();return;
  }
  if(e.kind==='jar'){
   q.jar=true;this.emit('collect',e,{name:e.name,item:e.id});this.change();return;
  }
  if(e.kind==='gate'){
   if(q.seals.length!==2){this.talk('Cổng Hồi Nguyệt',['Trên cửa có hai lỗ khảm: hình chiếc lá và mặt gương. Còn thiếu '+(2-q.seals.length)+' ấn.']);return}
   q.gate=true;this.change();this.emit('gate',e);return;
  }
  if(e.kind==='shortcut'){this.talk('Cầu Sậy',['Sợi thừng buộc cầu đã đứt. Đốm ở Bến Đèn có thể nối lại.']);return}
  if(this.engaged){this.emit('unavailable',p,{why:'Có kẻ địch ở gần · chưa thể nghỉ'});return}
  if(e.kind==='altar'&&!q.lit){this.talk('Đèn chân lăng',['Bấc đèn đã nguội. Áo Dài cần ba ngọn đèn để thắp lại lối này.']);return}
  q.checkpoint=e.kind==='altar'?'north':'hub';
  p.hp=this.limits.maxHp;p.energy=this.limits.maxEnergy;p.potions=this.maxPotions;this.change();this.emit('rest',e,{name:e.name});
 }
 enterArena(force=false){
  const p=this.player,b=this.sen,q=this.profile;
  this.boss=b;this.focus=b;this.manual=false;
  if(force){
   this.mode='battle';this.elapsed=0;b.clock=0;
   p.x=clamp(p.x,-1.5,1.5);p.z=7.25;p.dir=Math.PI;p.action='idle';p.inv=0;p.clock=0;p.window=0;
   b.dir=angle(b,p);q.checkpoint='arena';q.seen=true;
   this.emit('enter',p);this.change();
  }else{
   this.mode='intro';this.intro=0;
   p.x=clamp(p.x,-1.45,1.45);p.z=7.25;p.dir=Math.PI;
   b.x=0;b.z=-1.1;b.dir=0;
   p.action='idle';p.go=0;p.inv=0;p.clock=0;p.window=0;
   this.emit('cinematic',p);
  }
 }
 start(dx,dz){
  if(this.isWorld){
   const p=this.player;
   if(['cut','heavy'].includes(p.queued)&&this.focus&&this.gap<5.68&&p.action==='idle')p.dir=angle(p,this.focus);
   if(p.queued==='dodge'&&Math.hypot(dx,dz)<.08){
    // A neutral roll disengages a lock or rolls forward while exploring.
    const dir=this.manual&&this.focus?angle(this.focus,p):p.dir;
    dx=Math.sin(dir);dz=Math.cos(dir);
   }
  }
  super.start(dx,dz);
 }
 strike(){
  if(!this.isWorld){super.strike();return}
  const p=this.player,a=p.attack,hit=this.enemies.filter(e=>e.hp>0&&dist(p,e)<=a.reach&&Math.abs(turn(p.dir,angle(p,e)))<1.52);
  hit.sort((l,r)=>dist(p,l)-dist(p,r));
  this.emit('slash',p,{dir:p.dir,action:p.action,combo:p.combo});
  let proc=false;
  for(const e of hit.slice(0,Math.max(a.targets??1,p.action==='heavy'?2:1))){
   const f=Math.abs(turn(e.dir,angle(e,p))),stun=e.action==='stun',rest=e.action==='recover';
   if(e.kind==='non'&&f<1.33&&!stun&&!rest&&e.action!=='wind'){
    e.poise=Math.min(100,e.poise+(p.action==='heavy'?28:8));this.emit('deflect',e,{dir:p.dir});
    if(e.poise>=100)this.stun(e);
    p.energy=Math.max(0,p.energy-5);this.frost=.065;continue;
   }
   const h=p.action==='heavy',fin=p.action==='finish';
   const damage=Math.round(a.power*(rest?1.16:e.kind==='non'&&f>=1.33?1.24:1));
   this.frost=fin?.153:h?.08:.049;
   e.hp=Math.max(0,e.hp-damage);e.lastHit=this.time;
   this.emit('hit',e,{power:damage,heavy:h,finisher:fin,dir:p.dir,monster:e.id});
   if(!proc){this.connect(a,p.action);proc=true;}
   if(fin){e.poise=0;e.action='recover';e.clock=0;e.duration=.65;this.stats.punish++;}
   else if(!stun)e.poise=Math.min(100,e.poise+a.break+(f>1.32?9:0));
   if(e.hp===0){
    e.action='dead';this.stats.kills++;this.emit('faint',e,{monster:e.id});
    if(Seal.includes(e.id)&&!this.profile.seals.includes(e.id)){
     this.profile.seals.push(e.id);this.stats.miniboss++;this.emit('seal',e,{mark:e.id});this.change();
    }
   }else if(e.poise>=100)this.stun(e);
  }
 }
 stun(e){
  e.action='stun';e.clock=0;e.duration=1.95;e.poise=100;e.slide=0;
  this.stats.stuns++;this.emit('break',e);
 }
 tickEnemy(e,dt){
  if(e.hp<=0)return;
  const p=this.player,gap=dist(e,p),isLord=e.kind!=='spirit';
  if(gap>17.3||dist(e,e.home)>12){
   e.inRange=false;e.clock=0;e.action='idle';e.slide=0;e.poise=0;
   if(dist(e,e.home)>.12){
    e.dir=angle(e,e.home);moveOn(e,Math.sin(e.dir)*2.3*dt,Math.cos(e.dir)*2.3*dt,this.bound());
   }
   return;
  }
  if(gap<(isLord?8.6:6.8))e.inRange=true;
  if(!e.inRange){e.dir=angle(e,p);return}
  e.clock+=dt;
  if(e.action==='stun'){if(e.clock<e.duration)return;e.poise=0;e.action='recover';e.clock=0;e.duration=.36;return}
  if(e.action==='wind'){
   const m=MOVES[e.move],c=e.cast;
   if(e.clock<e.duration*.57){e.dir=c.dir=angle(e,p)}
   const hot=this.hard?.20:.246;
   if(!e.cue&&e.duration-e.clock<hot){e.cue=1;this.emit('cue',e,{red:!!m.red})}
   if(e.clock>=e.duration){
    this.emit('impact',e,{cast:{...c}});
    e.action='recover';e.duration=m.rest;e.clock=0;e.slide=e.move==='river'?Math.min(m.reach,gap+.65):0;
    let h=this.boss;this.boss=e;this.hurtField(e,m,c);this.boss=h;
   }
   return;
  }
  if(e.action==='recover'){
   if(e.slide&&e.clock<.31){
    const n=e.slide*(1.58-1.12*(e.clock/.31))*dt/.31;
    this.walk(e,Math.sin(e.dir)*n,Math.cos(e.dir)*n);
   }
   if(e.clock<e.duration)return;
   e.action='idle';e.clock=0;e.slide=0;
  }
  e.dir+=turn(e.dir,angle(e,p))*clamp(dt*(e.kind==='non'?3.9:9.5));
  const order=e.kind==='non'?['knock','knock','fan']:e.kind==='ran'?['river','scarf','scarf','river']:['wild'];
  const id=order[e.seq%order.length],m=MOVES[id];
  if(gap>(id==='river'?6.42:m.reach*.83)){
   const speed=(e.kind==='ran'?3.57:e.kind==='non'?1.68:2.32)*dt;
   this.walk(e,Math.sin(e.dir)*speed,Math.cos(e.dir)*speed);
  }else if(e.clock>(isLord?.45:.63)){
   e.seq++;e.action='wind';e.clock=0;e.duration=m.wind*(this.hard?.88:1);e.cue=0;e.dir=angle(e,p);
   e.cast={x:e.x,z:e.z,dir:e.dir,move:id};e.move=id;this.emit('wind',e,{id});
  }
  if(gap<1.25){
   const n=(1.25-gap)*.64,a=angle(e,p);this.displace(p,Math.sin(a)*n,Math.cos(a)*n);
  }
 }
 hurtField(e,m,c){
  const p=this.player;
  if(!this.contains(c))return;
  if(p.inv>0){
   if(p.action==='dodge'){this.stats.evades++;this.frost=.052;p.energy=Math.min(this.limits.maxEnergy,p.energy+17);this.emit('evade')}
   return;
  }
  if(!m.red&&p.action==='parry'&&p.clock<=(this.hard?.204:.265)){
   this.frost=.111;this.stats.parries++;p.inv=.29;p.energy=Math.min(this.limits.maxEnergy,p.energy+35);this.connect(this.technique('parry',0),'parry');this.act('idle',0);this.emit('counter');
   if(e.kind==='spirit'){
    e.hp=Math.max(0,e.hp-18);this.emit('hit',e,{power:18,dir:p.dir,monster:e.id});
    if(e.hp<=0){this.stats.kills++;e.action='dead';this.emit('faint',e,{monster:e.id});return;}
   }
   e.poise=Math.min(100,e.poise+63);
   if(e.poise>=100)this.stun(e);
   else{e.action='recover';e.clock=0;e.duration=1.22;e.slide=0;}
   return;
  }
  super.hurt(m,c);
 }
 onSenFell(){this.profile.win=true;this.change()}
 update(dt,dx=0,dz=0){
  if(this.mode==='intro'){
   this.intro+=dt;if(this.intro>=INTRO_LEN)this.enterArena(true);return;
  }
  if(this.mode==='battle'){
   const before=this.outcome;super.update(dt,dx,dz);
   if(!before&&this.outcome==='win')this.onSenFell();
   return;
  }
  if(this.outcome)return;
  this.time+=dt;this.combatTime+=this.engaged?dt:0;this.elapsed=this.combatTime;
  if(this.frost>0){this.frost=Math.max(0,this.frost-dt);return;}
  this.refreshFocus();this.boss=this.focus||this.silentTarget;
  this.stepPlayer(dt,dx,dz);
  for(const e of this.enemies){this.tickEnemy(e,dt);if(this.outcome)break}
  const p=this.player,q=this.profile;
  if(q.gate&&p.z<8.1&&Math.abs(p.x)<1.95&&!q.win)this.enterArena(q.seen);
  const z=this.zone;
  if(this.landmark!==z.name){this.landmark=z.name;this.emit('region',p,{name:z.name});}
 }
}
