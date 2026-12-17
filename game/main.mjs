import {STEP,MOVES,clamp,dist} from './combat.mjs';
import {Expedition,Profile} from './expedition.mjs';
import {Stage} from './stage.mjs';
import {Sound} from './sound.mjs';
import {drawMap} from './navigation.mjs';

const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
const touch=params.has('touch')||matchMedia('(pointer:coarse)').matches;
document.body.classList.toggle('touch',touch);
const stage=new Stage($('world'),$('sky'),$('fx')),sound=new Sound();
const keymap={KeyJ:'cut',KeyK:'parry',KeyL:'heavy',Space:'dodge',ShiftLeft:'dodge',ShiftRight:'dodge',KeyR:'heal'};
const held=new Set(),touches=new Map();
let saved=load(),hard=!!saved?.hard,run=new Expedition(hard),state='menu',time=0,acc=0,last=performance.now();
let stop=0,toastTime=0,bannerTime=0,lastMap=0,joyX=0,joyZ=0,stick=null,talk=null,returnState='play';
function load(){
 try{const s=JSON.parse(localStorage.getItem(Profile));return s?.profile&&typeof s.profile==='object'?s:null}catch{return null}
}
function persist(s){
 const profile=s.profile;
 if(!profile)return;
 saved=s;
 try{localStorage.setItem(Profile,JSON.stringify(s))}catch{}
 $('continue').hidden=false;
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
 if(continueSave&&saved){hard=!!saved.hard;run=new Expedition(hard,saved.profile)}
 else if(retry)run=run.restart();
 else{run=new Expedition(hard);saved=null;try{localStorage.removeItem(Profile)}catch{}}
 selectDifficulty(hard);
 $('continue').hidden=!saved;
 stage.reset();screen('play');stop=toastTime=bannerTime=0;
 $('cinematic').hidden=$('dialogue').hidden=$('journeyMap').hidden=true;
 if(retry)notice(run.mode==='battle'?'Đã về chân Điện Hoa':run.profile.checkpoint==='north'?'Đã về đèn chân lăng':'Đã về Bến Đèn',1.30);
 if(continueSave&&run.profile.win)notice('Trăng đã trở về · Đầm Vọng',2.5);
 drawUI();
}
function finish(mode){
 const end=mode==='win',s=run.stats;
 screen(mode);
 $('verdict').textContent=end?'Trăng lại mọc':'Chưng gục ngã';
 $('detail').textContent=end?'Sen đã tỉnh. Chuông ngân trên mặt đầm.':run.mode==='world'
  ?'Các ấn đã lấy và nhiệm vụ vẫn được giữ. Trở lại từ đèn nghỉ gần nhất.'
  :(run.sen.phase===2?'Tránh xa vòng đỏ. Riêng Nguyệt thực để chừa một vòng an toàn sát Sen.':'Đợi đòn vàng lóe trắng rồi nhấn Phản. Giữ thể lực để né.');
 $('stats').textContent=end?[
  Math.floor(run.elapsed)+' giây ở Điện Hoa',s.parries+' lần phản',s.evades+' lần né sát',
  (run.profile.lit?1:0)+(run.profile.shortcut?1:0)+'/2 nhiệm vụ phụ'
 ].join('  ·  '):'Đã giữ '+run.profile.seals.length+'/2 ấn';
 const here=run.mode==='battle'?'chân Điện Hoa':run.profile.checkpoint==='north'?'đèn chân lăng':'Bến Đèn';
 $('resume').textContent=(end?'Trở về tựa game':'Thử lại tại '+here)+(touch?'':' · Enter');
}
function pause(){
 if(state!=='play'||run.outcome||run.mode==='intro')return;
 screen('paused');$('verdict').textContent='Tạm dừng';$('detail').textContent='Thở một nhịp rồi trở lại đầm sen.';
 $('stats').textContent='';$('resume').textContent='Tiếp tục';
}
function backToMenu(){run=new Expedition(hard);stage.reset();screen('menu');$('continue').hidden=!saved;selectDifficulty(hard)}
function resume(){
 if(state==='paused')screen('play');else if(state==='win')backToMenu();else if(state==='menu'||state==='loss')start(state==='loss',state==='menu'&&!!saved);
}
function notice(str,len=1.35){text($('notice'),str);toastTime=len}
function showHelp(){
 if(state==='play')pause();
 if(run.mode==='intro'||['map','dialogue'].includes(state))return;
 $('help').hidden=false;$('closeHelp').focus({preventScroll:true})
}
function closeHelp(){$('help').hidden=true}
function mute(){sound.toggle();$('audio').classList.toggle('muted',sound.muted);$('audio').setAttribute('aria-pressed',String(sound.muted))}
function openMap(){
 if(!['play','paused','map'].includes(state)||run.mode==='intro')return;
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
 talk=null;$('dialogue').hidden=true;screen('play');
}
function interact(){
 if(state==='dialogue'){nextTalk();return}
 if(state==='play'&&run.mode==='world')run.command('interact');
}
function skipIntro(){if(state==='play'&&run.mode==='intro')run.command('interact')}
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
 if(run.mode==='intro'&&state==='play'){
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
  if(state!=='play'||run.mode==='intro')return;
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
 if(full){
  const q=run.profile;
  text($('questLantern'),q.lit?'✓ Ba Ngọn Đèn: đã thắp':q.ao?'Ba Ngọn Đèn: '+q.lanterns.length+'/3 đèn':'Ba Ngọn Đèn: gặp Áo Dài ở Bến Đèn');
  text($('questJar'),q.shortcut?'✓ Vò Men Lạc: Cầu Sậy đã mở':q.jar?'Vò Men Lạc: đem vò về cho Đốm':q.lost?'Vò Men Lạc: tìm ở bờ đông Ruộng Gương':'Vò Men Lạc: gặp Đốm ở Bến Đèn');
 }
}
function drawUI(){
 const p=run.player,q=run.profile,world=run.isWorld,movie=run.mode==='intro';
 $('hud').style.visibility=movie?'hidden':'';
 if(movie){
  $('cinematic').hidden=false;
  text($('sceneTitle'),run.introCaption.title);text($('sceneLine'),run.introCaption.line);return;
 }
 document.body.dataset.mode=run.mode;
 bar('hp',p.hp/100);bar('bleed',p.hp/100);bar('energy',p.energy/100);
 text($('hpText'),String(p.hp));text($('flasks'),p.potions+' bình ngọc');
 text($('boon'),q.lit?'Ba đèn đã sáng':q.shortcut?'Cầu Sậy đã mở':'');
 $('crossing').hidden=true;
 const items=world?run.interaction:null;
 $('interactPrompt').hidden=!items||!!run.outcome;
 if(items){
  $('interactPrompt').firstElementChild.hidden=touch;
  text($('interactPrompt').lastElementChild,items.kind==='lantern'||items.kind==='jar'?'Nhặt '+items.name:items.name);
 }
 text($('missionText'),run.routeStory);
 $('mission').hidden=!world;$('minimap').hidden=!world;
 mark($('sealNon'),q.seals.includes('non'),'Ấn Lá');mark($('sealRan'),q.seals.includes('ran'),'Ấn Gương');
 const b=world?run.focus?.inRange&&run.focus.hp>0?run.focus:null:run.sen;
 $('boss').hidden=!b||world&&run.mode!=='world';
 if(b){
  bar('bossHp',b.hp/b.max);bar('bossGhost',b.hp/b.max);bar('poise',b.poise/100);
  text($('enemyName').querySelector('span'),b.phase===2?'Sen, Vầng Trăng Máu':b.name);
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
else{$('continue').hidden=!saved;selectDifficulty(hard)}
function loop(now){
 const dt=clamp((now-last)/1000,0,.106);last=now;
 if(['paused','map','dialogue'].includes(state)){requestAnimationFrame(loop);return}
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
