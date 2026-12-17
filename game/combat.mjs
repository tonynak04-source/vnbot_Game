// Deterministic 120Hz gameplay, independent of the renderer, browser and sound.
export const STEP = 1/120;
export const TAU = Math.PI*2;
export const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
export const dist=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
const angle=(p,q)=>Math.atan2(q.x-p.x,q.z-p.z);
export const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const move=(p,dir,d)=>{p.x+=Math.sin(dir)*d;p.z+=Math.cos(dir)*d};
const contain=(p,r)=>{let d=Math.hypot(p.x,p.z);if(d>r){p.x*=r/d;p.z*=r/d}};
const reduce=(p,k,dt)=>p[k]=Math.max(0,p[k]-dt);
export const RADIUS=8.35;
export const MOVES = {
 crescent:{name:'Lưỡi liềm',shape:'arc',reach:4.3,span:2.2,wind:1.04,power:22,rest:1.22},
 lance:{name:'Xuyên tâm',shape:'lane',reach:7.65,half:1.06,wind:1.12,power:26,rest:1.35},
 bloom:{name:'Táng hoa',shape:'spot',reach:2.82,wind:1.42,power:29,rest:1.34,red:true},
 crash:{name:'Trăng vỡ',shape:'circle',reach:5.42,wind:1.22,power:30,rest:1.46,red:true},
 echo:{name:'Song liềm',shape:'arc',reach:4.65,span:2.51,wind:.92,power:19,rest:.24},
 return:{name:'Hồi đao',shape:'arc',reach:4.75,span:1.89,wind:.67,power:23,rest:.28,follow:'aftershock'},
 aftershock:{name:'Hoa tàn',shape:'spot',reach:2.65,wind:.87,power:31,rest:1.87,red:true},
 blackmoon:{name:'Nguyệt thực',shape:'ring',reach:7.3,inner:2.53,wind:1.17,power:36,rest:1.80,red:true},
 wild:{name:'Móng gió',shape:'arc',reach:3.09,span:1.38,wind:.76,power:11,rest:.95},
 knock:{name:'Tán nón',shape:'arc',reach:3.69,span:1.52,wind:.85,power:20,rest:1.20},
 fan:{name:'Nhát Quạt',shape:'circle',reach:3.72,wind:1.22,power:26,rest:1.5,red:true},
 scarf:{name:'Khăn quất',shape:'arc',reach:3.75,span:1.72,wind:.77,power:20,rest:1.01},
 river:{name:'Rẽ nước',shape:'lane',reach:8.35,half:1.37,wind:1.15,power:27,rest:1.31,red:true},
 toll:{name:'Vành chuông',shape:'arc',reach:4.74,span:1.99,wind:1.11,power:23,rest:1.10},
 tollsplit:{name:'Tiếng vọng sau chân',shape:'spot',reach:2.91,wind:.92,power:29,rest:1.59,red:true},
 tollwave:{name:'Chuông úp',shape:'ring',reach:6.12,inner:1.98,wind:1.33,power:35,rest:1.63,red:true},
 undertow:{name:'Nước kéo lùi',shape:'lane',reach:10.12,half:1.45,wind:1.02,power:28,rest:1.39,red:true},
 sliver:{name:'Lưỡi Vọng',shape:'arc',reach:4.59,span:1.73,wind:.83,power:24,rest:1.19},
 ebb:{name:'Triều rút',shape:'arc',reach:4.12,span:2.07,wind:.74,power:21,rest:.23},
 swell:{name:'Triều dâng',shape:'ring',reach:6.88,inner:2.38,wind:.92,power:32,rest:1.79,red:true},
 storm:{name:'Mạch lũ',shape:'spot',reach:3.34,wind:1.19,power:30,rest:1.31,red:true}
};
const upgradedPatterns=[['lance','return','crescent','bloom','echo'],['blackmoon','return','lance','crash','echo','bloom','blackmoon']];
const patterns=[['crescent','lance','bloom','crescent','crash'],['echo','blackmoon','lance','crash','echo','lance','blackmoon']];
const SLASH=[
 {land:.172,end:.44,power:15,cost:13,break:12,reach:3.18,lunge:.72},
 {land:.157,end:.43,power:16,cost:14,break:14,reach:3.28,lunge:.58},
 {land:.295,end:.665,power:25,cost:20,break:24,reach:3.42,lunge:.84}
];
const HEAVY={land:.438,end:.84,power:35,cost:29,break:41,reach:3.65,lunge:1.13};
const FINISHER={land:.25,end:.76,power:71,cost:0,break:0,reach:4.1,lunge:1.64};
export class Run {
 constructor(hard=false,checkpoint=''){
  this.hard=hard;this.elapsed=0;this.time=0;this.frost=0;this.blessing=checkpoint;
  this.mode=checkpoint?'battle':'path';this.outcome='';
  this.player={x:0,z:checkpoint?7:19,dir:Math.PI,hp:100,energy:100,potions:checkpoint==='leaf'?3:2,lock:0,inv:0,combo:0,chain:0,action:'idle',clock:0,walk:0,go:0,queued:'',window:0};
  const max=hard?660:475;
  this.boss={x:0,z:-1.1,dir:0,hp:max,max,poise:0,action:'idle',clock:0,duration:1.25,phase:1,seq:0,move:'',cue:0,cast:null,stunTime:0};
  this.stats={parries:0,evades:0,stuns:0,punish:0,damage:0,heals:0,combo:0};this.events=[];
 }
 emit(kind,at=this.player,info={}){this.events.push({kind,x:at.x,z:at.z,...info})}
 take(){return this.events.splice(0)}
 get limits(){return {maxHp:100,maxEnergy:100,defense:0}}
 technique(kind,combo){return {damageMult:1,poiseMult:1,heal:0,energy:0,range:0,targets:1,art:''}}
 connect(attack,kind){return}
 get gap(){return dist(this.player,this.boss)}
 get yaw(){return this.mode==='path'?0:angle(this.boss,this.player)}
 get tell(){let b=this.boss;return b.action==='wind'?clamp(b.clock/b.duration):0}
 get danger(){let b=this.boss;if(b.action!=='wind')return false;return this.contains(b.cast)}
 contains(c,p=this.player){
  const m=MOVES[c.move],x=p.x-c.x,z=p.z-c.z,d=Math.hypot(x,z);
  if(m.shape==='lane'){
   const f=x*Math.sin(c.dir)+z*Math.cos(c.dir),side=x*Math.cos(c.dir)-z*Math.sin(c.dir);
   return f>=-.62&&f<=m.reach&&Math.abs(side)<=m.half;
  }
  return d<=m.reach&&(m.shape!=='ring'||d>=m.inner)&&(m.shape!=='arc'||Math.abs(turn(c.dir,Math.atan2(x,z)))<=m.span);
 }
 restart(fromPath=false){return new Run(this.hard,fromPath?'':this.blessing)}
 command(command){
  const p=this.player;
  if(this.outcome||!command)return;
  // Dodge/deflect take precedence over optional follow-up strikes.
  if(p.window>0&&['parry','dodge'].includes(p.queued)&&!['parry','dodge'].includes(command))return;
  p.queued=command;p.window=.21;
 }
 act(name,duration){let p=this.player;p.action=name;p.clock=0;p.duration=duration;p.done=false}
 start(dx,dz){
  const p=this.player,b=this.boss,q=p.queued,defensive=q==='parry'||q==='dodge';
  if(!q||p.window<=0)return;
  const link=p.action==='cut'&&p.clock>p.duration-.11;
  if(p.action!=='idle'&&!(defensive&&p.action==='cut'&&p.clock>p.attack.land+.055)&&!(link&&(q==='cut'||q==='heavy')))return;
  let cost=0,action=q;
  if(q==='dodge')cost=Math.round(22*(this.limits.dodgeCostMult??1));
  if(q==='parry')cost=9;
  if(q==='heal'&&(!p.potions||p.hp>=this.limits.maxHp)){p.window=0;this.emit('unavailable',p,{why:p.hp>=this.limits.maxHp?'Máu đang đầy':'Không còn bình'});return}
  if(q==='cut'||q==='heavy'){
   if(q==='heavy'&&b.action==='stun'&&this.gap<5.3)action='finish';
   let n=p.chain>0?p.combo%3:0;
   const a=action==='finish'?FINISHER:q==='heavy'?HEAVY:SLASH[n];
   const gain=this.technique(action,q==='cut'?(n+1):0);
   p.attack={...a,...gain,power:Math.round(a.power*gain.damageMult),break:Math.round(a.break*gain.poiseMult+(a.break>0?(this.limits.poiseBonus??0):0)),reach:a.reach+gain.range};
   cost=p.attack.cost;
  }
  if(p.energy<cost){if(p.window<.018){this.emit('empty');p.window=0}return}
  p.energy-=cost;p.lock=cost?.43:0;p.queued='';p.window=0;
  if(q==='dodge'){
   p.slide=Math.hypot(dx,dz)>.08?Math.atan2(dx,dz):this.mode==='path'?Math.PI:p.dir+Math.PI;
   p.inv=.35;this.act('dodge',.515);this.emit('dodge',p,{dir:p.slide});return;
  }
  if(q==='heal'){p.potions--;this.act('heal',.87);this.emit('drink');return}
  if(q==='parry'){this.act('parry',.49);this.emit('guard');return}
  if(this.mode==='battle')p.dir=angle(p,b);
  this.act(action,p.attack.end);
  p.combo=q==='cut'?(p.chain>0?p.combo%3+1:1):0;p.chain=.94;
  this.stats.combo=Math.max(this.stats.combo,p.combo);
  if(action==='finish')p.inv=.72;
  this.emit('draw',p,{heavy:q==='heavy'});
 }
 stagger(){
  const b=this.boss;if(b.action==='stun'||b.action==='phase')return;
  b.action='stun';b.slide=0;b.clock=0;b.duration=2.12;b.poise=100;
  this.emit('break',b);this.stats.stuns++;this.frost=.106;
 }
 strike(){
  const p=this.player,b=this.boss,a=p.attack;
  this.emit('slash',p,{dir:p.dir,action:p.action,combo:p.combo});
  if(this.mode==='path'||this.gap>a.reach||Math.abs(turn(p.dir,angle(p,b)))>1.65||b.action==='phase')return;
  const finisher=p.action==='finish',heavy=p.action==='heavy';
  const power=Math.round(a.power*(b.action==='recover'&&!finisher?1.13:1));
  b.hp=Math.max(0,b.hp-power);
  this.frost=finisher?.158:heavy?.094:.055;
  this.emit('hit',b,{power,heavy,finisher,dir:p.dir});this.connect(a,p.action);
  if(finisher){this.stats.punish++;b.poise=0;b.action='recover';b.slide=0;b.clock=0;b.duration=.78}
  else if(b.action!=='stun')b.poise=Math.min(100,b.poise+a.break);
  if(b.hp<=0){this.outcome='win';this.emit('win',b);return}
  if(b.phase===1&&b.hp<=b.max*.51){
   b.phase=2;b.seq=0;b.poise=0;b.action='phase';b.clock=0;b.duration=2;this.emit('phase',b);return;
  }
  if(b.poise>=100&&b.action!=='stun')this.stagger();
 }
 hurt(m,c){
  const p=this.player,b=this.boss;
  if(!this.contains(c))return;
  if(p.inv>0){
   if(p.action==='dodge'){this.stats.evades++;p.energy=Math.min(this.limits.maxEnergy,p.energy+17);this.frost=.058;this.emit('evade')}
   return;
  }
  if(!m.red&&p.action==='parry'&&p.clock<=(this.hard?.20:.265)){
   this.frost=.126;this.stats.parries++;this.emit('counter');p.inv=.27;p.energy=Math.min(this.limits.maxEnergy,p.energy+37);this.connect(this.technique('parry',0),'parry');this.act('idle',0);
   b.slide=0;b.poise=Math.min(100,b.poise+(this.blessing==='flame'?82:62));
   if(b.poise>=100)this.stagger();else{b.action='recover';b.duration=1.33;b.clock=0}
   return;
  }
  const dmg=Math.round(m.power*(this.hard?1.32:1)*(1-this.limits.defense));
  p.hp=Math.max(0,p.hp-dmg);p.inv=.55;this.act('hurt',.38);p.combo=p.chain=p.window=0;p.kick=angle(b,p);
  this.stats.damage+=dmg;this.frost=.099;this.emit('wound',p,{power:dmg});
  if(p.hp<=0){this.outcome='loss';this.emit('loss')}
 }
 cast(id){
  const b=this.boss,m=MOVES[id],p=this.player;
  b.action='wind';b.clock=0;b.duration=m.wind*(this.hard?.88:1);b.move=id;b.cue=0;
  b.dir=angle(b,p);b.cast={x:b.x,z:b.z,move:id,dir:b.dir};
  if(m.shape==='spot'){b.cast.x=p.x;b.cast.z=p.z}
  this.emit('wind',b,{id});
 }
 stepBoss(dt){
  const p=this.player,b=this.boss;b.clock+=dt;
  if(b.action==='wind'){
   const m=MOVES[b.move],c=b.cast;
   if(this.tell<.52){
    b.dir=angle(b,p);c.dir=b.dir;
    if(m.shape==='spot'){c.x=p.x;c.z=p.z}
   }
   if(!b.cue&&b.duration-b.clock<=(this.hard?.20:.26)){b.cue=1;this.emit('cue',c,{red:!!m.red})}
   if(b.clock>=b.duration){
    this.emit('impact',c,{cast:{...c}});
    b.action='recover';b.duration=m.rest*(this.hard?.86:1);b.clock=0;
    b.slide=m.shape==='lane'?Math.max(0,Math.min(5.94,this.gap-1.54)):0;
    this.hurt(m,c);
   }
   return;
  }
  if(b.action==='recover'&&b.slide>0&&b.clock<.19)move(b,b.dir,b.slide*dt/.19);
  if(b.action==='stun'){if(b.clock<b.duration)return;b.poise=0}
  if(b.action==='phase'){if(b.clock<b.duration)return;this.cast('crash');return}
  if(b.action==='recover'||b.action==='stun'){
   if(b.clock<b.duration)return;
   if(b.action==='recover'&&b.duration<.4&&(b.move==='echo'||MOVES[b.move]?.follow)){this.cast(b.move==='echo'?'return':MOVES[b.move].follow);return}
   b.action='idle';b.clock=0;b.duration=b.phase===1?.54:.35;b.slide=0;
  }
  if(b.action!=='idle')return;
  b.dir=angle(b,p);
  const pattern=(this.chronicleState?.cycle>1?upgradedPatterns:patterns)[b.phase-1],next=pattern[b.seq%pattern.length],m=MOVES[next];
  const target=m.shape==='arc'?2.96:m.shape==='lane'?6.54:m.shape==='circle'?4.1:9;
  if(this.gap>target){
   move(b,b.dir,dt*((b.phase===2?2.85:2.12)+(this.gap>5?1.72:0)));
   if(b.clock>2.3&&this.gap>4.5){this.cast(this.gap>7?'bloom':'lance');b.seq++}
  }else if(b.clock>=b.duration){b.seq++;this.cast(next)}
 }
 displace(p,dx,dz){p.x+=dx;p.z+=dz}
 stepPlayer(dt,dx,dz){
  const p=this.player,b=this.boss;
  const length=Math.hypot(dx,dz);if(length>1){dx/=length;dz/=length}
  p.clock+=dt;
  for(const key of ['inv','lock','chain'])reduce(p,key,dt);
  if(p.action!=='idle'&&p.clock>=p.duration)this.act('idle',0);
  this.start(dx,dz);reduce(p,'window',dt);
  const busy=['cut','heavy','finish'].includes(p.action);
  if(!p.lock&&!busy)p.energy=Math.min(this.limits.maxEnergy,p.energy+dt*(this.hard?26:32));
  p.go=Math.min(1,length)*(p.action==='idle'?1:p.action==='heal'?.29:p.action==='parry'?.30:0);
  if(p.go){
   const speed=(this.mode==='path'?5.9:4.94)*p.go;
   this.displace(p,dx*speed*dt,dz*speed*dt);p.walk+=speed*dt;
   if(this.mode==='path'||this.mode==='world')p.dir+=turn(p.dir,Math.atan2(dx,dz))*clamp(dt*17);
  }
  if(this.mode==='battle'&&!busy)p.dir=angle(p,b);
  if(p.action==='dodge'){
   const t=clamp(p.clock/.42),t0=clamp((p.clock-dt)/.42);
   const push=3.25*((1-t0)**2-(1-t)**2);this.displace(p,Math.sin(p.slide)*push,Math.cos(p.slide)*push);
  }
  if(p.action==='hurt'){const push=dt*5.9*(1-p.clock/p.duration);this.displace(p,Math.sin(p.kick)*push,Math.cos(p.kick)*push)}
  if(p.action==='heal'&&!p.done&&p.clock>=.49){
   p.done=true;const amount=Math.min(this.limits.maxHp-p.hp,45);p.hp+=amount;this.stats.heals++;this.emit('heal',p,{amount});
  }
  if(busy){
   const a=p.attack;
   if(p.clock<=a.land&&this.gap>1.75){const push=a.lunge*dt/a.land;this.displace(p,Math.sin(p.dir)*push,Math.cos(p.dir)*push)}
   if(!p.done&&p.clock>=a.land){p.done=true;this.strike();if(this.outcome)return}
  }
 }
 update(dt,dx=0,dz=0){
  if(this.outcome)return;
  this.time+=dt;
  if(this.frost>0){this.frost=Math.max(0,this.frost-dt);return}
  const p=this.player,b=this.boss;
  this.stepPlayer(dt,dx,dz);
  if(this.outcome)return;
  if(this.mode==='path'){
   p.x=clamp(p.x,-2.19,2.19);p.z=Math.min(20,p.z);
   // Blessing is chosen by the side of the bridge actually crossed.
   if(p.z<=12.8&&!this.blessing){
    this.blessing=p.x<0?'leaf':'flame';if(this.blessing==='leaf')p.potions=3;
    this.emit('bless',p,{boon:this.blessing});
   }
   if(p.z<=7.95){this.mode='battle';this.emit('enter');b.clock=0}
   return;
  }
  this.elapsed+=dt;this.stepBoss(dt);
  contain(p,RADIUS);contain(b,RADIUS-.62);
  if(this.gap<1.69){
   const d=angle(b,p),over=1.69-this.gap;move(p,d,over*.66);move(b,d,-over*.34);
   contain(p,RADIUS);contain(b,RADIUS-.62);
  }
 }
}
