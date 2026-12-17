// Standalone five-region runtime layered onto the tested two-region game.
// Only visible E interactions and actual HP=0 events write the chronicle.
import {ForestCampaign,Profile,LegacyProfile} from './forest-campaign.mjs';
import {dist,turn,clamp,MOVES} from './combat.mjs';
import {chuongEntrance,chuongRespawn} from './chuong-world.mjs';
import {LATE_REGIONS,LATE_LOWER_MARKERS,lateScene,lateLowerScene,createLateWorld,lateSave,lateSpawn,lateRoomAt,
 lateHeightAt,lateIntent,lateDefeat,nearestLate,moveLate} from './late-world.mjs';
import {createObservedLedger} from './late-ledger.mjs';
import {lateWords,lateChoices,lateArrival,lateEncounter,lateHint,lateJournal,lateOutcome} from './late-quests.mjs';
import {createLateRpg,lateRpgView,lateRpgStats,equipLateRpg,unequipLateRpg,upgradeLateRpg,buyLateRpg,craftLateRpg,
 allocateLateRpg,chooseLateArt,chooseLateSummon,activateLateSummon,restLateRpg,strikeLateRpg,lateRewardDelta} from './late-rpg.mjs';
import {LATE_MOVES,LATE_ENCOUNTERS,lateMove} from './late-combat.mjs';
export {Profile,LegacyProfile};
Object.assign(MOVES,LATE_MOVES);
const DAM='dam-vong',FOREST='rung-chuong-mu';
const rot=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const service=(ok,text)=>({ok,text});
const coords=(p,region)=>({x:p.x,z:p.z,y:p.y,region});
const permits=obj=>!!obj&&typeof obj==='object';
const derive=(d,hard,cycle)=>{
 const max=Math.round(d.hp*(hard?1.17:1)*(cycle>1?1.13:1));
 return {...d,home:{x:d.x,z:d.z,y:d.y},dir:0,hp:max,max,action:'idle',phase:1,seq:0,clock:0,duration:.83,
  cue:0,slide:0,poise:0,move:'',inRange:false,cast:null};
};
const reason={
 'too-far-or-hidden':'Đến gần dấu sáng để chạm.',
 engaged:'Bóng địch còn ở gần. Ra khỏi trận trước.',
 'route-locked':'Đường chưa mở. Xem việc đang dở trong nhật ký.',
 missing:'Chưa đủ dấu tích. Xem việc đang dở trong nhật ký.',
 'stale-fight':'Trận đánh đã rời khỏi nơi này.',
 'wrong-crossing':'Lối đi không nối tới khu này.',
 'already-done':'Dấu tích này đã được ghi.',
 'world-proof':'Chưa đủ bằng chứng để ghi mốc.',
};

export class LateCampaign extends ForestCampaign{
 constructor(hard=false,loaded=null,rawRpg=null,options={}){
  super(hard,loaded,rawRpg,options);
  this.areas=new Map();this.lateFoes=new Map();this.lateChoice=null;this.dusk=null;this.lateWin=null;
  this.artZone=null;this.artSummon='';this.guardCounter=null;this.chilled=null;this.lastDodgeAt=-100;
  this.observed=null;this.late=null;this.lateRpg=null;
  this.origins=[];
  for(const record of (Array.isArray(loaded?.lateOrigins)?loaded.lateOrigins:[]).slice(0,5)){
   if(!Number.isInteger(record?.cycle)||record.cycle<1||record.cycle>5||this.origins.some(a=>a.cycle===record.cycle))continue;
   const copy=new ForestCampaign(hard,record.save?.profile,record.save?.rpg);
   if(copy.chuong?.win)this.origins.push({cycle:record.cycle,save:copy.save(),copy});
  }
  if(!this.chuong?.win&&!loaded?.lateLedger)return;
  if(!this.chuong?.win&&!this.origins.length)return;
  for(const p of (Array.isArray(loaded?.lateAreas)?loaded.lateAreas:[]).slice(0,8)){
   if(permits(p)&&p.version===1&&(LATE_REGIONS[p.region]||LATE_LOWER_MARKERS[p.region]))this.areas.set(p.region,p);
  }
  this.initLedger(loaded?.lateLedger);
  if(!this.late)return;
  this.syncLateRpg(loaded?.lateRpg,true);
  const inLate=Boolean(LATE_REGIONS[this.late.region]);
  if(inLate){
   const at=lateSpawn(this.late,{rest:!!options.respawn});
   if(at)this.lateWarp(at,false);
  }else if(loaded?.lateLedger){
   // Preserve the V2 checkpoint system when exploring below the five new regions.
   if(this.late.region===FOREST&&this.realm!=='chuong'){
    const x=chuongRespawn(this.chuong);
    this.chuong=x.state;this.warp(x.warp);
   }else if(this.late.region===DAM&&this.realm==='chuong'&&this.chronicleState.completed.includes(FOREST)){
    // During NG+, the late ledger stays at Dam until this Forest rite is earned.
    // Before then, preserve the actual Forest checkpoint from the lower campaign.
    const at=lateSpawn(this.late);this.warp({realm:at?.realm??'surface',...(at??{x:0,z:69.6,dir:Math.PI})});
   }
   this.installLower();
  }
  if(options.respawn)this.fill();
  else this.restoreVitals(loaded?.vitals);
 }
 initLedger(saved){
  if(this.observed)return !!this.late;
  if(!this.chuong.win&&!this.origins.length)return false;
  if(this.chuong.win&&!this.origins.some(a=>a.cycle===1))this.captureOrigin(1);
  this.observed=createObservedLedger({profile:this.profile,chuong:this.chuong,haunts:this.haunts,saved,
   origins:this.originProofs()});
  this.refreshLate();
  return !!this.late;
 }
 originProofs(){
  return this.origins.map(o=>({cycle:o.cycle,profile:o.copy.profile,chuong:o.copy.chuong,haunts:o.copy.haunts}));
 }
 captureOrigin(cycle){
  if(!this.chuong.win||this.origins.some(o=>o.cycle===cycle))return;
  const save=super.save();
  const copy=new ForestCampaign(this.hard,save.profile,save.rpg);
  if(copy.chuong.win)this.origins.push({cycle,save,copy});
 }
 get carriedForest(){
  return this.chronicleState?.cycle>1?(this.origins[0]?.copy?.forestRpg??this.forestRpg):this.forestRpg;
 }
 get chronicleState(){return this.observed?.state??null}
 get chronicle(){return this.observed?.api??null}
 get chapter(){
  const index=['kinh-thanh-tro','thien-son-vo','bien-guong','dia-cung-vo-danh','nguyet-dai'].indexOf(this.late?.region);
  return this.realm==='late'&&index>=0?index+3:super.chapter;
 }
 get floorY(){return this.realm==='late'?this.groundY(this.player.x,this.player.z):super.floorY}
 groundY(x,z){return this.realm==='late'?lateHeightAt(x,z,this.late):super.floorY;}
 get zone(){return this.realm==='late'?lateRoomAt(this.player,this.late)??{name:lateScene(this.late)?.name??'Thất Vực'}:super.zone;}
 get view(){return this.lateRpg?lateRpgView(this.lateRpg):super.view}
 // Forest trades and its summons use the live forest ledger, not carried loot.
 get shopView(){return this.realm==='chuong'?super.view:this.view}
 get hint(){return this.late&&this.realm==='late'?lateHint(this.chronicle,this.chronicleState):''}
 get journal(){return this.late&&this.realm==='late'?lateJournal(this.chronicle,this.chronicleState):null}
 get atForge(){
  if(this.realm!=='late')return super.atForge;
  if(this.engaged||!this.isWorld)return false;
  return this.view.forge&&lateScene(this.late).actors.some(a=>a.id===this.view.forge&&this.close(a));
 }
 get atMerchant(){
  if(this.realm!=='late')return super.atMerchant;
  if(this.engaged||!this.isWorld)return false;
  return this.view.shop&&lateScene(this.late).actors.some(a=>a.id===this.view.shop&&a.kind==='merchant'&&this.close(a));
 }
 close(a){return dist(a,this.player)<2.76&&Math.abs((a.y??0)-this.floorY)<2.7}
 get recoveryName(){
  return this.realm==='late'?(lateScene(this.late)?.findings.find(a=>a.id===this.late.checkpoint)?.name||this.late.arrival):super.recoveryName;
 }
 threatens(e){
  if(e.hp<=0||!e.inRange)return false;
  if(this.realm!=='late')return true;
  const p=this.player,gap=dist(e,p),height=Math.abs((e.y??0)-this.floorY);
  if(height>2.72)return false;
  if(e.action==='wind'&&e.cast&&this.contains(e.cast,p))return true;
  return gap<(LATE_ENCOUNTERS[e.role]?11.8:8.45);
 }
 get engaged(){return this.realm==='late'?this.enemies.some(e=>this.threatens(e)):super.engaged}
 nearest(){
  if(this.realm!=='late')return super.nearest();
  const p=this.player,y=this.floorY;let next=null,best=9.4;
  for(const e of this.enemies){
   if(e.hp<=0||Math.abs((e.y??0)-y)>2.76)continue;
   const d=dist(e,p);if(d<best){best=d;next=e;}
  }
  return next;
 }
 get interaction(){
  if(!this.isWorld)return null;
  if(this.realm==='late')return nearestLate(this.player,this.late);
  const low=this.late&&((this.realm==='surface'&&this.late.region===DAM)||(this.realm==='chuong'&&this.late.region===FOREST))
    ?nearestLate(coords(this.player,this.late.region),this.late):null;
  const local=super.interaction;
  return low&&(!local||dist(low,this.player)<=dist(local,this.player)+.0001)?low:local;
 }
 save(){
  const bundle=super.save();
  if(this.observed&&this.late){
   bundle.profile.lateLedger=this.observed.pack();
   bundle.profile.lateAreas=[...this.areas.values()];
   bundle.profile.lateRpg=this.lateRpg;
   bundle.profile.lateOrigins=this.origins.map(({cycle,save})=>({cycle,save}));
  }
  return bundle;
 }
 restart(all=false){return new LateCampaign(this.hard,all?null:this.save().profile,all?null:this.rpg,{respawn:!all});}
 setLimits(before,p=this.player){
  const after=this.lateRpg?lateRpgStats(this.lateRpg):this._limits;
  p.hp=p.hp>0?clamp(after.maxHp-(before.maxHp-p.hp),1,after.maxHp):0;
  p.energy=clamp(after.maxEnergy-(before.maxEnergy-p.energy),0,after.maxEnergy);
  this._limits=after;
 }
 syncLateRpg(snapshot=this.lateRpg,initial=false){
  const carried=this.carriedForest;
  if(!carried||!this.chronicleState||(this.chronicleState.cycle===1&&!this.chronicleState.visited.some(x=>Object.hasOwn(LATE_REGIONS,x))))return false;
  const next=createLateRpg(carried,this.chronicle,this.chronicleState,snapshot);
  return this.applyLate(next,!initial);
 }
 applyLate(next,emitSave=true){
  if(next===this.lateRpg)return false;
  const before=this.limits;
  this.lateRpg=next;this.setLimits(before);
  if(emitSave)this.change();
  return true;
 }
 updateRpg(next){
  // NG+ has a live carried armory before the new cycle earns its own
  // Forest ledger. V1 rewards still accrue, but must not swap out the
  // carried current-health cap with the fresh base campaign's statistics.
  if(!this.lateRpg||this.forestRpg)return super.updateRpg(next);
  if(next===this.rpg)return false;
  this.rpg=next;this.change();return true;
 }
 applyRpg(next,base=this.rpg,write=true){
  if(!this.lateRpg)return super.applyRpg(next,base,write);
  const oldLimits=this.limits,p=this.player,hp=p.hp,energy=p.energy;
  const ok=super.applyRpg(next,base,false);
  if(!ok)return false;
  this.lateRpg=createLateRpg(this.carriedForest,this.chronicle,this.chronicleState,this.lateRpg);
  p.hp=hp;p.energy=energy;this.setLimits(oldLimits);
  if(write)this.change();return true;
 }
 equip(id,slot){
  if(!this.lateRpg)return super.equip(id);
  if(!this.isWorld||this.engaged||this.outcome)return service(false,'Đợi rời khỏi giao chiến rồi thay đồ.');
  const ok=this.applyLate(slot&&!id?unequipLateRpg(this.lateRpg,slot):equipLateRpg(this.lateRpg,id,slot));
  return service(ok,ok?'Đã đổi trang bị.':'Món đồ chưa sẵn sàng.');
 }
 temper(id){
  if(!this.lateRpg||this.realm!=='late')return super.temper(id);
  if(!this.atForge||this.outcome)return service(false,'Cần đứng ở lò đang hoạt động.');
  const ok=this.applyLate(upgradeLateRpg(this.lateRpg,id));
  if(ok)this.emit('temper',this.player);
  return service(ok,ok?'Tôi vũ khí thành công.':'Thiếu vật liệu hoặc đã tới giới hạn.');
 }
 buy(id){
  if(!this.lateRpg||this.realm==='chuong')return super.buy(id);
  if(!this.atMerchant||this.outcome)return service(false,'Cần đứng ở cửa hàng đang mở.');
  const ok=this.applyLate(buyLateRpg(this.lateRpg,id));
  return service(ok,ok?'Đã trả tiền và nhận đồ.':'Hàng đã hết hoặc không đủ tiền.');
 }
 craft(id){
  const recipe=this.lateRpg&&this.view.craft.find(r=>r.id===id);
  if(!recipe||this.realm!=='late'||this.engaged||this.outcome||!this.isWorld||
     !lateScene(this.late).actors.some(a=>a.id===recipe.spot&&this.close(a)))return service(false,'Đến đúng bàn thợ để chế món này.');
  const ok=this.applyLate(craftLateRpg(this.lateRpg,id));
  return service(ok,ok?'Đã lắp một món mới.':'Chưa đủ nguyên liệu.');
 }
 allocate(id){
  if(!this.lateRpg||this.engaged||!this.isWorld)return service(false,'Không tăng chỉ số trong trận.');
  const ok=this.applyLate(allocateLateRpg(this.lateRpg,id));
  return service(ok,ok?'Đã tăng chỉ số.':'Không còn điểm để tăng.');
 }
 setArt(weapon,id){
  if(!this.lateRpg||!this.isWorld||this.engaged)return service(false,'Ra khỏi trận rồi đổi chiêu.');
  const ok=this.applyLate(chooseLateArt(this.lateRpg,weapon,id));
  return service(ok,ok?'Chiêu vũ khí đã được đổi.':'Chiêu này chưa mở.');
 }
 setSummon(id){
  if(!this.lateRpg||!this.isWorld||this.engaged)return service(false,'Ra khỏi trận để đổi đồng hành.');
  const ok=this.applyLate(chooseLateSummon(this.lateRpg,id));
  return service(ok,ok?'Đã chọn đồng hành.':'Chưa thể gọi nhân vật này.');
 }
 refreshLate(saved=null){
  if(!this.observed)return;
  const g=this.observed.state;
  this.late=createLateWorld(this.chronicle,g,saved??this.areas.get(g.region));
  if(this.late)this.areas.set(g.region,lateSave(this.late));
 }
 lateWarp(p,arriving=true){
  if(!p||!this.late)return false;
  const target=this.late.region;
  // Preserve combat and quest history while constructing a new live map.
  if(target===DAM){this.warp({realm:p.realm??'surface',x:p.x,z:p.z,dir:p.dir});this.player.y=0;}
  else if(target===FOREST){
   const s=this.chuong.layer==='forest'?this.chuong:chuongRespawn(this.chuong).state;
   this.chuong=s;this.warp({layer:'forest',x:p.x,z:p.z,dir:p.dir});
  }else{
   this.wipeEngagement();this.realm='late';this.mode='world';this.outcome='';
   Object.assign(this.player,{x:p.x,y:p.y,z:p.z,dir:p.dir,layer:null,action:'idle',clock:0,go:0,
    inv:.65,queued:'',window:0,combo:0,chain:0,walk:0});
   this.refreshLateFoes();
  }
  this.summonSeconds=0;this.artSummon='';this.artZone=null;this.guardCounter=null;this.chilled=null;
  this.installLower();
  if(arriving)this.emit('cross-late',this.player,{realm:this.realm,region:target,arrival:this.late.arrival});
  return true;
 }
 installLower(){
  if(!this.late||this.late.region!==DAM||this.realm!=='surface')return;
  const applicable=lateLowerScene(this.late);
  for(const k of applicable?.fighters??[]){
   if(!this.surfaceEnemies.some(e=>e.id===k.id))this.surfaceEnemies.push(derive(k,this.hard,this.late.cycle));
  }
 }
 refreshLateFoes(){
  const scene=lateScene(this.late);if(!scene)return;
  const previous=this.enemies;
  this.enemies=scene.fighters.map(f=>{
   const key=scene.id+'/'+f.id;
   let e=this.lateFoes.get(key);
   if(!e){e=derive(f,this.hard,this.late.cycle);e.region=scene.id;this.lateFoes.set(key,e);}
   return e;
  });
  for(const e of previous??[])if(e.region===scene.id&&e.hp===0&&this.time-(e.lastHit??-10)<1.21&&!this.enemies.includes(e))this.enemies.push(e);
  this.refreshFocus();this.boss=this.focus??this.silentTarget;
 }
 resumeJourney(){
  if(!this.chronicleState?.ending)return false;
  this.outcome='';this.lateWin=null;this.change();
  this.emit('reveal',this.player,{name:'Dấu ấn kết thúc còn nguyên. Có thể trở lại Bến Đèn.'});
  return true;
 }
 continueLate(){
  if(!this.chuong.win||!this.initLedger()||this.late.region!==FOREST)return false;
  if(this.realm!=='chuong'||this.chuong.layer!=='forest'||this.player.z>4.5){
   // A completed older build resumes at the last known chapter threshold.
   this.lateWarp({x:2.1,z:-14.4,y:0,dir:Math.PI},false);
  }
  this.outcome='';
  this.emit('reveal',this.player,{name:'Kinh Thành Tro · chạm lối đỏ phía sau Đình Rỗng'});
  this.change();
  return true;
 }
 enterForest(){
  if(this.late?.region===DAM&&this.realm==='crypt'&&!this.outcome&&dist(this.player,chuongEntrance)<2.65){
   const shift=this.observed.observe({event:'cross',value:'dam-forest'},{
    region:DAM,p:this.player,target:{...chuongEntrance,id:'forest-entry'}
   });
   if(shift.ok)this.refreshLate();
  }
  return super.enterForest();
 }
 applyWorld(result,at=this.player){
  if(this.late?.region===FOREST&&this.realm==='chuong'&&result?.warp?.realm==='crypt'){
   const shift=this.observed.observe({event:'cross',value:'forest-dam'},{region:FOREST,p:this.player,target:{...at,id:'forest-return'}});
   if(shift.ok)this.refreshLate();
  }
  const ok=super.applyWorld(result,at);
  if(ok&&this.chuong.win&&!this.late){this.initLedger();this.change();}
  else if(ok&&this.chuong.win&&this.chronicleState?.cycle>1&&this.late.region===DAM&&this.chronicleState.completed.length===0){
   const cycle=this.chronicleState.cycle;this.captureOrigin(cycle);
   if(this.observed.convert(this.profile,this.chuong,this.haunts)){this.refreshLate();this.syncLateRpg(this.lateRpg,true);this.change();}
  }
  return ok;
 }
 interact(){
  if(this.outcome||!this.isWorld){super.interact();return}
  const site=this.interaction;
  const active=(lateScene(this.late)||lateLowerScene(this.late))?.markers;
  if(!site||!active?.some(a=>a.id===site.id)){super.interact();this.installLower();return}
  if(this.realm!=='late'&&this.realm!=='surface'&&this.realm!=='chuong'){super.interact();return}
  const p=coords(this.player,this.late.region);
  this.acceptLate(lateIntent(this.late,p,site.id,'',this.engaged),site);
 }
 acceptLate(result,site,foe=null){
  if(!result?.ok){
   if(result?.reason==='choice-needed'){
    const opts=lateChoices(this.chronicle,this.chronicleState,result.subject);
    const words=lateWords(this.chronicle,this.chronicleState,result.subject);
    const options=result.options.map(a=>opts?.find(x=>x.id===a.id)??a);
    const e={id:result.subject,title:words?.speaker??result.name,options,lines:words?.lines??[result.name]};
    this.lateChoice=e;this.emit('choice',site,e);return false;
   }
   if(result?.reason&&result.reason!=='stale-fight')this.emit('unavailable',site,{why:reason[result.reason]??'Lời chép chưa khớp.'});
   return false;
  }
  if(!result.intent){
   if(result.state&&result.state!==this.late){
    this.late=result.state;this.areas.set(this.late.region,lateSave(this.late));
   }
   switch(result.kind){
    case 'rest':this.fill();this.restGuardian();this.change();this.emit('rest',site,{name:result.name});break;
    case 'merchant':this.emit('shop',site,{name:result.name});break;
    case 'smith':this.emit('forge',site,{name:result.name});break;
    case 'faint':this.refreshLateFoes();this.change();break;
    default:{
     const words=lateWords(this.chronicle,this.chronicleState,site.id);
     this.talk(words?.speaker??site.name,words?.lines??['Gió thổi qua đá. Chưng lắng nghe rồi tiếp tục.']);
    }
   }
   return true;
  }
  if(result.requiresNewSave)return this.prepareCycle(result,site);
  const target=foe?{id:result.subject,x:foe.x,z:foe.z,hp:foe.hp}:{id:result.subject,...result.at};
  const proof=this.observed.observe(result.intent,{region:this.late.region,p:this.player,target});
  if(!proof.ok){this.emit('unavailable',site,{why:reason[proof.code]??'Không thể ghi mốc này.'});return false}
  const next=this.chronicleState,oldRpg=this.lateRpg;
  this.refreshLate();
  this.syncLateRpg(this.lateRpg,true);
  if(oldRpg&&this.lateRpg){
   for(const d of lateRewardDelta(oldRpg,this.lateRpg))this.emit('loot',site,{name:d.name,id:d.id});
  }
  if(result.intent.event==='cross'){
   const at=lateSpawn(this.late);
   if(!at||!this.lateWarp(at))return false;
   const arrive=lateArrival(this.chronicle,next);
   if(arrive?.lines?.length)this.talk(arrive.title,arrive.lines);
  }else if(this.realm==='late')this.refreshLateFoes();
  else this.installLower();
  this.change();
  const after=lateOutcome(this.chronicle,proof.previous,next);
  if(after?.toast)this.emit('memory',site,{name:after.toast});
  if(after?.dialogue?.lines?.length)this.talk(after.dialogue.speaker,after.dialogue.lines);
  if(after?.victory){
   this.lateWin=after.victory;this.outcome='win';this.emit('ending',site,after.victory);this.emit('win',site,{chapter:7});
  }
  return true;
 }
 prepareCycle(intent,site){
  const c=this.chronicleState;
  if(!c?.ending||c.region!==DAM||!this.lateRpg||intent.subject!=='journal-bench'||c.cycle>=5)return false;
  if(!this.origins.some(a=>a.cycle===c.cycle))this.captureOrigin(c.cycle);
  const branch=createObservedLedger({profile:this.profile,chuong:this.chuong,haunts:this.haunts,
   saved:this.observed.pack(),origins:this.originProofs()});
  if(branch.failure||branch.state.step!==c.step)return false;
  const proof=branch.observe(intent.intent,{region:DAM,p:this.player,target:{id:intent.subject,...intent.at}});
  if(!proof.ok)return false;
  const fresh=new ForestCampaign(this.hard).save();
  delete fresh.profile.vitals; // new journey starts with full carried maxima
  fresh.profile.lateLedger=branch.pack();
  fresh.profile.lateOrigins=this.origins.map(({cycle,save})=>({cycle,save}));
  fresh.profile.lateRpg={...this.lateRpg,spent:false};
  fresh.profile.lateAreas=[];
  // The original ledger is not advanced until/unless the selected game is
  // replaced by a successfully written new slot in the controller.
  this.emit('new-cycle-ready',site,{bundle:fresh,cycle:proof.state.cycle});
  return true;
 }
 chooseLate(id=''){
  const open=this.lateChoice;this.lateChoice=null;
  if(!id||!open?.options.some(x=>x.id===id)||!this.late)return false;
  const site=(lateScene(this.late)||lateLowerScene(this.late))?.markers.find(a=>a.id===open.id);
  if(!site)return false;
  return this.acceptLate(lateIntent(this.late,coords(this.player,this.late.region),site.id,id,this.engaged),site);
 }
 cancelChoice(){this.lateChoice=null;super.cancelChoice();}
 walk(p,dx,dz){if(this.realm==='late')moveLate(p,dx,dz,this.late);else super.walk(p,dx,dz);}
 technique(kind,combo){
  return this.lateRpg?strikeLateRpg(this.lateRpg,{kind,combo,summonId:this.artSummon,summonSeconds:this.summonSeconds,sinceDodge:this.time-this.lastDodgeAt}):super.technique(kind,combo);
 }
 restGuardian(){
  super.restGuardian();
  if(this.lateRpg){this.applyLate(restLateRpg(this.lateRpg));this.artSummon='';}
 }
 summon(){
  if(!this.lateRpg||this.realm==='chuong')return super.summon();
  if(!this.isWorld||this.outcome)return false;
  const r=activateLateSummon(this.lateRpg,{armed:true,alive:this.player.hp>0,inCombat:this.engaged});
  if(!r.ok){this.emit('unavailable',this.player,{why:'Đồng hành chỉ đáp trong trận. Nghỉ rồi gọi lại.'});return false;}
  this.applyLate(r.state,false);this.artSummon=r.id;this.summonSeconds=r.duration;
  const p=this.player;this.summonAt={x:p.x,z:p.z,dir:p.dir};
  p.hp=Math.min(this.limits.maxHp,p.hp+(r.perk.heal??0));p.energy=Math.min(this.limits.maxEnergy,p.energy+(r.perk.energy??0));
  this.change();this.emit('summon',p,{name:r.name,seconds:r.duration});
  return true;
 }
 arcEnemy(e){return this.realm==='late'||e?.role==='sen-memory'}
 strike(){
  if(this.realm!=='late'&&!this.enemies.some(e=>e.role==='sen-memory'&&e.hp>0&&e.inRange)){super.strike();return;}
  const p=this.player,a=p.attack;
  const striking=this.enemies.filter(e=>e.hp>0&&e.action!=='phase'&&dist(e,p)<=a.reach&&
   Math.abs((e.y??0)-this.floorY)<2.8&&Math.abs(turn(p.dir,rot(p,e)))<1.59)
    .sort((l,r)=>dist(l,p)-dist(r,p));
  this.emit('slash',p,{dir:p.dir,action:p.action,combo:p.combo});
  let used=false;
  for(const e of striking.slice(0,Math.max(a.targets??1,p.action==='heavy'?2:1))){
   const flank=Math.abs(turn(e.dir,rot(e,p)))>=1.39;
   if(e.kind==='non'&&!flank&&!['recover','stun','wind'].includes(e.action)){
    e.poise=Math.min(100,e.poise+(a.break*.48));this.emit('deflect',e,{dir:p.dir});
    if(e.poise>=100)this.stun(e);p.energy=Math.max(0,p.energy-4);this.frost=.061;continue;
   }
   const heavy=p.action==='heavy',finisher=p.action==='finish';
   const broken=e.frayed&&e.frayed.until>this.time?e.frayed.amount:0;
   const punish=this.guardCounter&&this.guardCounter.until>this.time?this.guardCounter.mult:1;
   const last=a.execute&&e.hp/e.max<a.execute.under?a.execute.damageMult:1;
   const damage=Math.round(a.power*(e.action==='recover'?1.13:1)*(1+broken)*punish*last);
   if(punish!==1)this.guardCounter=null;
   e.hp=Math.max(0,e.hp-damage);e.lastHit=this.time;
   this.emit('hit',e,{power:damage,heavy,finisher,dir:p.dir,monster:e.id});
   this.frost=finisher?.14:heavy?.081:.049;
   if(a.armorBreak)e.frayed={until:this.time+a.armorBreak.seconds,amount:a.armorBreak.amount};
   if(a.bleed)e.bleed={at:this.time+.24,until:this.time+a.bleed.seconds,dps:a.bleed.dps};
   if(!used){
    this.connect(a,p.action);used=true;
    if(a.zone){
     this.artZone={...a.zone,x:e.x,z:e.z,until:this.time+a.zone.seconds,at:this.time+.29};
     this.emit('art-zone',e,{radius:a.zone.radius,seconds:a.zone.seconds});
    }
   }
   if(finisher){e.poise=0;e.action='recover';e.clock=0;e.duration=.78;this.stats.punish++;}
   else if(e.action!=='stun')e.poise=Math.min(100,e.poise+a.break+(flank?9:0));
   if(e.hp===0)this.lateFaint(e);else if(e.poise>=100&&e.action!=='stun')this.stun(e);
  }
 }
 connect(a,kind){
  super.connect(a,kind);
  if(kind==='parry'&&a.guardCounter)this.guardCounter={until:this.time+a.guardCounter.seconds,mult:a.guardCounter.damageMult};
 }
 lateFaint(e){
  e.hp=0;e.lastHit=this.time;e.action='dead';e.cue=0;
  this.stats.kills++;this.emit('faint',e,{monster:e.id});
 }
 recordRewards(events){
  super.recordRewards(events);
  if(!this.late)return;
  for(const e of events)if(e.kind==='faint'){
   const foe=this.enemies.find(x=>x.id===e.monster)??this.surfaceEnemies.find(x=>x.id===e.monster);
   if(!foe||foe.hp!==0)continue;
   const got=lateDefeat(this.late,coords(this.player,this.late.region),foe);
   if(got.ok)this.acceptLate(got,foe,foe);
  }
 }
 update(dt,dx=0,dz=0){
  const p=this.player,was=p.action;
  if(this.late&&this.realm==='late'&&this.chilled&&this.chilled.until>this.time){
   const slow=this.chilled.amount*(1-(this.limits.statusResist??0));
   dx*=1-slow;dz*=1-slow;
  }
  super.update(dt,dx,dz);
  if(p.action==='dodge'&&was!=='dodge')this.lastDodgeAt=this.time;
  if(this.realm==='late'&&this.summonSeconds>0){
   this.summonSeconds=Math.max(0,this.summonSeconds-dt);
   if(this.summonAt){
    const a=this.summonAt,x=p.x-1.62*Math.cos(p.dir),z=p.z+1.62*Math.sin(p.dir);
    a.x+=(x-a.x)*clamp(dt*3.7);a.z+=(z-a.z)*clamp(dt*3.7);a.dir=this.focus?rot(a,this.focus):p.dir;
   }
  }
 }
 lateChip(e,n){
  if(!n||e.hp<=0)return false;
  e.hp=Math.max(0,e.hp-Math.round(n));e.lastHit=this.time;
  if(!e.hp){this.lateFaint(e);return true;}
  return false;
 }
 tickEnemy(e,dt){
  if(e.hp<=0)return;
  if(!this.arcEnemy(e)){super.tickEnemy(e,dt);return;}
  const p=this.player,info=LATE_ENCOUNTERS[e.role],gap=dist(e,p),height=Math.abs((e.y??0)-(p.y??0));
  const view=this.lateRpg?this.view:null;
  if(e.bleed&&e.bleed.until>this.time&&e.bleed.at<=this.time&&gap<9.2){
   e.bleed.at+=.26;if(this.lateChip(e,e.bleed.dps*.26))return;
  }
  if(this.artZone?.until>this.time&&dist(this.artZone,e)<this.artZone.radius&&
    this.time>=(e.zoneTick??0)&&gap<9.2){
   e.zoneTick=this.time+.25;if(this.lateChip(e,this.artZone.dps*.25))return;
   if(e.action!=='stun'){e.poise=Math.min(100,e.poise+this.artZone.poisePerTick);if(e.poise>=100)this.stun(e);}
  }
  if(gap< (info?.engage??7.7)&&height<2.75&&!e.inRange){
   e.inRange=true;e.clock=0;e.action='idle';e.duration=1.0;
   if(info)this.emit('major',e,{name:e.name,kind:e.kind});
  }
  if(!e.inRange){
   if(dist(e,e.home)>.29){e.dir=rot(e,e.home);this.walk(e,Math.sin(e.dir)*dt*2.32,Math.cos(e.dir)*dt*2.32);}
   return;
  }
  if(gap>21||dist(e,e.home)>(info?.leash??10.7)||height>3.15){
   e.inRange=false;e.action='idle';e.slide=e.cue=e.clock=e.poise=0;
   return;
  }
  e.clock+=dt;
  if(info&&info.thresh[e.phase-1]&&e.hp<e.max*info.thresh[e.phase-1]&&e.action!=='stun'){
   e.phase++;e.clock=e.cue=e.poise=e.seq=0;e.action='phase';
   this.emit('late-phase',e,{id:e.id,name:e.name+' · Hồi '+(e.phase===3?'III':'II')});return;
  }
  if(e.action==='phase'){
   if(e.clock>1.41)this.castEnemy(e,info.opening[e.phase-2]);return;
  }
  if(e.action==='wind'){
   const m=MOVES[e.move],c=e.cast;
   if(e.clock<e.duration*(m.shape==='spot'?.50:.35)){
    e.dir=c.dir=rot(e,p);
    if(m.shape==='spot'){c.x=p.x;c.z=p.z;c.y=this.floorY;}
   }
   if(!e.cue&&e.duration-e.clock<=(this.hard?.19:.265)){e.cue=1;this.emit('cue',c,{red:!!m.red})}
   if(e.clock>=e.duration){
    this.emit('impact',c,{cast:{...c}});
    e.action='recover';e.clock=0;e.duration=m.rest;e.slide=Math.max(0,Math.min(m.glide??0,gap-1.3));
    const target=this.boss,before=p.hp;this.boss=e;this.hurtField(e,m,c);this.boss=target;
    if(p.hp<before&&m.slow)this.chilled={until:this.time+m.slow[0],amount:m.slow[1]};
   }
   return;
  }
  if(e.action==='stun'){
   if(e.clock<e.duration)return;e.action='recover';e.clock=0;e.duration=.63;e.move='';e.poise=e.slide=0;return;
  }
  if(e.action==='recover'){
   if(e.slide>0&&e.clock<.28)this.walk(e,Math.sin(e.dir)*e.slide*dt/.28,Math.cos(e.dir)*e.slide*dt/.28);
   if(e.clock<e.duration)return;
   const follow=MOVES[e.move]?.follow;
   if(follow&&e.duration<.60){this.castEnemy(e,follow);return}
   e.action='idle';e.clock=0;e.duration=e.phase>=2?.35:.57;
  }
  e.dir+=turn(e.dir,rot(e,p))*clamp(dt*(e.role==='sea-double'?8.9:5.4));
  const next=lateMove(e,this.late,view),m=MOVES[next];
  const reach=m.shape==='lane'?Math.min(12,m.reach-.8):m.shape==='spot'?8.3:m.shape==='ring'?7.15:m.reach*.81;
  if(gap<=reach&&e.clock>e.duration){
   e.seq++;this.castEnemy(e,next);
  }else if(gap>reach){
   const v=dt*(info?.pace??2.76)*(e.phase>=2?1.18:1);
   const x=e.x,z=e.z;
   this.walk(e,Math.sin(e.dir)*v,Math.cos(e.dir)*v);
   if(dist({x,z},e)<.01&&gap<11&&e.clock>2.66&&info){
    e.seq++;this.castEnemy(e,info.opening[0]);
   }
  }
  if(gap<1.45){
   const d=(1.45-gap)*.63,a=rot(e,p);this.displace(p,Math.sin(a)*d,Math.cos(a)*d);
  }
 }
 castEnemy(e,id){
  super.castEnemy(e,id);
  if(e.cast)e.cast.y=this.groundY(e.cast.x,e.cast.z);
 }
}
