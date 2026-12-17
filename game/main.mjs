import {decorateGameControls} from './ui-icons.mjs';
import {STEP,MOVES,clamp,dist} from './combat.mjs';
import {Campaign, Profile, LegacyProfile} from './campaign.mjs';
import {questLog,routeHint,lines as story} from './campaign-content.mjs';
import {InventoryUI} from './inventory-ui.mjs';
import {readSaveFile,downloadSave} from './portable-save.mjs';
import {Stage} from './stage.mjs';
import {Sound} from './sound.mjs';
import {drawMap} from './navigation.mjs';

const $=id=>document.getElementById(id);
decorateGameControls();
const params=new URLSearchParams(location.search);
const touch=params.has('touch')||matchMedia('(pointer:coarse)').matches;
document.body.classList.toggle('touch',touch);
const stage=new Stage($('world'),$('sky'),$('fx')),sound=new Sound();
const keymap={KeyJ:'cut',KeyK:'parry',KeyL:'heavy',Space:'dodge',ShiftLeft:'dodge',ShiftRight:'dodge',KeyR:'heal'};
const held=new Set(),touches=new Map();
let saved=load(),hard=!!saved?.hard,run=new Campaign(hard),state='menu',time=0,acc=0,last=performance.now();
let stop=0,toastTime=0,bannerTime=0,lastMap=0,joyX=0,joyZ=0,stick=null,talk=null,returnState='play';
let beforeInventory='play',importDraft=null;
const inventory=new InventoryUI({
 onEquip(id){const out=run.equip(id);refreshInventory();return {message:out.text}},
 onUpgrade(id){const out=run.temper(id);refreshInventory(true);return {message:out.text}},
 onClose(){inventory.close();screen(beforeInventory)},
});
function load(){
 try{
  const fresh=JSON.parse(localStorage.getItem(Profile));
  if(fresh?.profile&&typeof fresh.profile==='object')return fresh;
  const legacy=JSON.parse(localStorage.getItem(LegacyProfile));
  return legacy?.profile&&typeof legacy.profile==='object'?{...legacy,legacy:true}:null;
 }catch{return null}
}
function persist(s){
 const profile=s.profile;
 if(!profile)return;
 saved=s;
 try{localStorage.setItem(Profile,JSON.stringify(s))}catch{}
 $('continue').hidden=false;$('exportSave').hidden=false;
}
function screen(name){
 state=name;document.body.dataset.state=name;
 if(document.activeElement?.tagName==='BUTTON')document.activeElement.blur();
 clearKeys();last=performance.now();acc=0;lastMap=0;
}
function clearKeys(){
 held.clear();touches.clear();stick=null;joyX=joyZ=0;$('joystick').firstElementChild.style.transform='none';
}
function selectDifficulty(value){
 hard=!!value;
 $('normal').setAttribute('aria-pressed',String(!hard));$('hard').setAttribute('aria-pressed',String(hard));
 $('start').firstElementChild.textContent=saved?'Hành trình mới':hard?'Thử thách':'Vào trận';
}
function start(retry=false,continueSave=false){
 sound.start();sound.bell(165);
 if(continueSave&&saved){hard=!!saved.hard;run=new Campaign(hard,saved.profile,saved.rpg,{legacy:!!saved.legacy})}
 else if(retry)run=run.restart();
 else{run=new Campaign(hard);saved=null;try{localStorage.removeItem(Profile);localStorage.setItem(Profile,JSON.stringify(run.save()))}catch{}}
 selectDifficulty(hard);
 $('continue').hidden=$('exportSave').hidden=!saved;
 stage.reset();screen('play');stop=toastTime=bannerTime=0;
 $('cinematic').hidden=$('dialogue').hidden=$('journeyMap').hidden=$('campChoice').hidden=true;
 inventory.close();
 if(retry)notice(run.mode==='battle'?'Đã về chân Điện Hoa':run.realm==='crypt'?(run.profile.checkpoint==='bellRest'?'Đã về đèn Điện Chuông':'Đã về Bậc Nước'):run.profile.checkpoint==='north'?'Đã về đèn chân lăng':'Đã về đèn gần nhất',1.33);
 if(continueSave&&run.profile.win)notice('Trăng đã trở về · Đầm Vọng',2.5);
 drawUI();
}
function finish(mode){
 const end=mode==='win',s=run.stats;
 screen(mode);
 $('verdict').textContent=end?'Đầm Vọng yên tiếng':'Chưng gục ngã';
 $('detail').textContent=end?story('ending',{...run.profile,realm:run.realm})[0]||'Mặt đầm đã yên. Bên kia rừng, có tiếng chuông.':run.mode==='world'
  ?'Các ấn đã lấy và nhiệm vụ vẫn được giữ. Trở lại từ đèn nghỉ gần nhất.'
  :(run.sen.phase===2?'Tránh xa vòng đỏ. Riêng Nguyệt thực để chừa một vòng an toàn sát Sen.':'Đợi đòn vàng lóe trắng rồi nhấn Phản. Giữ thể lực để né.');
 $('stats').textContent=end?[
  questLog({...run.profile,realm:run.realm},run.view).filter(k=>k.status==='done').length+'/10 nhiệm vụ',
  s.parries+' lần phản',s.evades+' lần né sát',
  'Chương sau: Rừng Chuông Mù'
 ].join('  ·  '):'Đã giữ '+run.profile.seals.length+'/2 ấn';
 const here=run.mode==='battle'?'chân Điện Hoa':run.realm==='crypt'?(run.profile.checkpoint==='bellRest'?'đèn Điện Chuông':'Bậc Nước'):run.profile.checkpoint==='north'?'đèn chân lăng':'đèn gần nhất';
 $('resume').textContent=(end?'Trở về tựa game':'Thử lại tại '+here)+(touch?'':' · Enter');
}
function pause(){
 if(state!=='play'||run.outcome||run.inCinematic)return;
 screen('paused');$('verdict').textContent='Tạm dừng';$('detail').textContent='Thở một nhịp rồi trở lại đầm sen.';
 $('stats').textContent='';$('resume').textContent='Tiếp tục';
}
function backToMenu(){run=new Campaign(hard);stage.reset();screen('menu');$('continue').hidden=$('exportSave').hidden=!saved;selectDifficulty(hard)}
function resume(){
 if(state==='paused')screen('play');else if(state==='win')backToMenu();else if(state==='menu'||state==='loss')start(state==='loss',state==='menu'&&!!saved);
}
function notice(str,len=1.35){text($('notice'),str);toastTime=len}
function showHelp(){
 if(state==='play')pause();
 if(run.inCinematic||['map','dialogue'].includes(state))return;
 $('help').hidden=false;$('closeHelp').focus({preventScroll:true})
}
function closeHelp(){$('help').hidden=true}
function mute(){sound.toggle();$('audio').classList.toggle('muted',sound.muted);$('audio').setAttribute('aria-pressed',String(sound.muted))}
function openMap(){
 if(!['play','paused','map'].includes(state)||run.inCinematic)return;
 if(state==='map'){closeMap();return}
 returnState=state;$('journeyMap').hidden=false;screen('map');paintMap(true);
}
function closeMap(){$('journeyMap').hidden=true;screen(returnState)}
function showTalk(e){
 talk={speaker:e.speaker,lines:e.lines,i:0};screen('dialogue');$('dialogue').hidden=false;paintTalk();
}
function paintTalk(){
 text($('speaker'),talk.speaker);text($('dialogueLine'),talk.lines[talk.i]);
 text($('dialogueNext'),talk.i===talk.lines.length-1?'Đã hiểu':'Tiếp');
}
function nextTalk(){
 if(!talk)return;
 if(++talk.i<talk.lines.length){paintTalk();return}
 const forge=talk.speaker==='Lò Chênh'&&run.atForge;
 talk=null;$('dialogue').hidden=true;screen('play');
 if(forge)openInventory(true);
}
function refreshInventory(forge=run.atForge){
 inventory.update(run.view,{forge:!!forge&&run.atForge,engaged:run.engaged||!run.isWorld});
}
function openInventory(forge=false){
 if(!['play','paused'].includes(state)||run.inCinematic)return;
 beforeInventory=state;
 screen('inventory');inventory.open(run.view,{forge:forge||run.atForge,engaged:run.engaged||!run.isWorld});
}
function closeInventory(){inventory.close();screen(beforeInventory)}
function showChoice(e){
 $('choiceTitle').textContent=e.title;$('choiceBody').textContent=e.lines.join(' ');
 $('campChoice').hidden=false;screen('choice');
}
function chooseVow(key){
 $('campChoice').hidden=true;screen('play');
 if(key)run.command('choice-'+key);else run.choiceOpen=false;
}
function storeImport(){
 if(!importDraft)return;
 const draft=importDraft;importDraft=null;$('saveConfirm').hidden=true;
 const result=new Campaign(draft.hard,draft.profile,draft.rpg);
 persist(result.save());selectDifficulty(draft.hard);start(false,true);
 notice('Đã nạp bản lưu từ máy',1.5);
}
$('importSave').onclick=()=>$('saveFile').click();
$('saveFile').onchange=async()=>{
 const file=$('saveFile').files?.[0];$('saveFile').value='';
 if(!file)return;
 try{
  importDraft=await readSaveFile(file);
  if(saved){$('saveConfirm').hidden=false;$('cancelImport').focus({preventScroll:true})}
  else storeImport();
 }catch(e){text($('saveStatus'),e.message||'Không mở được bản lưu.')}
};
$('acceptImport').onclick=storeImport;
$('cancelImport').onclick=()=>{importDraft=null;$('saveConfirm').hidden=true};
$('exportSave').onclick=()=>{if(saved)downloadSave(saved)};
$('pauseExport').onclick=()=>downloadSave(run.save());
function interact(){
 if(state==='dialogue'){nextTalk();return}
 if(state==='play'&&run.mode==='world')run.command('interact');
}
function skipIntro(){if(state==='play'&&run.inCinematic)run.command('interact')}
$('start').onclick=()=>{
 if(saved){$('newJourney').hidden=false;$('keepJourney').focus({preventScroll:true})}
 else start();
};
$('keepJourney').onclick=()=>{$('newJourney').hidden=true};
$('confirmJourney').onclick=()=>{$('newJourney').hidden=true;start()};$('continue').onclick=()=>start(false,true);$('resume').onclick=resume;
$('pause').onclick=pause;$('audio').onclick=mute;
$('showHelp').onclick=$('stopHelp').onclick=showHelp;$('closeHelp').onclick=closeHelp;
$('toMenu').onclick=backToMenu;
$('interactPrompt').onclick=interact;
$('inventoryToggle').onclick=()=>state==='inventory'?closeInventory():openInventory(false);
$('vowReturn').onclick=()=>chooseVow('return');$('vowKeep').onclick=()=>chooseVow('keep');$('vowCancel').onclick=()=>chooseVow('');
$('mapClose').onclick=closeMap;$('openMap').onclick=$('minimap').onclick=openMap;
$('dialogueNext').onclick=nextTalk;$('cinematicSkip').onclick=skipIntro;
for(const id of ['normal','hard'])$(id).onclick=()=>selectDifficulty(id==='hard');
function keydown(e){
 const k=e.code;
 if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;
 if(stage.gallery){
  if(k==='ArrowLeft'||k==='ArrowRight'){stage.angle+=(k==='ArrowLeft'?-1:1)*Math.PI/12;galleryLabel()}
  return;
 }
 if(k==='KeyM'){mute();return}
 if(state==='inventory'){if(['Escape','KeyI'].includes(k)){e.preventDefault();closeInventory()}return}
 if(state==='choice'){if(k==='Escape'){e.preventDefault();chooseVow('')}return}
 if(k==='KeyI'&&['play','paused'].includes(state)&&!run.inCinematic){e.preventDefault();openInventory();return}
 if(!$('saveConfirm').hidden){
  if(k==='Escape'){e.preventDefault();$('cancelImport').click()}
  return;
 }
 if(!$('newJourney').hidden){
  if(k==='Escape'){e.preventDefault();$('newJourney').hidden=true}
  return;
 }
 if(!$('help').hidden){if(['Escape','Enter','Space'].includes(k)){e.preventDefault();closeHelp()}return}
 if(state==='dialogue'){
  if(['Escape','Enter','KeyE','Space'].includes(k)){e.preventDefault();nextTalk()}return;
 }
 if(state==='map'){
  if(['Escape','Tab','KeyT','KeyE'].includes(k)){e.preventDefault();closeMap()}return;
 }
 if(run.inCinematic&&state==='play'){
  if(['Enter','Escape','Space','KeyE'].includes(k)){e.preventDefault();skipIntro()}return;
 }
 if(['Tab','KeyT'].includes(k)&&['play','paused'].includes(state)){e.preventDefault();openMap();return}
 if(k==='KeyH'||k==='Slash'){showHelp();return}
 if(k==='Escape'){e.preventDefault();if(state==='paused')resume();else pause();return}
 if(state!=='play'){
  if(k==='Enter'||k==='Space'){
   if(e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible')&&e.target!==$('audio'))return;
   e.preventDefault();resume();
  }return;
 }
 if(k==='KeyE'){e.preventDefault();interact();return}
 if(k==='KeyQ'){e.preventDefault();run.command('lock');return}
 if(keymap[k]||k.startsWith('Arrow'))e.preventDefault();
 held.add(k);if(keymap[k])run.command(keymap[k]);
}
addEventListener('keydown',keydown);
addEventListener('keyup',e=>held.delete(e.code));
addEventListener('blur',()=>{clearKeys();pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
function drag(e){
 if(e.pointerId!==stick)return;
 const joy=$('joystick'),r=joy.getBoundingClientRect(),x=e.clientX-(r.left+r.width/2),z=e.clientY-(r.top+r.height/2);
 const length=Math.max(r.width*.32,Math.hypot(x,z));joyX=x/length;joyZ=z/length;
 joy.firstElementChild.style.transform='translate('+joyX*r.width*.3+'px,'+joyZ*r.height*.3+'px)';
}
const joystick=$('joystick');
joystick.onpointerdown=e=>{e.preventDefault();stick=e.pointerId;joystick.setPointerCapture(stick);drag(e)};
joystick.onpointermove=drag;
for(const key of document.querySelectorAll('[data-command]')){
 key.onpointerdown=e=>{
  if(state!=='play'||run.inCinematic)return;
  e.preventDefault();key.setPointerCapture(e.pointerId);touches.set(e.pointerId,key.dataset.command);run.command(key.dataset.command)
 };
}
function release(e){touches.delete(e.pointerId);if(stick===e.pointerId){stick=null;joyX=joyZ=0;joystick.firstElementChild.style.transform='none'}}
for(const type of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,release);
document.addEventListener('contextmenu',e=>e.preventDefault());
function move(){
 const x=Number(held.has('KeyD')||held.has('ArrowRight'))-Number(held.has('KeyA')||held.has('ArrowLeft'))+joyX;
 const z=Number(held.has('KeyS')||held.has('ArrowDown'))-Number(held.has('KeyW')||held.has('ArrowUp'))+joyZ;
 if(run.isWorld){
  const turn=(Number(held.has('KeyX'))-Number(held.has('KeyZ')))*STEP*1.77;
  if(turn)stage.turnCamera(turn);
 }
 const c=Math.cos(stage.yaw),s=Math.sin(stage.yaw);
 if((held.has('KeyJ')||[...touches.values()].includes('cut'))&&run.player.window<=0)run.command('cut');
 run.update(STEP,x*c+z*s,z*c-x*s);
}
function consume(){
 for(const e of run.take()){
  stage.event(e);sound.event(e);
  switch(e.kind){
   case 'counter':notice('Phản đòn!',.64);break;
   case 'evade':notice('Né sát · Hồi sức',.64);break;
   case 'break':notice('Phá thế!',.7);break;
   case 'deflect':notice('Khiên Nón chắn đòn · Tạt sang bên',.84);break;
   case 'empty':notice('Cạn sức · Thả chém',.66);break;
   case 'unavailable':notice(e.why,.89);break;
   case 'heal':notice('+'+e.amount+' máu',.75);break;
   case 'rest':notice('Đã hồi máu và lưu đèn nghỉ',1.63);break;
   case 'phase':notice('Hồi II · Trăng máu',1.65);break;
   case 'seal':notice(e.mark==='non'?'Đã lấy Ấn Lá':'Đã lấy Ấn Gương',1.61);paintMap();break;
   case 'side':notice('Nhiệm vụ phụ · '+e.name,1.38);break;
   case 'collect':notice('Đã nhặt '+e.name,1.31);break;
   case 'loot':if(e.name)notice(e.name,1.59);break;
   case 'equip':notice('Đã trang bị '+e.name,1.15);break;
   case 'temper':notice('Đã rèn vũ khí',1.45);break;
   case 'technique':notice(e.name+(e.heal>0?' · +'+e.heal+' máu':''),.94);break;
   case 'forge':openInventory(true);break;
   case 'bell-loot':notice('Đã nhặt Chuông Tưởng Niệm',1.6);break;
   case 'choice':showChoice(e);break;
   case 'vow':notice(e.decision==='return'?'Đèn Điện Chuông và Cầu Ký đã sáng':'Đã nhận Chuông Vỡ · Trang bị trong Túi đồ',2.3);break;
   case 'cross-realm':clearKeys();notice(e.realm==='crypt'?'Xuống Hậu Lăng':'Về Điện Hoa',1.55);break;
   case 'fall-of-sen':clearKeys();$('cinematic').hidden=false;break;
   case 'drained':$('cinematic').hidden=true;clearKeys();notice('Mực nước đã rút. Tìm bậc đá phía tây bắc.',2.48);break;
   case 'major':notice(e.name,1.5);break;
   case 'undertow-phase':notice('Hồi II · Lũ tràn',1.74);break;
   case 'chapter-boss':notice(e.id==='husk'?'Hộ Chuông đã ngã. Nhặt chuông ở giá.':'Triều Ngầm đã lặng. Rước trăng ở cuối giếng.',2.34);break;
   case 'chime':notice('Đã đọc ba văn bia. Cửa Văn mở.',2.01);break;
   case 'oath':notice('Mặt gương đã nối cầu. Xuống Giếng Triều.',1.9);break;
   case 'restore':notice('Đã thắp đèn · Mở chỗ nghỉ chân lăng',1.8);break;
   case 'shortcut':notice('Đã mở Cầu Sậy · Thêm 1 bình ngọc',1.8);break;
   case 'gate':notice('Hai ấn khớp vào cửa. Lăng đã mở.',1.8);break;
   case 'lock':notice('Khóa mục tiêu · '+e.name,.86);break;
   case 'emptyLock':notice('Không có địch gần để khóa',.77);break;
   case 'free':notice('Đã mở khóa mục tiêu',.69);break;
   case 'region':bannerTime=2.32;text($('regionBanner').querySelector('h2'),e.name);break;
   case 'save':persist(e.save);break;
   case 'dialogue':showTalk(e);break;
   case 'cinematic':clearKeys();$('cinematic').hidden=false;break;
   case 'enter':$('cinematic').hidden=true;clearKeys();notice('Sen, Người Giữ Đầm',1.23);break;
   case 'win':case 'loss':stop=.92;break;
  }
 }
}
const warn=$('warning'),hintB=warn.querySelector('b'),hintS=warn.querySelector('span');
function text(el,val){if(el.textContent!==val)el.textContent=val}
function bar(id,n){const el=$(id),v='scaleX('+clamp(n)+')';if(el.style.transform!==v)el.style.transform=v}
function mark(el,has,text0){el.dataset.complete=String(has);text(el,(has?'◆ ':'◇ ')+text0)}
function paintMap(full=false){
 drawMap($(full?'mapCanvas':'minimap'),run,full,stage.yaw);
 if(!full)return;
 const list=questLog({...run.profile,realm:run.realm},run.view),root=$('journal');
 const complete=list.filter(k=>k.status==='done').length;
 text($('journalHeading'),'Nhật ký · '+complete+'/'+list.length);
 const cards=list.filter(e=>e.status!=='hidden').map(e=>{
  const row=document.createElement('article');row.dataset.state=e.status;
  const details=document.createElement('div'),h=document.createElement('strong'),p=document.createElement('p'),label=document.createElement('small');
  h.textContent=e.title;p.textContent=e.objective;label.textContent=e.category+(e.status==='done'?' · Xong':'');
  details.append(h,p);row.append(details,label);return row;
 });
 root.replaceChildren(...cards);
}
function drawUI(){
 const p=run.player,q=run.profile,world=run.isWorld,movie=run.inCinematic;
 $('hud').style.visibility=movie?'hidden':'';
 if(movie){
  $('cinematic').hidden=false;
  text($('sceneTitle'),run.introCaption.title);text($('sceneLine'),run.introCaption.line);return;
 }
 document.body.dataset.mode=run.mode;
 bar('hp',p.hp/run.limits.maxHp);bar('bleed',p.hp/run.limits.maxHp);bar('energy',p.energy/run.limits.maxEnergy);
 text($('hpText'),String(p.hp));text($('flasks'),p.potions+' bình ngọc');
 text($('boon'),'Cấp '+run.view.level+' · '+run.view.weapon.name+(run.view.weapon.rank?' +'+run.view.weapon.rank:''));
 $('crossing').hidden=true;
 const items=world?run.interaction:null;
 $('interactPrompt').hidden=!items||!!run.outcome;
 if(items){
  $('interactPrompt').firstElementChild.hidden=touch;
  text($('interactPrompt').lastElementChild,items.kind==='lantern'||items.kind==='jar'?'Nhặt '+items.name:items.name);
 }
 text($('missionText'),routeHint({...q,realm:run.realm}));
 $('mission').hidden=!world;$('minimap').hidden=!world;
 mark($('sealNon'),q.seals.includes('non'),'Ấn Lá');mark($('sealRan'),q.seals.includes('ran'),'Ấn Gương');
 const b=world?run.focus?.inRange&&run.focus.hp>0?run.focus:null:run.sen;
 $('boss').hidden=!b||world&&run.mode!=='world';
 if(b){
  bar('bossHp',b.hp/b.max);bar('bossGhost',b.hp/b.max);bar('poise',b.poise/100);
  text($('enemyName').querySelector('span'),b.phase===2?(b.kind==='sen'?'Sen, Vầng Trăng Máu':b.kind==='undertow'?'Triều Ngầm, Lũ Tràn':b.name):b.name);
 }
 $('notice').style.opacity=String(clamp(toastTime*4));
 $('regionBanner').hidden=bannerTime<=0||!world||Boolean(b);
 if(!$('regionBanner').hidden)$('regionBanner').style.opacity=String(clamp(bannerTime*2.5));
 const candidates=world?run.enemies.filter(e=>e.hp>0&&e.action==='wind'):b?.action==='wind'?[b]:[];
 candidates.sort((a,b)=>Number(run.contains(b.cast))-Number(run.contains(a.cast))||(a.duration-a.clock)-(b.duration-b.clock));
 const enemy=candidates[0]||b;
 warn.hidden=!!run.outcome||!enemy||!['wind','stun'].includes(enemy.action);
 if(!warn.hidden){
  if(enemy.action==='stun'){
   warn.className='open';text(hintB,enemy.kind==='sen'?'Sen khuỵu gối':'Đối thủ mất thế');
   text(hintS,dist(enemy,p)<5.3?(touch?'BỔ NGAY':'L · PHÁ THẾ'):'ÁP SÁT');
  }else{
   const m=MOVES[enemy.move],inZone=run.contains(enemy.cast);warn.className=(m.red?'red':'')+(enemy.cue?' cue':'');
   text(hintB,m.name);
   text(hintS,!inZone?m.inner&&dist(enemy,p)<m.inner?'VÒNG TRONG AN TOÀN':'NGOÀI TẦM':m.red?(enemy.cue?(touch?'NÉ NGAY':'SPACE · NÉ NGAY'):'KHÔNG THỂ PHẢN'):(enemy.cue?(touch?'PHẢN NGAY':'K · PHẢN NGAY'):'CHỜ CHỚP SÁNG'));
  }
 }
 if(world&&time-lastMap>.085){lastMap=time;paintMap()}
}
function paintLock(){
 const el=$('targetDot'),e=run.manual&&run.focus;
 const xy=e?stage.point(e.x,e.kind==='spirit'?1.90:2.31,e.z):null;
 el.hidden=!xy||state!=='play'||!run.isWorld;
 if(!el.hidden){el.style.left=xy[0]/stage.dpi+'px';el.style.top=xy[1]/stage.dpi+'px'}
}
function galleryLabel(){
 $('inspect').querySelector('p').textContent=({non:'Nón',ran:'Rằn',ao:'Áo Dài',lost:'Đốm',spirit:'Bóng Đầm'})[stage.kind]??'Chưng · Sen';
 $('degrees').textContent=Math.round((stage.angle*180/Math.PI%360+360)%360)+'°   ·   ←  →';
}
if(stage.gallery){screen('gallery');$('system').hidden=true;$('inspect').hidden=false;galleryLabel()}
else{$('continue').hidden=$('exportSave').hidden=!saved;selectDifficulty(hard)}
function loop(now){
 const dt=clamp((now-last)/1000,0,.106);last=now;
 if(['paused','map','dialogue','choice','inventory'].includes(state)){requestAnimationFrame(loop);return}
 if(!['loss','win'].includes(state))time+=dt;
 if(state==='play'){
  toastTime=Math.max(0,toastTime-dt);bannerTime=Math.max(0,bannerTime-dt);
  acc+=dt;
  while(acc>=STEP){move();acc-=STEP}
  consume();drawUI();sound.tick(run);
  if(run.outcome){stop-=dt;if(stop<=0)finish(run.outcome)}
 }
 if(!['loss','win'].includes(state))stage.frame(run,time,dt,state);
 paintLock();
 requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
