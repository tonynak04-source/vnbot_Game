import {Run,STEP,MOVES,clamp} from './combat.mjs';
import {Stage} from './stage.mjs';
import {Sound} from './sound.mjs';
const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
const touch=params.has('touch')||matchMedia('(pointer:coarse)').matches;
document.body.classList.toggle('touch',touch);
const stage=new Stage($('world'),$('sky'),$('fx')),sound=new Sound();
const keymap={KeyJ:'cut',KeyK:'parry',KeyL:'heavy',Space:'dodge',ShiftLeft:'dodge',ShiftRight:'dodge',KeyR:'heal'};
const held=new Set(),touches=new Map();
let run=new Run(),hard=false,state='menu',time=0,acc=0,last=performance.now(),stop=0,toastTime=0,joyX=0,joyZ=0,stick=null;
function screen(name){
 state=name;document.body.dataset.state=name;
 if(document.activeElement?.tagName==='BUTTON')document.activeElement.blur();
 clearKeys();last=performance.now();acc=0;
}
function clearKeys(){held.clear();touches.clear();stick=null;joyX=joyZ=0;$('joystick').firstElementChild.style.transform='none'}
function start(retry=false){
 sound.start();sound.bell(165);
 run=retry?run.restart():new Run(hard);
 stage.reset();screen('play');stop=toastTime=0;
 if(retry&&run.mode==='battle')notice('Trở về chân cầu',1.22);
 drawUI();
}
function finish(mode){
 const end=mode==='win',s=run.stats;
 screen(mode);
 $('verdict').textContent=end?'Trăng lại mọc':'Chưng gục ngã';
 $('detail').textContent=end?'Sen đã tỉnh. Chuông ngân trên mặt đầm.':
  (run.boss.hp<run.boss.max*.51?'Đòn đỏ xuyên qua thế đỡ. Hãy lăn khi vòng sáng khép lại.':'Chờ đòn vàng lóe trắng rồi nhấn Phản. Đừng vung kiếm đến cạn sức.');
 $('stats').textContent=Math.floor(run.elapsed)+' giây  ·  '+s.parries+' lần phản  ·  '+s.evades+' lần né sát  ·  '+s.punish+' đòn phá thế';
 $('resume').textContent=(end?'Qua cầu lần nữa':'Thử lại tại chân cầu')+(touch?'':'  ·  Enter');
}
function pause(){
 if(state!=='play'||run.outcome)return;
 screen('paused');$('verdict').textContent='Tạm dừng';$('detail').textContent='Thở một nhịp rồi trở lại đầm sen.';$('stats').textContent='';$('resume').textContent='Tiếp tục';
}
function resume(){if(state==='paused')screen('play');else if(state==='menu'||state==='win'||state==='loss')start(state==='loss')}
function notice(str,len=1.35){$('notice').textContent=str;toastTime=len}
function showHelp(){if(state==='play')pause();$('help').hidden=false;$('closeHelp').focus({preventScroll:true})}
function closeHelp(){$('help').hidden=true}
function mute(){sound.toggle();$('audio').classList.toggle('muted',sound.muted);$('audio').setAttribute('aria-pressed',String(sound.muted))}
$('start').onclick=()=>start();$('resume').onclick=resume;$('pause').onclick=pause;$('audio').onclick=mute;
$('showHelp').onclick=$('stopHelp').onclick=showHelp;$('closeHelp').onclick=closeHelp;
$('toMenu').onclick=()=>{run=new Run(hard);stage.reset();screen('menu')};
for(const id of ['normal','hard'])$(id).onclick=()=>{
 hard=id==='hard';$('normal').setAttribute('aria-pressed',String(!hard));$('hard').setAttribute('aria-pressed',String(hard));
 $('start').firstElementChild.textContent=hard?'Thử thách':'Vào trận';
};
function keydown(e){
 const k=e.code;
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(stage.gallery){
  if(k==='ArrowLeft'||k==='ArrowRight'){stage.angle+=(k==='ArrowLeft'?-1:1)*Math.PI/12;galleryLabel()}
  return;
 }
 if(e.repeat)return;
 if(!$('help').hidden){if(['Escape','Enter','Space'].includes(k)){e.preventDefault();closeHelp()}return}
 if(k==='KeyM'){mute();return}
 if(k==='KeyH'||k==='Slash'){showHelp();return}
 if(k==='Escape'){e.preventDefault();if(state==='paused')resume();else pause();return}
 if(state!=='play'){
  if(k==='Enter'||k==='Space'){
   if(e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible')&&e.target!==$('audio'))return;
   e.preventDefault();resume();
  }return;
 }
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
 key.onpointerdown=e=>{e.preventDefault();key.setPointerCapture(e.pointerId);touches.set(e.pointerId,key.dataset.command);run.command(key.dataset.command)};
}
function release(e){touches.delete(e.pointerId);if(stick===e.pointerId){stick=null;joyX=joyZ=0;joystick.firstElementChild.style.transform='none'}}
for(const type of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,release);
document.addEventListener('contextmenu',e=>e.preventDefault());
function move(){
 const x=Number(held.has('KeyD')||held.has('ArrowRight'))-Number(held.has('KeyA')||held.has('ArrowLeft'))+joyX;
 const z=Number(held.has('KeyS')||held.has('ArrowDown'))-Number(held.has('KeyW')||held.has('ArrowUp'))+joyZ;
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
   case 'empty':notice('Cạn sức · Thả chém',.66);break;
   case 'unavailable':notice(e.why,.79);break;
   case 'heal':notice('+'+e.amount+' máu',.75);break;
   case 'phase':notice('Hồi II · Trăng máu',1.65);break;
   case 'enter':notice('Sen, Người Giữ Đầm',1.23);break;
   case 'win':case 'loss':stop=.92;break;
  }
 }
}
const warn=$('warning'),hintB=warn.querySelector('b'),hintS=warn.querySelector('span');
function text(el,val){if(el.textContent!==val)el.textContent=val}
function bar(id,n){$(id).style.transform='scaleX('+clamp(n)+')'}
function drawUI(){
 const b=run.boss,p=run.player,path=run.mode==='path';
 bar('hp',p.hp/100);bar('bleed',p.hp/100);bar('energy',p.energy/100);bar('bossHp',b.hp/b.max);bar('bossGhost',b.hp/b.max);bar('poise',b.poise/100);
 text($('hpText'),String(p.hp));text($('flasks'),p.potions+' bình ngọc');text($('boon'),run.blessing==='leaf'?'Ấn Lá':run.blessing==='flame'?'Ấn Lửa':'');
 $('boss').hidden=path;$('crossing').hidden=!path;$('gifts').hidden=!!run.blessing;
 text($('guide'),run.blessing?(run.blessing==='leaf'?'Thêm một bình ngọc':'Đòn phản phá thế mạnh hơn'):(touch?'Đẩy cần trái về trước · Chọn một bên cầu':'Giữ W · Chọn bên trái hoặc phải'));
 text($('enemyName').querySelector('span'),b.phase===1?'Sen, Người Giữ Đầm':'Sen, Vầng Trăng Máu');
 $('notice').style.opacity=String(clamp(toastTime*4));
 warn.hidden=run.outcome!==''||!['wind','stun'].includes(b.action);
 if(warn.hidden)return;
 if(b.action==='stun'){
  warn.className='open';text(hintB,'Sen khuỵu gối');text(hintS,run.gap<5.3?(touch?'BỔ NGAY':'L · PHÁ THẾ'):'ÁP SÁT');return;
 }
 const m=MOVES[b.move];warn.className=(m.red?'red':'')+(b.cue?' cue':'');
 text(hintB,m.name);
 text(hintS,!run.danger?'NGOÀI TẦM':m.red?(b.cue?(touch?'NÉ NGAY':'SPACE · NÉ NGAY'):'KHÔNG THỂ PHẢN'):(b.cue?(touch?'PHẢN NGAY':'K · PHẢN NGAY'):'CHỜ CHỚP SÁNG'));
}
function galleryLabel(){$('degrees').textContent=Math.round((stage.angle*180/Math.PI%360+360)%360)+'°   ·   ←  →'}
if(stage.gallery){screen('gallery');$('system').hidden=true;$('inspect').hidden=false;galleryLabel()}
function loop(now){
 const dt=clamp((now-last)/1000,0,.106);last=now;
 if(state==='paused'){requestAnimationFrame(loop);return}
 if(!['loss','win'].includes(state))time+=dt;
 if(state==='play'){
  toastTime=Math.max(0,toastTime-dt);
  acc+=dt;
  while(acc>=STEP){move();acc-=STEP}
  consume();drawUI();sound.tick(run);
  if(run.outcome){stop-=dt;if(stop<=0)finish(run.outcome)}
 }
 if(!['loss','win'].includes(state))stage.frame(run,time,dt,state);
 requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
