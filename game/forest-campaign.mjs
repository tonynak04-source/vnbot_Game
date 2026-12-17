// Chương II host; never conflate the permanent quest ledger, current layer,
// transient combat or startup/import controls.
import {Campaign,Profile,LegacyProfile} from './campaign.mjs';
import {dist,clamp,turn,MOVES} from './combat.mjs';
import {createChuong,enterChuong,canEnterChuong,chuongRespawn,chuongEntrance,chuongHeightAt,chuongRoomAt,
 chuongScene,chuongHaunt,nearestChuong,chuongDefeat,chuongInteract,moveChuong} from './chuong-world.mjs';
import {createForestRpg,forestRpgView,forestRpgStats,forestRewardDelta,equipForestRpg,upgradeForestRpg,
 buyForestRpg,activateForestSummon,restForestRpg,strikeForestRpg} from './forest-rpg.mjs';
import {FOREST_MOVES,ForestEncounters} from './forest-combat.mjs';
export {Profile,LegacyProfile};

Object.assign(MOVES,FOREST_MOVES);
const angle=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const runtime=(e,hard)=>{
 const max=Math.round(e.hp*(hard?1.20:1));
 return {...e,home:{x:e.x,z:e.z},dir:0,hp:max,max,action:'idle',phase:1,seq:0,clock:0,duration:.7,
  cue:0,slide:0,poise:0,move:'',inRange:false,cast:null};
};
const RESET=Object.freeze({action:'idle',clock:0,duration:.62,go:0,combo:0,chain:0,queued:'',window:0,inv:.48,walk:0});
const AT=Object.freeze({
 canopy:{layer:'canopy',x:-24,z:39,dir:Math.PI},
 well:{layer:'well',x:25,z:43.5,dir:Math.PI},
});
const foyer={x:chuongEntrance.x+.35,z:chuongEntrance.z+1.09,dir:2.62};
const wardedIds=['ford-curse','mirror-curse'];

export class ForestCampaign extends Campaign {
 constructor(hard=false,loaded=null,rawRpg=null,options={}){
  super(hard,loaded,rawRpg,options);
  this.chuong=createChuong(this.profile,loaded?.chuong);
  this.forester=new Map();this.forestChoice=null;this.summonSeconds=0;this.summonAt=null;
  this.haunts=Object.freeze(this.chuong.mask==='shatter'&&Array.isArray(loaded?.haunts)
   ?wardedIds.filter(id=>loaded.haunts.includes(id)):[]);
  this.forestStarted=loaded?.forestStarted===true||loaded?.forestTravel==='field';
  this.enteredSession=this.forestStarted;
  if(!this.chuong.available)return;
  this.forestRpg=createForestRpg(this.rpg,this.chuong,loaded?.forestRpg);
  this._limits=forestRpgStats(this.forestRpg);
  this.fill();
  this.installHaunts();
  if(loaded?.forestTravel==='field'){
   if(!options.respawn&&AT[this.chuong.layer])this.warp(this.chuong.patient==='carry'?{layer:'canopy',x:-37,z:10,dir:1.56}:AT[this.chuong.layer]);
   else{
    const go=chuongRespawn(this.chuong);
    this.chuong=go.state;this.warp(go.warp);
   }
  }else if(loaded?.forestTravel==='threshold'||!loaded?.forestTravel&&this.profile.win){
   if(options.respawn&&this.profile.vow==='return'&&this.profile.checkpoint==='bellRest'){
    this.warp({realm:'crypt',x:-33.02,z:-11.63,dir:.8});
   }else if(options.respawn&&this.profile.checkpoint==='crypt'){
    this.warp({realm:'crypt',x:-16.4,z:12.8,dir:Math.PI});
   }else this.warp({realm:'crypt',...foyer});
  }else if(options.respawn&&this.profile.win){
   this.player.x=this.profile.checkpoint==='senShore'?0:this.profile.checkpoint==='north'?2:0;
   this.player.z=this.profile.checkpoint==='senShore'?5.7:this.profile.checkpoint==='north'?22.9:71.2;
  }
  if(!options.respawn)this.restoreVitals(loaded?.vitals);
 }
 get chapter(){return this.realm==='chuong'?2:1}
 get floorY(){return this.realm==='chuong'?chuongHeightAt(this.player.x,this.player.z,this.chuong):0}
 get view(){return this.forestRpg?forestRpgView(this.forestRpg):super.view}
 get zone(){return this.realm==='chuong'?chuongRoomAt(this.player,this.chuong)??{name:'Rừng Chuông Mù'}:super.zone}
 get atMerchant(){return this.realm==='chuong'&&!this.engaged&&this.isWorld&&dist(this.player,{x:5,z:67})<2.76}
 get atForge(){
  if(this.realm!=='chuong')return super.atForge;
  return !!this.chuong.rescue&&this.chuong.layer==='forest'&&!this.engaged&&dist(this.player,{x:-7,z:69})<2.87;
 }
 get recoveryName(){return this.realm==='chuong'?(this.chuong.checkpoint==='grave'?'đèn Mộ Không Tên':this.chuong.checkpoint==='hammock'?'võng trên tán tre':'đèn Bến Tro'):''}
 get interaction(){
  if(!this.isWorld)return null;
  if(this.realm==='chuong')return nearestChuong(this.player,this.chuong);
  if(this.realm==='crypt'&&this.chuong?.available&&!this.outcome&&dist(this.player,chuongEntrance)<2.65)return chuongEntrance;
  return super.interaction;
 }
 get actionAim(){
  const site=this.interaction;if(!site)return '';
  if(site.id==='fork')return this.chuong.tone==='east'?'Mở lối tây · tán tre':'Mở lối đông · giếng';
  return site.name;
 }
 save(){
  const bundle=super.save();
  if(this.chuong?.available){
   bundle.profile.chuong=this.chuong;
   bundle.profile.forestRpg=this.forestRpg;
   bundle.profile.forestTravel=this.realm==='chuong'?'field':this.realm==='crypt'?'threshold':'surface';
   bundle.profile.forestStarted=this.forestStarted;
   bundle.profile.haunts=this.haunts;
  }
  return bundle;
 }
 restart(all=false){return new ForestCampaign(this.hard,all?null:this.save().profile,all?null:this.rpg,{respawn:!all})}
 fill(){
  const p=this.player;p.hp=this.limits.maxHp;p.energy=this.limits.maxEnergy;p.potions=this.maxPotions;
 }
 technique(kind,combo){return this.forestRpg?strikeForestRpg(this.forestRpg,{kind,combo,summonSeconds:this.summonSeconds}):super.technique(kind,combo)}
 updateRpg(next){
  if(!this.forestRpg)return super.updateRpg(next);
  if(next===this.rpg)return false;
  return this.applyRpg(createForestRpg(next,this.chuong,this.forestRpg),next);
 }
 applyRpg(next,base=this.rpg,save=true){
  if(next===this.forestRpg&&base===this.rpg)return false;
  const before=this.limits,p=this.player;
  this.rpg=base;this.forestRpg=next;this._limits=forestRpgStats(next);
  p.hp=p.hp>0?clamp(this.limits.maxHp-(before.maxHp-p.hp),1,this.limits.maxHp):0;
  p.energy=clamp(this.limits.maxEnergy-(before.maxEnergy-p.energy),0,this.limits.maxEnergy);
  if(save)this.change();
  return true;
 }
 refreshLedger(at){
  if(!this.chuong.available)return;
  const prev=this.forestRpg,next=createForestRpg(this.rpg,this.chuong,prev);
  this.applyRpg(next,this.rpg,false);
  if(prev)for(const x of forestRewardDelta(prev,next))this.emit('loot',at,{name:x.name,id:x.id});
 }
 equip(id){
  if(!this.forestRpg)return super.equip(id);
  if(this.engaged||!this.isWorld||this.outcome)return {ok:false,text:'Không đổi vũ khí khi đang giao chiến.'};
  const ok=this.applyRpg(equipForestRpg(this.forestRpg,id));
  if(ok)this.emit('equip',this.player,{name:this.view.weapon.name});
  return {ok,text:ok?'Đã trang bị '+this.view.weapon.name:'Vũ khí đang giữ nguyên.'};
 }
 temper(id){
  if(!this.forestRpg)return super.temper(id);
  if(!this.atForge||!this.isWorld||this.outcome)return {ok:false,text:'Cần đến lò rèn đang đỏ lửa.'};
  const ok=this.applyRpg(upgradeForestRpg(this.forestRpg,id));
  if(ok)this.emit('temper',this.player);
  return {ok,text:ok?'Đã tôi lại lưỡi. Sát thương tăng.':'Chưa đủ vật liệu, hoặc vũ khí đã đạt giới hạn.'};
 }
 buy(id){
  if(!this.forestRpg||!this.atMerchant||this.outcome)return {ok:false,text:'Chỉ đổi hàng khi đang đứng cạnh Bà Lựu.'};
  const ok=this.applyRpg(buyForestRpg(this.forestRpg,id));
  if(ok)this.emit(id==='settle'?'memory':'collect',this.player,{name:id==='settle'?'Bà Lựu đã gạch sổ nợ.':'Món đổi từ Bà Lựu',item:'market'});
  return {ok,text:ok?id==='settle'?'Bà Lựu đã gạch sổ nợ. Các món hàng lại mở.':'Món đồ đã vào túi, đồng đã trả.':this.view.account?.debt&&!this.view.account.settled?this.view.account.line:'Thiếu đồng chuông hoặc món đã hết.'};
 }
 installHaunts(){
  for(const a of chuongHaunt(this.chuong)){
   if(!this.haunts.includes(a.id)&&!this.surfaceEnemies.some(e=>e.id===a.id))this.surfaceEnemies.push(runtime(a,this.hard));
  }
 }
 continueForest(){
  if(!this.chuong?.available)return false;
  this.outcome='';this.warp({realm:'crypt',...foyer});
  const g=enterChuong(this.profile,{...this.player,realm:'crypt'},this.chuong);
  return this.applyWorld(g,chuongEntrance);
 }
 enterForest(){
  if(this.realm!=='crypt'||this.outcome)return false;
  return this.applyWorld(enterChuong(this.profile,{...this.player,realm:'crypt'},this.chuong),chuongEntrance);
 }
 wipeEngagement(){
  const on=this.enemies??[];
  for(const e of on) if(e.hp>0){e.inRange=false;e.action='idle';e.cast=null;e.cue=0;e.slide=0;}
  this.focus=null;this.manual=false;this.boss=this.silentTarget;this.forestChoice=null;
  this.landmark='';
 }
 warp(p){
  if(!p)return;
  const before=this.realm;
  this.wipeEngagement();
  this.mode='world';this.outcome='';
  this.realm=p.realm??'chuong';
  Object.assign(this.player,RESET,{x:p.x,z:p.z,dir:p.dir,layer:p.layer??null});
  if(this.realm==='crypt')this.enemies=this.cryptEnemies;
  else if(this.realm==='surface'){this.installHaunts();this.enemies=this.surfaceEnemies;}
  else this.refreshFighters();
  this.visualTransit=before===this.realm?'layer':'realm';
  if(this.realm!=='chuong')this.summonSeconds=0;
 }
 refreshFighters(){
  if(this.realm!=='chuong')return;
  const before=this.enemies??[];
  const ids=chuongScene(this.chuong).fighters;
  this.enemies=ids.map(e=>{
   let a=this.forester.get(e.id);
   if(!a){a=runtime(e,this.hard);this.forester.set(e.id,a);}
   return a;
  });
  // A just-fallen foe remains for its authored animation, not for targeting.
  for(const e of before)if(e.layer===this.chuong.layer&&e.hp===0&&this.time-(e.lastHit??-60)<1.25&&!this.enemies.includes(e))
   this.enemies.push(e);
  this.refreshFocus();this.boss=this.focus??this.silentTarget;
 }
 walk(p,dx,dz){if(this.realm==='chuong')moveChuong(p,dx,dz,this.chuong);else super.walk(p,dx,dz);}
 command(cmd){
  if(cmd==='summon'){this.summon();return}
  super.command(cmd);
 }
 interact(){
  if(this.realm!=='chuong'){
   const at=this.interaction,from=this.events.length;
   if(at?.id==='forest-entry'){this.enterForest();return}
   super.interact();
   if(this.profile.win&&!this.chuong?.available){
    this.chuong=createChuong(this.profile);
    this.refreshLedger(this.player);this.change();
   }
   if(this.forestRpg&&this.events.slice(from).some(e=>e.kind==='rest'))this.restGuardian();
   if(this.chuong?.mask==='shatter'&&this.realm==='surface'&&at?.id==='ao'){
    const e=this.events.slice(from).find(e=>e.kind==='dialogue');
    if(e)e.lines.push(this.haunts.length===2?'Hai giọng lạ đã thôi gọi ngoài đầm. Chị vẫn treo đèn cho người về muộn.'
     :'Chị nghe tiếng mở cửa ngoài bến. Nhờ em đi qua Bến Đèn và Ruộng Gương xem ai vẫn đang gọi.');
   }
   return;
  }
  if(this.outcome||!this.isWorld)return;
  const item=this.interaction;if(!item)return;
  this.applyWorld(chuongInteract(this.chuong,this.player,item.id,'',this.engaged),item);
 }
 chooseForest(decision=''){
  const ask=this.forestChoice;this.forestChoice=null;
  if(!ask||!decision||!ask.options.some(x=>x.id===decision)||this.realm!=='chuong'||this.outcome)return false;
  const item=chuongScene(this.chuong).markers.find(x=>x.id===ask.id);
  return this.applyWorld(chuongInteract(this.chuong,this.player,ask.id,decision,this.engaged),item??this.player);
 }
 cancelChoice(){this.forestChoice=null;this.choiceOpen=false;}
 applyWorld(result,at=this.player){
  if(!result?.ok){
   if(result?.reason)this.emit('unavailable',at,{why:result.reason});
   return false;
  }
  const before=this.chuong,changed=before!==result.state;
  this.chuong=result.state;
  if(result.warp){if(!result.warp.realm)this.forestStarted=true;this.warp(result.warp);}
  else if(changed){this.installHaunts();this.refreshFighters();}
  this.refreshLedger(at);
  if(changed||result.warp)this.change();
  for(const event of result.events){
   if(event.kind==='faint')continue;  // common combat already emitted it
   if(event.kind==='choice')this.forestChoice=event;
   if(event.kind==='rest'){this.fill();this.restGuardian();this.change();}
   if(event.kind==='chapter-win'){
    this.outcome='win';this.emit('win',at,{chapter:2});continue;
   }
   if(event.kind==='cross-realm'){
    this.emit('cross-realm',at,{realm:this.realm});
    if(this.realm==='chuong'&&!this.enteredSession){
     this.enteredSession=true;
     this.talk('Bến Tro',['Bên này nước tối, mà có tiếng guốc ai vừa bước qua.',
      'Hai đường rừng cùng vướng vào một sợi chuông. Gõ ở cổng để tìm đường trước.']);
    }
    continue;
   }
   this.emit(event.kind,at,event);
  }
  return true;
 }
 restGuardian(){
  this.summonSeconds=0;this.summonAt=null;
  if(this.forestRpg)this.applyRpg(restForestRpg(this.forestRpg));
 }
 summon(){
  if(!this.forestRpg||this.realm!=='chuong'||this.outcome||!this.isWorld)return false;
  const target=this.enemies.filter(x=>x.hp>0&&x.inRange).sort((a,b)=>dist(a,this.player)-dist(b,this.player))[0];
  const r=activateForestSummon(this.forestRpg,{armed:!!this.chuong.mask,inCombat:!!target,alive:this.player.hp>0});
  if(!r.ok){this.emit('unavailable',this.player,{why:this.view.summons?.length?'Chỉ gọi Nón khi giao chiến; nghỉ tại đèn để nạp lượt.':'Chưa có ai đáp tiếng chuông.'});return false;}
  this.applyRpg(r.state,this.rpg,false);
  this.summonSeconds=r.duration;
  this.summonAt={x:this.player.x,z:this.player.z,dir:this.player.dir};
  const p=this.player;p.hp=Math.min(this.limits.maxHp,p.hp+r.perk.heal);this.change();
  this.emit('summon',p,{name:'Nón Khuyết đáp lời',seconds:r.duration});return true;
 }
 recordRewards(events){
  super.recordRewards(events);
  if(!this.chuong?.available)return;
  for(const e of events)if(e.kind==='faint'){
   const id=e.monster;
   if(this.realm==='chuong'){
    const foe=this.forester.get(id);
    if(foe&&foe.hp===0)this.applyWorld(chuongDefeat(this.chuong,this.player,foe),foe);
   }else if(this.chuong.mask==='shatter'&&wardedIds.includes(id)&&!this.haunts.includes(id)){
    this.haunts=Object.freeze([...this.haunts,id]);
    this.change();
    if(this.haunts.length===2)this.emit('reveal',e,{name:'Tiếng oan ở Đầm Vọng đã lặng'});
   }
  }
 }
 update(dt,dx=0,dz=0){
  if(this.forestRpg&&this.realm==='chuong'){
   this.summonSeconds=Math.max(0,this.summonSeconds-dt);
   if(this.summonAt&&this.summonSeconds>0){
    const at=this.summonAt,p=this.player,target=this.focus&&this.focus.hp>0?this.focus:p;
    const tx=p.x-1.65*Math.cos(p.dir),tz=p.z+1.65*Math.sin(p.dir);
    at.x+=(tx-at.x)*clamp(dt*3.4);at.z+=(tz-at.z)*clamp(dt*3.4);at.dir=angle(at,target);
   }
  }
  super.update(dt,dx,dz);
 }
 tickEnemy(e,dt){
  const config=this.realm==='chuong'&&ForestEncounters[e.role];
  if(!config){
   if(this.realm==='chuong'&&e.hp>0&&dist(e,this.player)>17.3){
    if(e.inRange||e.action!=='idle'){e.inRange=false;e.action='idle';e.cast=null;e.slide=0;e.cue=0;}
    const h=dist(e,e.home);if(h>.16){e.dir=angle(e,e.home);this.walk(e,Math.sin(e.dir)*2.5*dt,Math.cos(e.dir)*2.5*dt);}
    return;
   }
   super.tickEnemy(e,dt);return;
  }
  if(e.hp<=0)return;
  const p=this.player,gap=dist(e,p);
  if(gap<config.aggression&&!e.inRange){
   e.inRange=true;e.clock=0;e.action='idle';e.duration=1.02;
   this.emit('major',e,{name:e.name,kind:e.kind});
  }
  if(!e.inRange)return;
  if(gap>20||dist(e,e.home)>13.6){
   e.inRange=false;e.action='idle';e.slide=e.cue=0;
   e.dir=angle(e,e.home);this.walk(e,Math.sin(e.dir)*dt*2.8,Math.cos(e.dir)*dt*2.8);
   return;
  }
  e.clock+=dt;
  if(e.phase===1&&e.hp<e.max*config.change&&e.action!=='stun'){
   e.phase=2;e.clock=e.cue=e.poise=e.seq=0;e.action='phase';
   this.emit('forest-phase',e,{id:e.id,name:config.intro});return;
  }
  if(e.action==='phase'){
   if(e.clock>1.34)this.castEnemy(e,config.opening);
   return;
  }
  if(e.action==='wind'){
   const m=MOVES[e.move],c=e.cast;
   if(e.clock<e.duration*(m.shape==='spot'?.53:.44)){
    e.dir=c.dir=angle(e,p);
    if(m.shape==='spot'){c.x=p.x;c.z=p.z;}
   }
   if(!e.cue&&e.duration-e.clock<=(this.hard?.19:.26)){e.cue=1;this.emit('cue',c,{red:!!m.red})}
   if(e.clock>=e.duration){
    e.action='recover';e.clock=0;e.duration=m.rest;e.slide=e.move==='pursuer'?clamp(gap-1.17,0,6.38):0;
    this.emit('impact',c,{cast:{...c}});
    const b=this.boss;this.boss=e;this.hurtField(e,m,c);this.boss=b;
   }
   return;
  }
  if(e.action==='stun'){
   if(e.clock<e.duration)return;
   e.poise=0;e.clock=0;e.duration=.47;e.action='recover';e.slide=0;e.move='';
   return;
  }
  if(e.action==='recover'){
   if(e.slide>0&&e.clock<.25)this.walk(e,Math.sin(e.dir)*e.slide*dt/.25,Math.cos(e.dir)*e.slide*dt/.25);
   if(e.clock<e.duration)return;
   const again=MOVES[e.move]?.follow;
   if(again&&e.duration<.6){this.castEnemy(e,again);return}
   e.action='idle';e.clock=0;e.duration=e.phase===2?.27:.52;
  }
  e.dir+=turn(e.dir,angle(e,p))*clamp(dt*(e.role==='hunt'?9.4:5.2));
  const order=e.phase===1?config.one:config.two,next=order[e.seq%order.length],m=MOVES[next];
  const ok=m.shape==='lane'?Math.min(9.6,m.reach-.85):m.shape==='spot'?8.15:m.shape==='ring'?6.05:m.reach*.84;
  if(e.clock>=e.duration&&(gap<=ok||e.clock>3.3&&gap<11)){
   e.seq++;this.castEnemy(e,gap>ok?(e.role==='hunt'?'pursuer':e.role==='lord'?'mirage':e.role==='secret'?'castoff':e.role==='smith'?'kiln':'shieldEcho'):next);
  }else if(gap>ok){
   const v=config.speed*dt*(e.phase===2?1.17:1);
   this.walk(e,Math.sin(e.dir)*v,Math.cos(e.dir)*v);
  }
  if(gap<1.42){const d=(1.42-gap)*.68,a=angle(e,p);this.displace(p,Math.sin(a)*d,Math.cos(a)*d);}
 }
}
