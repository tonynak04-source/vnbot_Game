// Đầm Vọng Reforged campaign. Legacy one-fight Run and V2 Expedition remain
// usable; this extends the latter with a second region and explicit quest state.
import {Expedition,Profile as LegacyProfile} from './expedition.mjs';
import {clamp,dist,turn,MOVES} from './combat.mjs';
import {actorLookup,storyFallback} from './campaign-text.mjs';
import {createRpg,migrateRpg,rewardRpg,equipRpg,upgradeRpg,rpgStats,rpgView,strikeRpg,rewardText} from './rpg.mjs';
import {canWalk,moveOn} from './region.mjs';
import {cryptSpawn,cryptReturn,cryptFindings,caveVariant,subFighters,surface3,cryptWalk,moveCrypt,cryptRoomAt} from './undercrypt.mjs';

export const Profile='vnbot.mo-trang.tan-nguyet.v3';
export {LegacyProfile};
const AFTER_LEN=6.12;
const angle=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const keys=['senFallen','drained','cryptEntered','bellOwned','chime','oath','cryptCleared','metBlacksmith','tempered','oreTaken'];
const echoIds=['verse1','verse2','verse3'];
const clipped=(list,allow)=>[...new Set(Array.isArray(list)?list.filter(x=>allow.includes(x)):[])];
const surfacePos=[{x:0,z:71.2},{x:2,z:22.9},{x:0,z:7.25}];
const savedKeys=['hub','north','arena','senShore','crypt','bellRest'];
const basicEnemy=(e,hard)=>{
 const maximum=Math.floor(e.hp*(hard?1.23:1));
 return {...e,hp:maximum,max:maximum,home:{x:e.x,z:e.z},dir:0,poise:0,clock:0,duration:.67,
  action:'idle',phase:1,cast:null,move:'',cue:0,seq:0,slide:0,inRange:false};
};
function normalizeCampaign(base,loaded,fightLoaded){
 const q={...base};
 const p=loaded&&typeof loaded==='object'?loaded:{};
 for(const k of keys)q[k]=p[k]===true;
 q.senFallen=(q.senFallen||fightLoaded)&&q.gate&&q.seen&&q.seals.length===2;
 q.drained=q.senFallen; // water never goes back up after a legitimate Sen victory
 q.cryptEntered=q.cryptEntered&&q.drained;
 q.bosses=q.cryptEntered?clipped(p.bosses,['husk','undertow']):[];
 q.bellOwned=q.bellOwned&&q.bosses.includes('husk');
 q.vow=q.bellOwned&&['return','keep'].includes(p.vow)?p.vow:'';
 q.echoes=q.cryptEntered?clipped(p.echoes,echoIds):[];
 q.chime=q.echoes.length===3;
 q.oath=q.oath&&!!q.vow;
 if(!q.oath)q.bosses=q.bosses.filter(x=>x!=='undertow');
 q.cryptCleared=q.bosses.includes('undertow');
 q.win=p.win===true&&q.cryptCleared;
 q.oreTaken=q.oreTaken&&q.seals.includes('non');
 q.tempered=q.tempered&&q.metBlacksmith;
 q.checkpoint=savedKeys.includes(p.checkpoint)?p.checkpoint:'hub';
 if(q.checkpoint==='bellRest'&&q.vow!=='return')q.checkpoint=q.cryptEntered?'crypt':'senShore';
 if(q.checkpoint==='crypt'&&!q.cryptEntered)q.checkpoint=q.senFallen?'senShore':'hub';
 if(q.checkpoint==='senShore'&&!q.senFallen)q.checkpoint='hub';
 if(q.checkpoint==='arena'&&!q.seen)q.checkpoint='hub';
 if(q.checkpoint==='arena'&&q.senFallen)q.checkpoint='senShore';
 if(q.checkpoint==='north'&&!q.lit)q.checkpoint='hub';
 return q;
}
export class Campaign extends Expedition {
 constructor(hard=false,loaded=null,rawRpg=null,{legacy=false,respawn=false}={}){
  const fromV2=legacy&&loaded?.win===true;
  super(hard,loaded?{...loaded,win:fromV2,checkpoint:loaded.checkpoint==='arena'?'hub':loaded.checkpoint}:null);
  this.profile=normalizeCampaign(this.profile,loaded,fromV2);
  const q=this.profile;
  this.realm='surface';this.drain=q.drained?1:0;this.choiceOpen=false;
  // Replay only earned, validated flags, then accept equipment/tempering from
  // the RPG normalization. Unknown save IDs cannot create a reward.
  const base=migrateRpg({...q,win:q.senFallen,rpg:null});
  const snapshot=createRpg(rawRpg??loaded?.rpg);
  const earned=new Set(base.claimed);
  for(const id of ['willow','bramble','reed','pool','mire','echo-guard'])if(snapshot.claimed.includes(id)&&(!['mire','echo-guard'].includes(id)||q.cryptEntered))earned.add(id);
  this.rpg=createRpg({...snapshot,claimed:[...earned]});
  const proven=[
   ['ore-cache',q.oreTaken],['husk',q.bosses.includes('husk')],['memorial-return',q.vow==='return'],
   ['memorial-keep',q.vow==='keep'],['crypt-chime',q.chime],['mirror-oath',q.oath],
   ['undertow',q.bosses.includes('undertow')],['crypt-clear',q.win],
  ];
  for(const [id,has] of proven)if(has)this.rpg=rewardRpg(this.rpg,id);
  this.rpg=createRpg({...this.rpg,equipped:snapshot.equipped,forge:q.metBlacksmith?snapshot.forge:[]});
  q.tempered=q.metBlacksmith&&this.rpg.forge.length>0;
  this._limits=rpgStats(this.rpg);
  this.player.hp=this.limits.maxHp;this.player.energy=this.limits.maxEnergy;
  this.surfaceEnemies=this.enemies;
  const non=this.surfaceEnemies.find(e=>e.id==='non');if(non)Object.assign(non,caveVariant.non);
  this.cryptEnemies=subFighters.filter(a=>!q.bosses.includes(a.id)).map(e=>basicEnemy(e,hard));
  if(q.senFallen){this.sen.hp=0;this.sen.action='fallen';}
  this.startAt(q.checkpoint);
  if(!respawn&&!legacy)this.restoreVitals(loaded?.vitals);
 }
 get limits(){return this._limits??{maxHp:100,maxEnergy:100,defense:0}}
 get view(){return rpgView(this.rpg)}
 get inCinematic(){return this.mode==='intro'||this.mode==='after-sen'}
 get zone(){return this.realm==='crypt'?cryptRoomAt(this.player):super.zone}
 get atForge(){return this.realm==='surface'&&dist(this.player,surface3[0])<3.1&&!this.engaged}
 get introCaption(){
  if(this.mode!=='after-sen')return super.introCaption;
  if(this.intro<1.84)return {title:'VẾT NỨT DƯỚI TRĂNG',line:'Mặt trống nứt ra, nước đầm đổ về chân lăng.'}
  if(this.intro<3.90)return {title:'HẬU LĂNG',line:'Dưới lớp nước là một bậc đá, còn ướt dấu chân cũ.'}
  return {title:'TIẾNG CHUÔNG DƯỚI NƯỚC',line:'Sen chỉ về phía tây: “Nơi ấy, có người chờ được nghe tên mình.”'}
 }
 startAt(checkpoint){
  const p=this.player,q=this.profile;
  if(q.win){Object.assign(p,surfacePos[0]);return}
  if(checkpoint==='arena'&&!q.senFallen){this.enterArena(true);return}
  if(checkpoint==='crypt'||checkpoint==='bellRest'){
   this.realm='crypt';this.enemies=this.cryptEnemies;
   Object.assign(p,checkpoint==='bellRest'?{x:-33.02,z:-11.63}:cryptSpawn);
  }else if(checkpoint==='senShore')Object.assign(p,{x:0,z:5.7});
  else Object.assign(p,checkpoint==='north'?surfacePos[1]:surfacePos[0]);
  this.mode='world';
 }
 restoreVitals(vitals){
  const p=this.player,v=vitals;
  if(!v||!Number.isFinite(v.hp)||v.hp<=0)return; // defeat retries recover at the last lamp
  p.hp=clamp(Math.round(v.hp),1,this.limits.maxHp);
  if(Number.isFinite(v.energy))p.energy=clamp(Math.round(v.energy),0,this.limits.maxEnergy);
  if(Number.isFinite(v.potions))p.potions=clamp(Math.round(v.potions),0,this.maxPotions);
 }
 save(){
  return {hard:this.hard,profile:{...this.profile,
   seals:[...this.profile.seals],lanterns:[...this.profile.lanterns],
   bosses:[...this.profile.bosses],echoes:[...this.profile.echoes],
   vitals:{hp:this.player.hp,energy:this.player.energy,potions:this.player.potions},
  },rpg:this.rpg};
 }
 restart(restartAll=false){return restartAll?new Campaign(this.hard):new Campaign(this.hard,this.profile,this.rpg,{respawn:true})}
 technique(kind,combo){return this.rpg?strikeRpg(this.rpg,{kind,combo}):super.technique(kind,combo)}
 connect(attack,kind){
  const p=this.player;const heal=Math.min(this.limits.maxHp-p.hp,attack.heal??0);
  p.hp+=heal;p.energy=Math.min(this.limits.maxEnergy,p.energy+(attack.energy??0));
  if(attack.art)this.emit('technique',p,{name:attack.art,heal});
 }
 updateRpg(next){
  if(next===this.rpg)return false;
  const before=this.limits,p=this.player,alive=p.hp>0;
  this.rpg=next;this._limits=rpgStats(next);
  p.hp=alive?clamp(this.limits.maxHp-(before.maxHp-p.hp),1,this.limits.maxHp):0;
  p.energy=clamp(this.limits.maxEnergy-(before.maxEnergy-p.energy),0,this.limits.maxEnergy);
  this.change();
  return true;
 }
 award(id){
  if(!this.rpg)return;
  const next=rewardRpg(this.rpg,id);
  if(this.updateRpg(next))this.emit('loot',this.player,{name:rewardText(id),id});
 }
 equip(id){
  if(this.engaged||!this.isWorld||this.outcome)return {ok:false,text:'Chưa thể đổi vũ khí lúc đang đánh.'};
  const ok=this.updateRpg(equipRpg(this.rpg,id));
  if(ok)this.emit('equip',this.player,{name:this.view.weapon.name});
  return {ok,text:ok?'Đã trang bị '+this.view.weapon.name:'Vũ khí đang giữ nguyên.'};
 }
 temper(id){
  if(!this.atForge||!this.isWorld||this.outcome)return {ok:false,text:'Cần đến Lò Chênh để rèn.'};
  const ok=this.updateRpg(upgradeRpg(this.rpg,id));
  if(ok){
   this.profile.metBlacksmith=this.profile.tempered=true;
   this.change();this.emit('temper',this.player);
  }
  return {ok,text:ok?'Rèn thành công. Sát thương vũ khí đã tăng.':'Chưa đủ vật liệu, hoặc vũ khí đã đạt giới hạn.'};
 }
 command(command){
  if(command==='choice-return'||command==='choice-keep'){this.choose(command.slice(7));return}
  if(this.mode==='after-sen'&&command==='interact'){this.afterSen();return}
  super.command(command);
 }
 onSenFell(){
  const q=this.profile;
  q.senFallen=q.drained=true;q.checkpoint='senShore';q.win=false;
  this.outcome='';this.events=this.events.filter(e=>e.kind!=='win');
  this.sen.action='fallen';this.mode='after-sen';this.intro=0;this.drain=0;this.focus=null;this.manual=false;
  this.player.action='idle';this.player.go=0;this.player.window=0;
  this.award('sen');this.change();
  this.emit('fall-of-sen',this.sen);
 }
 afterSen(){
  const p=this.player;
  this.mode='world';this.realm='surface';this.enemies=this.surfaceEnemies;this.boss=this.silentTarget;
  p.dir=-2.23;p.window=0;p.inv=.38;this.focus=null;this.manual=false;this.landmark='';
  this.emit('drained',p);
 }
 enterArena(force=false){
  if(this.profile.senFallen)return;
  super.enterArena(force);
 }
 walk(p,dx,dz){
  if(this.realm==='crypt')moveCrypt(p,dx,dz,this.profile);
  else moveOn(p,dx,dz,this.bound());
 }
 bound(){
  const q=this.profile;
  return {...super.bound(),drained:q.drained};
 }
 get interaction(){
  if(!this.isWorld)return null;
  const p=this.player,q=this.profile;
  let item=this.realm==='surface'?super.interaction:null;
  let best=item?dist(p,item):3.23;
  for(const a of this.realm==='surface'?surface3:cryptFindings){
   if((a.kind==='ore'&&(!q.seals.includes('non')||q.oreTaken))||
      (a.kind==='descend'&&!q.drained)||(a.kind==='verse'&&q.echoes.includes(a.id))||
      (a.kind==='bell-loot'&&(!q.bosses.includes('husk')||q.bellOwned))||
      (a.kind==='bell-rest'&&q.vow!=='return')||(a.kind==='epilogue'&&(!q.cryptCleared||q.win)))continue;
   const d=dist(p,a);if(d<best){best=d;item=a}
  }
  return item;
 }
 words(key,fallback=[]){const data=actorLookup(key,this.profile);return data.length?data:fallback}
 interact(){
  if(this.mode==='intro'){this.enterArena(true);return}
  if(this.mode==='after-sen'){this.afterSen();return}
  const item=this.interaction;if(!item)return;
  const q=this.profile,p=this.player;
  switch(item.kind){
   case 'forge':
    if(this.engaged){this.emit('unavailable',p,{why:'Đang bị truy đuổi · chưa thể rèn'});return}
    if(!q.metBlacksmith){
     q.metBlacksmith=true;this.change();this.talk('Lò Chênh',this.words('smith',storyFallback.smith));
    }else this.emit('forge',item);
    return;
   case 'ore':
    q.oreTaken=true;this.award('ore-cache');this.change();this.emit('collect',item,{name:'Quặng trăng trong Hang Keng',item:item.id});return;
   case 'descend':
    this.realm='crypt';this.enemies=this.cryptEnemies;this.focus=null;this.manual=false;this.stageShift=true;
    Object.assign(p,cryptSpawn,{dir:Math.PI});q.cryptEntered=true;q.checkpoint=q.vow==='return'&&q.checkpoint==='bellRest'?'bellRest':'crypt';this.landmark='';
    this.change();this.emit('cross-realm',item,{realm:'crypt'});
    if(!this.visited){this.visited=true;this.talk('Hậu Lăng',this.words('crypt',storyFallback.crypt));}
    return;
   case 'back':
    this.realm='surface';this.enemies=this.surfaceEnemies;this.focus=null;this.manual=false;
    Object.assign(p,cryptReturn,{dir:.44});q.checkpoint='senShore';this.landmark='';
    this.change();this.emit('cross-realm',item,{realm:'surface'});return;
   case 'verse':
    q.echoes.push(item.id);q.chime=q.echoes.length===3;
    if(q.chime){this.award('crypt-chime');this.emit('chime',item)}
    this.change();this.talk(item.name,this.words('echo'+item.id.at(-1),storyFallback.echo));
    return;
   case 'bell-loot':
    if(this.engaged){this.emit('unavailable',p,{why:'Dẹp bóng nước trước khi nâng chuông'});return}
    q.bellOwned=true;this.change();this.emit('bell-loot',item);return;
   case 'memorial':
    if(this.engaged){this.emit('unavailable',p,{why:'Tiếng địch lấp tiếng người giữ mộ'});return}
    if(!q.bellOwned){this.talk('Người Giữ Ký',this.words('husk',['Hộ Chuông canh kỷ vật ở Điện Chuông. Chưa có chuông, người xưa không thể tìm lại tên mình.']));return}
    if(q.vow){this.talk('Người Giữ Ký',this.words(q.vow==='return'?'bellReturn':'bellKeep'));return}
    this.choiceOpen=true;
    this.emit('choice',item,{title:'Chuông Tưởng Niệm',lines:this.words('bellChoice',storyFallback.choice)});
    return;
   case 'bell-rest':
    if(this.engaged){this.emit('unavailable',p,{why:'Có kẻ địch ở gần · chưa thể nghỉ'});return}
    p.hp=this.limits.maxHp;p.energy=this.limits.maxEnergy;p.potions=this.maxPotions;q.checkpoint='bellRest';
    this.change();this.emit('rest',item,{name:item.name});
    return;
   case 'oath':
    if(!q.vow){this.talk('Gương Lời Thề',['Mặt gương đục như tro. Chuông chưa được định đoạt. Hãy tìm Người Giữ Ký ở Điện Chuông.']);return}
    if(!q.oath){
     q.oath=true;this.award('mirror-oath');this.change();this.emit('oath',item);
     this.talk(item.name,this.words('oath',storyFallback.oath));
    }else this.talk(item.name,['Gương đã ghi lời thề. Qua cầu để tới Giếng Triều.']);
    return;
   case 'epilogue':
    q.win=true;this.outcome='win';this.award('crypt-clear');this.change();this.emit('win',item,{chapter:1});
    return;
   default:{
    const a=this.events.length;
    super.interact();
    if(item.id==='lost'&&q.vow){
     const e=this.events.slice(a).find(e=>e.kind==='dialogue');
     if(e)e.lines=this.words('lost',e.lines);
    }
    this.recordRewards(this.events.slice(a));
   }
  }
 }
 choose(vow){
  if(!this.choiceOpen||!['return','keep'].includes(vow)||this.realm!=='crypt'||this.engaged)return;
  this.choiceOpen=false;
  if(this.profile.vow||!this.profile.bellOwned||dist(this.player,cryptFindings.find(x=>x.id==='memorial'))>3.24)return;
  this.profile.vow=vow;
  this.award(vow==='return'?'memorial-return':'memorial-keep');
  this.change();this.emit('vow',this.player,{decision:vow});
  this.talk('Người Giữ Ký',this.words(vow==='return'?'bellReturn':'bellKeep'));
 }
 tickEnemy(e,dt){
  if(e.kind!=='husk'&&e.kind!=='undertow'){super.tickEnemy(e,dt);return}
  if(e.hp<=0||e.kind==='undertow'&&!this.profile.oath)return;
  const p=this.player, gap=dist(e,p),tide=e.kind==='undertow';
  if(gap<11.75&&!e.inRange){
   e.inRange=true;this.emit('major',e,{name:e.name,kind:e.kind});
   e.clock=0;e.action='idle';e.duration=1.13;
  }
  if(!e.inRange)return;
  if(gap>22.5){
   e.inRange=false;e.action='idle';e.slide=0;e.cue=0;
   return;
  }
  e.clock+=dt;
  if(tide&&e.phase===1&&e.hp<e.max*.54){
   e.clock=0;e.phase=2;e.action='phase';e.cue=0;e.poise=0;
   this.emit('undertow-phase',e,{name:'Triều Ngầm · Lũ tràn'});return;
  }
  if(e.action==='phase'){
   if(e.clock>1.62)this.castEnemy(e,'swell');return;
  }
  if(e.action==='wind'){
   const m=MOVES[e.move],c=e.cast;
   if(e.clock<e.duration*(tide?.46:.52)){
    e.dir=c.dir=angle(e,p);
    if(m.shape==='spot'){c.x=p.x;c.z=p.z}
   }
   if(!e.cue&&e.duration-e.clock<=(this.hard?.20:.27)){e.cue=1;this.emit('cue',c,{red:!!m.red})}
   if(e.clock>=e.duration){
    this.emit('impact',c,{cast:{...c}});e.action='recover';e.clock=0;e.duration=m.rest;
    e.slide=e.move==='undertow'?Math.max(0,Math.min(7.1,gap-1.19)):0;
    const prev=this.boss;this.boss=e;this.hurtField(e,m,c);this.boss=prev;
   }
   return;
  }
  if(e.action==='stun'){
   if(e.clock<e.duration)return;
   e.poise=0;e.action='recover';e.clock=0;e.duration=.48;
   return;
  }
  if(e.action==='recover'){
   if(e.slide>0&&e.clock<.29){
    const step=e.slide*dt/.29;this.walk(e,Math.sin(e.dir)*step,Math.cos(e.dir)*step);
   }
   if(e.clock<e.duration)return;
   if(e.move==='ebb'&&e.duration<.45){this.castEnemy(e,'swell');return}
   e.action='idle';e.clock=0;e.duration=tide?.28:.51;
  }
  e.dir+=turn(e.dir,angle(e,p))*clamp(dt*(tide?8.8:4.3));
  const list=tide?(e.phase===1?['sliver','undertow','storm','sliver']:['ebb','undertow','swell','storm','ebb']):['toll','tollsplit','tollwave','toll'];
  const next=list[e.seq%list.length],m=MOVES[next],range=m.shape==='lane'?7.7:m.shape==='spot'?7.8:m.shape==='ring'?5.7:m.reach-.63;
  if(gap>range){
   const s=dt*(tide?e.phase===2?3.74:2.75:2.03);
   this.walk(e,Math.sin(e.dir)*s,Math.cos(e.dir)*s);
   if(e.clock>3.4&&gap>4.99){e.seq++;this.castEnemy(e,tide?'storm':'tollsplit')}
  }else if(e.clock>=e.duration){e.seq++;this.castEnemy(e,next);}
  if(gap<1.45){
   const d=(1.45-gap)*.68,a=angle(e,p);this.displace(p,Math.sin(a)*d,Math.cos(a)*d);
  }
 }
 castEnemy(e,id){
  const p=this.player,m=MOVES[id],spot=m.shape==='spot';
  e.action='wind';e.clock=0;e.duration=m.wind*(this.hard?.87:1);e.cue=0;e.dir=angle(e,p);e.move=id;
  e.cast={x:spot?p.x:e.x,z:spot?p.z:e.z,dir:e.dir,move:id};
  this.emit('wind',e,{id});
 }
 recordRewards(events){
  const q=this.profile;
  for(const e of events){
   if(e.kind==='collect'&&/^lamp[1-3]$|^jar$/.test(e.item??''))this.award(e.item);
   if(e.kind==='restore')this.award('lit');
   if(e.kind==='shortcut')this.award('shortcut');
   if(e.kind==='gate')this.award('gate');
   if(e.kind==='seal')this.award(e.mark);
   if(e.kind==='faint'){
    const id=e.monster;
    if(['husk','undertow'].includes(id)&&!q.bosses.includes(id)){
     q.bosses.push(id);
     if(id==='undertow')q.cryptCleared=true;
     this.change();this.emit('chapter-boss',e,{id});
    }
    this.award(id);
   }
  }
 }
 update(dt,dx=0,dz=0){
  const p=this.player,q=this.profile;
  if(this.mode==='after-sen'){
   this.intro+=dt;this.drain=clamp((this.intro-.28)/3.1);
   if(this.intro>=AFTER_LEN)this.afterSen();
   return;
  }
  const from=this.events.length;
  super.update(dt,dx,dz);
  this.recordRewards(this.events.slice(from));
  if(this.mode==='world'&&this.realm==='crypt'&&q.cryptCleared&&p.z<-44.4&&this.elapsed<1.5)this.elapsed=this.combatTime;
 }
}
