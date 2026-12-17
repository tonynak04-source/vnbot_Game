import * as T from './three.mjs';
import {Canvas3D} from './software.mjs';
import {castActors,fieldActor} from './mascots.mjs';
import {Field} from './field.mjs';
import {UndercryptScene,drawCryptAir} from './undercrypt-scene.mjs';
import {SurfaceReforged,arsenal} from './surface-reforged.mjs';
import {ChuongScene,drawChuongAir} from './chuong-scene.mjs';
import {deathBell,guardianSoul,trailGate} from './forest-artifacts.mjs';
import {LateScene,drawLateAir} from './late-scene.mjs';
import {lateLowerScene} from './late-world.mjs';
import {addLateWeapons} from './late-weapons.mjs';
import {paintSky,worldFloor,structures,glow} from './environment.mjs';
import {clamp,TAU,turn,MOVES} from './combat.mjs';

const {cos,sin,PI}=Math;
const ease=n=>{n=clamp(n);return n*n*(3-2*n)};
const dist2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const lerp=(a,b,t)=>a+(b-a)*t;
const vec=new T.Vector3();
const lateColors={
 'kinh-thanh-tro':[79,51,59],'thien-son-vo':[62,94,111],'bien-guong':[61,93,125],
 'dia-cung-vo-danh':[43,37,65],'nguyet-dai':[82,59,83]};
const rgb=a=>a[0]*65536+a[1]*256+a[2];

const plain=(color,opacity=1)=>new T.MeshBasicMaterial({color,opacity,transparent:opacity<1,depthWrite:opacity>=1,side:T.DoubleSide,toneMapped:false});
function disk(group,r,y,material,inner=0){
 let d=new T.Mesh(inner?new T.RingGeometry(inner,r,48):new T.CircleGeometry(r,32),material);
 d.rotation.x=-PI/2;d.position.y=y;group.add(d);return d;
}
function shadow(scene){
 const s=new T.Group();scene.add(s);
 for(let j=0;j<4;j++){let d=disk(s,1.31-.226*j,.005+j*.001,plain(0x02070d,.18+j*.045));d.scale.y=.76}
 return s;
}
function createRenderer(){
 if(!new URLSearchParams(location.search).has('cpu')){
  try{
   const canvas=document.createElement('canvas');
   const attr={alpha:true,antialias:true,powerPreference:'high-performance',premultipliedAlpha:true};
   const context=canvas.getContext('webgl2',attr)||canvas.getContext('webgl',attr);
   if(context){
    const r=new T.WebGLRenderer({canvas,context,...attr});r.setClearColor(0,0);
    r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.075;
    return r;
   }
  }catch(e){console.warn('Dùng chế độ 3D tương thích.',e.message)}
 }
 return new Canvas3D();
}
export class Stage{
 constructor(container,sky,fx){
  this.container=container;
  const search=new URLSearchParams(location.search);
  this.gallery=search.has('gallery');this.kind=search.get('gallery')||'';this.angle=Number(search.get('angle')||0)*PI/180;
  this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  this.scene=new T.Scene();this.camera=new T.PerspectiveCamera(51,1,.07,95);
  this.sky=sky;this.skyCtx=sky.getContext('2d');this.fx=fx;this.g=fx.getContext('2d');
  this.renderer=createRenderer();this.soft=this.renderer instanceof Canvas3D;
  this.mount();this.scene.fog=new T.Fog(0x33535d,12,38);
  const key=new T.DirectionalLight(0xffcf97,2.62);key.position.set(-7,9,4);
  this.rim=new T.DirectionalLight(0x99dcff,3.15);this.rim.position.set(3,5,-7);
  this.lamp=new T.PointLight(0xffb06c,4.6,8,1.2);
  this.scene.add(key,this.rim,this.lamp,new T.HemisphereLight(0xd1e3ff,0x814a43,1.6));
  worldFloor(this.scene,this.soft);
  this.worldFloorGPU=this.soft?null:this.scene.children.at(-1);
  this.objects=structures(this.scene);this.actors=castActors(this.scene);
  this.field=new Field(this.scene,this.soft);
  this.crypt=new UndercryptScene(this.scene,this.soft);
  this.surface3=new SurfaceReforged(this.scene,this.soft);
  this.forest=new ChuongScene(this.scene,this.soft);this.later=new LateScene(this.scene,this.soft);this.floorY=0;
  this.lateGate=new Map();
  this.forestGate=trailGate(this.scene,this.soft);this.guardian=guardianSoul(this.scene);
  this.baseWeapon=[...this.actors.sword.children];this.weapons=arsenal(this.actors.sword);this.weapons.set('deathbell',deathBell(this.actors.sword));addLateWeapons(this.actors.sword,this.weapons);
  this.leftRealm='surface';
  this.bust=['non','ran','ao','lost','spirit'].includes(this.kind)?fieldActor(this.scene,this.kind):null;
  this.orbit=0;this.prevMode='';this.fly=0;this.roll=0;
  this.sh=[shadow(this.scene),shadow(this.scene)];
  this.zones=Array.from({length:12},(_,i)=>{
   const geometry=new T.BufferGeometry();
   const positions=new T.BufferAttribute(new Float32Array(114*6*3),3);positions.setUsage(T.DynamicDrawUsage);
   geometry.setAttribute('position',positions);
   const mesh=new T.Mesh(geometry,plain(0xffb747,.2));mesh.frustumCulled=false;mesh.renderOrder=i+10;
   this.scene.add(mesh);return mesh;
  });
  this.locks=new T.Group();this.scene.add(this.locks);disk(this.locks,1.36,.027,plain(0xffcc7f,.67),1.33);
  this.particles=[];this.effects=[];this.yaw=0;this.t=0;this.kick=0;this.flash=0;this.pain=0;this.recoil=0;
  this.resize();new ResizeObserver(()=>this.resize()).observe(container);
 }
 mount(){
  this.container.replaceChildren(this.renderer.domElement);
  if(this.soft){this.renderer.limitW=1070;this.renderer.limitH=680;this.profileTime=0;this.profileFrames=0}
  else this.renderer.domElement.addEventListener('webglcontextlost',e=>{
   e.preventDefault();this.renderer=new Canvas3D();this.soft=true;this.mount();worldFloor(this.scene,true);this.field?.setRenderer(true);this.crypt?.setRenderer(true);this.forest?.setRenderer(true);this.later?.setRenderer(true);this.resize();
  },{once:true});
 }
 resize(){
  const W=this.container.clientWidth,H=this.container.clientHeight;if(!(W>0&&H>0))return;
  this.camera.aspect=W/H;this.camera.updateProjectionMatrix();
  this.renderer.setPixelRatio(Math.min(1.6,devicePixelRatio));this.renderer.setSize(W,H);
  const s=Math.min(devicePixelRatio,1550/W,1140/H);
  this.w=Math.round(W*s);this.h=Math.round(H*s);
  this.fx.width=this.sky.width=this.w;this.fx.height=this.sky.height=this.h;
  this.skyPhase='';this.dpi=s;
 }
 reset(){this.yaw=0;this.orbit=0;this.prevMode='';this.crossed=false;this.effects.length=this.particles.length=0;this.flash=this.kick=this.pain=this.recoil=0}
 turnCamera(theta){this.orbit+=theta;}
 point(x,y,z){return this.project(x,y+this.floorY,z)}
 project(x,y,z){
  vec.set(x,y,z).project(this.camera);
  if(vec.z>1||vec.z< -1)return null;
  return [(vec.x*.5+.5)*this.w,(.5-vec.y*.5)*this.h]
 }
 spawn(x,y,z,col,count,speed=1){
  for(let i=0;i<count;i++){
   let yaw=Math.random()*TAU,v=(1.05+Math.random()*5.8)*speed,h=.2+Math.random()*.6;
   this.particles.push({x,y,z,dx:sin(yaw)*v,dy:1+Math.random()*4.1*speed,dz:cos(yaw)*v,col,duration:h,age:0,r:.4+Math.random()*2.3});
  }
  if(this.particles.length>175)this.particles.splice(0,this.particles.length-175);
 }
 event(e){
  const k=e.kind;
  const fx=(duration,col,power=1)=>this.effects.push({...e,duration,age:0,col,power});
  const burst=(col,n=30,s=1,y=1.24)=>{this.spawn(e.x,y,e.z,col,n,s)};
  const kick=(v,f)=>{this.kick=Math.max(this.kick,v);this.flash=Math.max(this.flash,f)};
  if(k==='slash')fx(.30,e.action==='cut'?'#8cffe1':'#ffdfa0',e.action==='cut'?1:1.44);
  if(k==='dodge'){fx(.41,'#94ddda');burst('#93eff5',12,.42,.19)}
  if(k==='hit'){this.recoil=.25;kick(e.finisher?.72:e.heavy?.43:.22,e.finisher?.55:e.heavy?.26:.12);fx(.36,'#fff5ae');burst('#ffd67c',e.finisher?63:27,e.heavy?1.3:.77)}
  if(k==='wind')this.recoil=0;
  if(k==='cross-realm'||k==='cross-layer'||k==='cross-late'){
   this.yaw=this.orbit=0;this.effects.length=this.particles.length=0;kick(.49,.15);
  }
  if(k==='fall-of-sen'){kick(.81,.51);fx(1.77,'#fff2bf');burst('#ffe9b6',115,1.63,1.32)}
  if(k==='drained'){kick(.22,.26)}
  if(k==='oath'||k==='chime'||k==='vow'||k==='temper'||k==='loot'){
   fx(.72,k==='vow'?'#ffc570':'#aefad7');burst(k==='vow'?'#ffc570':'#aefad7',25,.64,.52);
  }
  if(k==='major'||k==='undertow-phase'||k==='chapter-boss'){fx(1.0,k==='chapter-boss'?'#fff1c9':'#fa857e');burst(k==='chapter-boss'?'#fff1c9':'#fa857e',45,1.24,1.22);kick(.56,.30)}
  if(k==='summon'){fx(.92,'#9af6be');burst('#b2ffcc',49,1.14,.67);kick(.37,.21)}
  if(k==='late-phase'){fx(1.19,'#ffad8c');burst('#f7b9c7',64,1.46,.25);kick(.57,.34)}
  if(k==='ending'){fx(1.29,'#f7d8ff');burst('#dfc9ff',91,1.42,.26);kick(.18,.44)}
  if(k==='art-zone'){fx(.46,'#d2b9ff');burst('#c3acff',24,.88,.23)}
  if(k==='forest-phase'){fx(.96,'#ffa86a');burst('#ffc073',52,1.38,.23);kick(.44,.25)}
  if(k==='choice-made'||k==='judgement'||k==='ring'||k==='rescue'){fx(.82,'#d7ffbd');burst('#c6f9b3',28,.86,.87);kick(.28,.18)}
  if(k==='technique'){fx(.40,'#98ffed');burst('#9bf4df',20,.87,.95);kick(.18,.07)}
  if(k==='collect'||k==='restore'||k==='seal'||k==='shortcut'||k==='rest'){fx(.75,'#d7ffbe');burst('#bfff9f',39,.64,.56);kick(.14,.05)}
  if(k==='gate'||k==='cinematic'){fx(1.35,'#ffe4ad');burst('#ffe4ad',59,.80,.76);kick(.35,.19)}
  if(k==='deflect'){fx(.32,'#edd1a7');burst('#ffc777',26,.93,1.12);kick(.16,.18)}
  if(k==='faint'){fx(.6,'#ccedd8');burst('#6afde3',24,.65,.71)}
  if(k==='impact'){fx(.42,MOVES[e.cast.move].red?'#ff584c':'#ffbb69');burst('#ff9267',22,1,.11);kick(.19,0)}
  if(k==='cue')fx(.28,e.red?'#ff7d61':'#fffad1');
  if(k==='counter'||k==='break'){fx(.59,'#a7fff5');burst('#c3fff0',44,1.2);kick(.4,.38)}
  if(k==='wound'){this.pain=.64;kick(.55,.12);burst('#ff6445',35)}
  if(k==='evade'){fx(.56,'#8fdadf');kick(.16,.14)}
  if(k==='heal'||k==='bless'){fx(.81,'#a1ffd2');burst('#b6ffc3',28,.34,.52)}
  if(k==='phase'||k==='win'||k==='enter'){fx(1.42,k==='phase'?'#ff7479':'#ffe3a1');burst(k==='phase'?'#ff7479':'#ffe3a1',55,1.6);kick(.5,.48)}
 }
 frame(run,time,delta,state){
  if(!this.w||!this.h)return;
  // Only downshift on sustained frame pressure, never during the initial
  // texture build. Resolution changes are unrelated to the fixed combat step.
  if(this.soft&&state==='play'&&time>.8&&this.renderer.limitW>810){
   this.profileTime+=delta;this.profileFrames++;
   if(this.profileTime>1.5){
    if(this.profileFrames/this.profileTime<28){
     this.renderer.limitW=Math.max(800,this.renderer.limitW-145);
     this.renderer.limitH=Math.round(this.renderer.limitW*.655);
     this.renderer.setSize(this.container.clientWidth,this.container.clientHeight);
    }
    this.profileTime=0;this.profileFrames=0;
   }
  }
  const memory=run.realm==='surface'&&run.enemies?.find(e=>e.role==='sen-memory'&&(e.hp>0||run.time-e.lastHit<1.2));
  const g=this.camera,t=time,b=memory||run.sen||run.boss,p=run.player,m=state==='menu'&&!this.gallery,red=b.phase===2&&!run.profile?.senFallen&&run.outcome!=='win',path=run.mode==='path';
  const explore=run.mode==='world',intro=run.mode==='intro',after=run.mode==='after-sen',zone=explore?run.zone.name:'';
  const crypt=run.realm==='crypt'&&!this.gallery&&!m,forest=run.realm==='chuong'&&!this.gallery&&!m;
  const late=run.realm==='late'&&!this.gallery&&!m,region=late?run.late.region:'';
  const level=forest?run.chuong.layer:'',Y0=this.floorY=late||forest?run.floorY:0;
  const last=run.chronicleState?.ending?.id??'',latePhase=late&&run.focus?.phase>1&&run.focus?.inRange;
  const raging=forest&&run.enemies.some(e=>e.role==='lord'&&e.phase===2&&e.inRange&&e.hp>0);
  const high=crypt&&run.enemies.some(e=>e.kind==='undertow'&&e.inRange&&e.phase===2&&e.hp>0);
  this.scene.userData.realm=late?'late':forest?'chuong':crypt?'crypt':'surface';
  const world=explore&&!this.gallery&&!m;
  if(this.prevMode!==run.mode&&world)this.yaw=this.orbit;
  this.prevMode=run.mode;
  const menu=m,vert=g.aspect<1;
  const current=late?region+'-'+Number(latePhase)+'-'+last:forest?level+'-'+Number(run.chuong.night)+'-'+Number(raging):crypt?(high?'under-red':'under-moon'):red?'blood':run.profile?.win?'dawn':'gold';
  if(current!==this.skyPhase){
   if(late){
    drawLateAir(this.sky,region,latePhase);
    const sc=this.skyCtx;
    if(last==='hai-trang'){
     const x=this.w*.29,y=this.h*.27,r=this.h*.075;glow(sc,x,y,r*3.3,'#dbdbff93');
     sc.beginPath();sc.arc(x,y,r,0,TAU);sc.fillStyle='#eeeaff';sc.fill();
    }else if(last==='tra-ten'||last==='giu-bac'){
     const ink=sc.createLinearGradient(0,0,0,this.h);
     ink.addColorStop(0,last==='tra-ten'?'#163a5d92':'#512a1482');ink.addColorStop(1,'#17142337');
     sc.fillStyle=ink;sc.fillRect(0,0,this.w,this.h);
    }
   }else if(forest){
    drawChuongAir(this.sky,level,run.chuong.night);
    if(raging){const sc=this.skyCtx,war=sc.createLinearGradient(0,0,0,this.h);war.addColorStop(0,'#bb4e4088');war.addColorStop(1,'#2b112466');sc.fillStyle=war;sc.fillRect(0,0,this.w,this.h);}
   }else if(crypt)drawCryptAir(this.sky,high);
   else{
    paintSky(this.sky,red&&!after);
    if(run.profile?.win){const sc=this.skyCtx,g=sc.createLinearGradient(0,0,0,this.h);g.addColorStop(0,'#faac6a45');g.addColorStop(.65,'#9ab87c15');g.addColorStop(1,'#0000');sc.fillStyle=g;sc.fillRect(0,0,this.w,this.h)}
   }
   this.skyPhase=current;this.rim.color.setHex(late?(latePhase?0xff837f:region==='dia-cung-vo-danh'?0xbaa5ff:0xc6e4fd):red||high||raging?0xff5e77:crypt||level==='well'?0x79dafa:level==='canopy'?0xf4d974:forest?0x96d8aa:0x99dcff)
  }
  const fieldFog=late?rgb(lateColors[region]):forest?(raging?0x72404a:level==='well'?0x233f53:level==='canopy'?0x485547:0x375449):crypt?(high?0x422841:0x172d39):zone==='Rừng Nón'?0x243f44:zone==='Ruộng Gương'?0x44556c:0x33535d;
  this.scene.fog.color.setHex(fieldFog);
  if(this.soft){
   const colored=late?lateColors[region]:forest?(raging?[83,48,58]:level==='well'?[32,55,71]:level==='canopy'?[69,81,66]:[48,72,65]):crypt?(high?[61,35,57]:[31,49,62]):zone==='Rừng Nón'?[54,76,64]:zone==='Ruộng Gương'?[69,77,101]:[50,78,86];
   this.renderer.skyFog=0xff000000|colored[2]<<16|colored[1]<<8|colored[0];
  }
  this.kick=Math.max(0,this.kick-delta*1.48);this.flash=Math.max(0,this.flash-delta*2.7);this.pain=Math.max(0,this.pain-delta*1.23);this.recoil=Math.max(0,this.recoil-delta);
  const shake=this.reduced?0:this.kick**1.35,jx=shake*.37*sin(t*117),jy=shake*.29*cos(t*132);
  const {hero,queen,chung,sen,sword,staff,thread,wings,halo,deep,rose}=this.actors;
  const gallery=this.gallery;
  if(gallery){
   const z=10.27*Math.max(1,1.62/g.aspect);
   g.position.set(0,2.35,this.bust?z*.831:z);g.lookAt(0,this.bust?1.58:1.73,0);
   hero.position.set(-2.36,0,0);hero.rotation.y=this.angle;queen.position.set(1.45,0,0);queen.rotation.y=this.angle;
   hero.scale.setScalar(1.32);queen.scale.setScalar(1.14);g.fov=37;
  }else if(menu){
   g.position.set(vert?.10:.11*sin(t*.31),vert?2.02:1.85,vert?10.44:7.96);
   g.lookAt(0,vert?1.58:1.52,0);g.fov=vert?57:44;
   hero.position.set(vert?-.64:.38,0,vert?2.77:2.51);hero.rotation.y=.26+.10*sin(t*.6);
   queen.position.set(vert?.68:Math.min(3.8,g.aspect*2.055),0,-1.52);queen.rotation.y=-.32+.13*sin(t*.34);
   hero.scale.setScalar(vert?.86:.97);queen.scale.setScalar(vert?1.03:1.19);
  }else if(intro){
   const u=run.intro,v=vert?.79:1;g.fov=vert?61:47;
   const f=(a,b,n)=>lerp(a,b,ease(n));
   if(u<2.21){g.position.set(f(5.76,3.25,u/2.21)*v,f(2.8,1.64,u/2.21),f(10.3,7.06,u/2.21));g.lookAt(.18,1.21,1.15)}
   else if(u<4.68){const n=(u-2.21)/2.47;g.position.set(f(-3.85,-2.29,n)*v,f(1.93,2.58,n),f(5.36,3.53,n));g.lookAt(0,1.79,-1.0)}
   else{const n=(u-4.68)/2.02;g.position.set(f(-.72,.72,n),f(2.07,3.18,n),f(5.64,p.z+5.92,n));g.lookAt(0,1.37,f(-.20,4.72,n))}
   hero.position.set(p.x,0,p.z);hero.rotation.y=p.dir;queen.position.set(b.x,0,b.z);queen.rotation.y=b.dir;
   hero.scale.setScalar(.865);queen.scale.setScalar(1.32);
  }else if(after){
   const u=run.intro,ratio=vert?.93:1,poly=(a,b,x)=>lerp(a,b,ease(x));
   if(u<1.86){
    g.position.set(poly(2.86,4.18,u/1.86)*ratio,poly(3.18,2.36,u/1.86),poly(5.96,4.8,u/1.86));
    g.lookAt(b.x,1.28,b.z);g.fov=vert?64:48;
   }else if(u<4.04){
    const n=(u-1.86)/2.18;
    g.position.set(poly(-2.32,-4.16,n),poly(3.12,4.73,n),poly(3.02,.94,n)*ratio);
    g.lookAt(poly(-5.71,-7.87,n),poly(.88,1.26,n),poly(-3.68,-5.45,n));g.fov=vert?62:55;
   }else{
    const n=(u-4.04)/2.08;
    g.position.set(poly(-4.61,-4.23,n),poly(2.30,1.85,n),poly(-1.18,-2.48,n)*ratio);
    g.lookAt(-7.7,1.32,-5.23);g.fov=vert?59:52;
   }
   hero.position.set(p.x,0,p.z);hero.rotation.y=p.dir;queen.position.set(b.x,0,b.z);queen.rotation.y=b.dir;
  }else if(world){
   const at=run.focus, lock=run.manual&&at&&at.hp>0;
   const target=lock?Math.atan2(p.x-at.x,p.z-at.z):this.orbit;
   this.yaw+=turn(this.yaw,target)*(1-Math.exp(-delta*(lock?8:5.5)));
   const u=sin(this.yaw),v=cos(this.yaw),n=lock?clamp((run.gap-2)/8):0;
   const d=((late?6.32:forest?5.81:crypt?5.81:5.46)+.63*n)*(vert?1.26:1)-shake*.32,a=.90+(.20*n),Y=(late?3.89:crypt?3.82:3.15)+1.31*(lock?1-n:0);
   g.position.set(p.x+u*d+a*v+jx,Y0+Y+jy,p.z+v*d-a*u);
   g.lookAt(p.x-u*(1.98+.49*n),Y0+1.04+.16*n,p.z-v*(1.98+.49*n));
   g.fov=vert?61:52;
   hero.position.set(p.x,0,p.z);hero.rotation.y=p.dir;hero.scale.setScalar(.865);
   queen.position.set(b.x,0,b.z);queen.rotation.y=b.dir;
  }else{
   hero.scale.setScalar(.865);queen.scale.setScalar(1.32);
   const n=clamp((run.gap-2)/7),v=vert?Math.max(1,Math.min(1.41,.8/g.aspect)):1;
   if(this.wasMenu||path)this.yaw=run.yaw;
   this.yaw+=turn(this.yaw,run.yaw)*(1-Math.exp(-delta*11));
   if(path)this.crossed=true;
   const blend=path?0:this.crossed?ease(run.elapsed/.62):1;
   const yaw=this.yaw,back=lerp(5.23,5.92+n*.16,blend),up=lerp(2.65,5.45-2.28*n,blend);
   const shoulder=lerp(.34,1.43-.60*n,blend),reach=lerp(2.09,1.19+n*2.72,blend);
   const ux=sin(yaw),uz=cos(yaw),d=back*v-shake*.46;
   g.position.set(p.x+ux*d+uz*shoulder+jx,up+jy,p.z+uz*d-ux*shoulder);
   g.lookAt(p.x-ux*reach,lerp(1.35,1.40+n*.03,blend),p.z-uz*reach);
   g.fov=lerp(48,54,blend)-1.6*this.kick+(vert?4.5:0);
   hero.position.set(p.x,0,p.z);queen.position.set(b.x,0,b.z);hero.rotation.y=p.dir;queen.rotation.y=b.dir;
  }
  this.wasMenu=menu;g.updateProjectionMatrix();g.updateMatrixWorld();
  if(this.bust){
   this.bust.g.visible=gallery;this.bust.g.rotation.y=this.angle;
   this.bust.g.scale.setScalar(1.62);
   if(this.bust.hand){
    if(this.kind==='non')this.bust.hand.position.set(.83,-.05,.60);
    if(this.kind==='ran'){this.bust.hand.position.set(-.75,.82,.26);this.bust.hand.rotation.z=-.65}
   }
  }
  hero.visible=!this.bust||!gallery;queen.visible=!crypt&&!forest&&!late&&(!world||p.z<12.0)&&(!this.bust||!gallery);
  this.field.root.visible=!crypt&&!forest&&!late;
  if(this.worldFloorGPU)this.worldFloorGPU.visible=!crypt&&!forest&&!late&&!this.soft;
  if(this.field.floorGPU)this.field.floorGPU.visible=!crypt&&!forest&&!late&&!this.soft;
  if(run.profile&&!crypt&&!forest&&!late)this.field.update(run,this,t,delta,world);
  this.forest.frame(run,this,t,delta,forest);
  this.later.frame(run,this,t,delta,late);
  this.updateLowerLate(run,world&&!crypt&&!late);
  this.forestGate.visible=crypt&&Boolean(run.chuong?.available);
  const slot=this.guardian.g,soul=run.summonAt;
  slot.visible=(forest||late)&&Boolean(soul)&&run.summonSeconds>0;
  if(slot.visible){
   slot.position.set(soul.x,(late?run.groundY(soul.x,soul.z):Y0)+.09+.07*sin(t*6.8),soul.z);slot.rotation.y=soul.dir;
   slot.scale.setScalar(.78+clamp(run.summonSeconds/.5)*.17);
   this.guardian.body.rotation.z=.092*sin(t*6.4);this.guardian.body.rotation.x=.11*sin(t*2.8);
  }
  if(run.profile?.senFallen!==undefined){
   this.crypt.frame(run,this,t,delta,crypt);
   this.surface3.frame(run,this,t,delta,!crypt&&!forest&&!late&&!gallery&&!menu);
  }
  const weapon=run.lateRpg?.equipped??run.forestRpg?.equipped??run.rpg?.equipped??'broken';
  for(const [id,obj] of this.weapons)obj.visible=id===weapon;
  for(const obj of this.baseWeapon)obj.visible=!this.weapons.has(weapon);
  const renderPlace=late?'late:'+region:forest?'chuong:'+level:this.scene.userData.realm;
  if(this.leftRealm!==renderPlace){this.leftRealm=renderPlace;this.fadeIn=.34;}
  this.fadeIn=Math.max(0,(this.fadeIn??0)-delta);
  this.sh[0].visible=hero.visible;this.sh[1].visible=queen.visible;
  for(const {obj,x,z,r,gate} of this.objects){
   vec.set(x,1,z).applyMatrix4(g.matrixWorldInverse);
   obj.visible=!crypt&&!forest&&!late&&(-vec.z>r*.25)&&Math.abs(vec.x)<-vec.z*Math.tan(g.fov*PI/360)*g.aspect+r;
   if(gate&&-vec.z<5.4)obj.visible=false;
   if(!gate&&-vec.z<4.64&&Math.abs(vec.x)<1.79)obj.visible=false;
   // Do not place the entrance over the active player when orbiting outside the ring.
   if(gate&&z>0&&!path&&!menu&&g.position.z>z-3.8)obj.visible=false;
  }
  const attack=['cut','heavy','finish'].includes(p.action),roll=p.action==='dodge',parry=p.action==='parry';
  const swing=attack?ease((p.clock-p.attack.land+.124)/.232):0,side=p.combo===2?-1:1;
  const pace=p.go*(!menu&&!gallery?1:0),stride=sin(p.walk*3.1),huff=sin(t*3.3)*.024;
  const spin=roll?ease(p.clock/.452):0;
  hero.position.y=Y0+.03+Math.abs(stride)*.114*pace+(roll?.4*sin(PI*spin):0);
  chung.body.rotation.set(roll?2*PI*spin:attack?-.19*sin(PI*swing):-.1*pace,attack?side*(swing-.42)*1.43:.045*stride*pace,p.action==='hurt'?.25:parry?-.16:stride*.048*pace);
  // Body pivot is raised during the somersault so it never goes through the floor.
  if(roll){chung.body.position.y=.82*(1-cos(TAU*spin));chung.body.position.z=-.82*sin(TAU*spin)}
  else chung.body.position.set(0,0,0);
  chung.body.scale.set(1-huff*.41,run.outcome==='loss'?.55:parry?.85:1+huff,1);
  chung.feet.forEach((q,i)=>{q.position.set((i?1:-1)*.35,.15+.22*Math.max(0,stride*(i?1:-1))*pace,.065+stride*pace*(i?1:-1)*.25);q.visible=!roll});
  thread.forEach((q,i)=>{
   q.rotation.x=(i?.019:-.27)+(.015+.06*pace)*sin(t*6-i*.88);
   if(i===0)q.scale.setScalar(menu?.52:.91);
   q.rotation.y=(i?.03:-.54)+(.16+pace*.05)*cos(t*4-i*.63);
   q.rotation.z=.05*sin(t*6-i);
  });
  sword.visible=!roll&&p.action!=='heal';
  if(attack){
   const phi=(swing-.5)*3.47*side;
   sword.position.set(-.68*sin(phi),.88-.39*cos(phi),.63*cos(phi));
   sword.rotation.order='YXZ';sword.rotation.set(1.44-.30*cos(phi),-phi,side*.12);
  }else{
   sword.position.set(-.76,.62+huff,.29);sword.rotation.order='XYZ';
   sword.rotation.set(parry?.52:.37,0,parry?-1.02:menu&&vert?-.16:menu||gallery?.45:.81+.13*sin(p.walk*3.1)*pace);
  }
  const bz=b.action==='wind'?clamp(b.clock/b.duration):0,stun=b.action==='stun',phase=b.action==='phase',wind=b.action==='wind',strike=b.action==='recover'&&b.clock<.34,fall=memory?memory.hp<=0:run.outcome==='win'||Boolean(run.profile?.senFallen);
  const lift=wind&&MOVES[b.move].shape==='spot'?ease(bz)*1.09:0;
  const bob=.071*sin(t*3.7);
  queen.position.y=.166+bob+lift+(phase?.54*sin(b.clock*PI/2):0)+(intro?.53*ease((run.intro-1.4)/2.5):0);
  queen.rotation.z=stun?-.13:wind?-.085*bz:this.recoil*.62;
  sen.body.rotation.set(stun?.25:wind?-.11*bz:.0,0,fall?-.52:.016*sin(t*3.53));
  sen.body.scale.y=fall?.61:stun?.73:1+bob*.24;
  halo.rotation.z=t*(red?.43:.17);halo.visible=!fall;
  wings.forEach((o,i)=>{
   const distance=i-3;
   o.rotation.z=distance*(intro?lerp(.08,.445,ease((run.intro-1.31)/2.85)):stun?.65:wind?.52+.075*bz:.442)+.035*sin(t*2.2+i);
   o.rotation.x=-.17+.045*sin(t*3.55-i)-(fall?.95:0);
   const s=fall?.53:stun?.72:phase?1.15:wind?1+.10*bz:intro?lerp(.52,1.04,ease(run.intro/3.4)):1;
   o.scale.setScalar(s);
  });
  deep.color.setHex(red?0xac1836:0x812849);rose.color.setHex(red?0xf65e68:0xc3546d);
  const liftArm=wind?ease(bz):0;
  staff.position.set(1.11,1.33+liftArm*.50,.21+liftArm*.37);
  staff.rotation.set(.12+liftArm*.61,0,stun?-1.34:strike?lerp(1.55,-.5,ease(b.clock/.34)):wind?-.56-liftArm*.91:menu?-.27+.03*sin(t*2.37):-.48+.062*sin(t*2.37));
  if(red&&wind){staff.rotation.y=bz*1.62;staff.rotation.x=bz*1.49}
  const target=world?run.manual&&run.focus:!path&&!intro&&!after&&b;
  this.locks.visible=!!target&&!menu&&!gallery&&(world||!fall);
  if(target){this.locks.position.set(target.x,Y0,target.z);this.locks.scale.setScalar(world?.62:1)}
  this.sh[0].position.set(hero.position.x,Y0,hero.position.z);this.sh[1].position.set(queen.position.x,0,queen.position.z);
  this.sh[0].scale.setScalar(.85);this.sh[1].scale.setScalar(1.33-lift*.19);
  this.lamp.position.set(hero.position.x-1.24,Y0+2.74,hero.position.z+1.1);
  this.telegraph(run,gallery);
  this.renderer.render(this.scene,g);
  this.paint(run,t,delta,menu,gallery);
 }
 updateLowerLate(run,on){
  const entries=on?lateLowerScene(run.late)?.markers??[]:[];
  for(const o of this.lateGate.values())o.visible=false;
  for(const a of entries){
   if(a.hiddenOnMap||run.realm==='chuong'&&run.chuong.layer!=='forest')continue;
   let g=this.lateGate.get(a.id);
   if(!g){
    g=new T.Group();this.scene.add(g);this.lateGate.set(a.id,g);
    const metal=plain(0xb38e6b,.94),glow=plain(0xd3aaea,.91);
    const place=(geom,material,x,y,z)=>{let o=new T.Mesh(geom,material);o.position.set(x,y,z);g.add(o);return o;};
    if(a.kind==='portal'){
     for(const x of [-1.39,1.39])place(new T.CylinderGeometry(.18,.28,2.65,7),metal,x,1.32,0);
     const lintel=place(new T.TorusGeometry(1.42,.11,6,32,PI),metal,0,2.35,0);lintel.material=metal;
    }
    place(new T.OctahedronGeometry(.25),glow,0,1.76,0);disk(g,.9,.023,plain(0xad90dd,.35),.83);
   }
   g.visible=dist2(run.player,a)<31;g.position.set(a.x,a.y??0,a.z);
  }
 }
 telegraph(run,gallery){
  const b=run.boss;
  const casting=gallery||run.outcome?[]:run.isWorld?run.enemies.filter(e=>e.hp>0&&e.action==='wind'):b.action==='wind'?[b]:[];
  casting.sort((a,b)=>(a.duration-a.clock)-(b.duration-b.clock));
  for(let i=0;i<this.zones.length;i++){
   const k=i%4,foe=casting[(i/4)|0];
   const zone=this.zones[i],geo=zone.geometry,attr=geo.attributes.position,y=this.floorY+.021+i*.002;
   zone.visible=!!foe;
   if(!foe)continue;
   const m=MOVES[foe.move],cast=foe.cast,color=m.red?0xff493d:0xffb347;
   const inward=k>=2,outline=k%2===1;
   let r=inward?Math.max(.006,clamp(foe.clock/foe.duration)):1;
   if(m.inner)r=(m.inner+(m.reach-m.inner)*r)/m.reach;
   const pts=this.contour(cast,m,r),inner=m.inner?this.contour(cast,m,m.inner/m.reach):null;
   let n=0;
   const v=(x,z)=>attr.setXYZ(n++,x,run.realm==='late'?run.groundY(x,z)+.029+i*.002:y,z);
   if(outline){
    for(const pp of inner&&!inward?[pts,inner]:[pts])for(let j=0;j<pp.length;j++){
     const a=pp[j],q=pp[(j+1)%pp.length],dx=q[0]-a[0],dz=q[1]-a[1];
     const sc=(inward?.016:foe.cue?.044:.023)/(Math.hypot(dx,dz)||1),ux=-dz*sc,uz=dx*sc;
     v(a[0]-ux,a[1]-uz);v(a[0]+ux,a[1]+uz);v(q[0]+ux,q[1]+uz);
     v(q[0]+ux,q[1]+uz);v(q[0]-ux,q[1]-uz);v(a[0]-ux,a[1]-uz);
    }
   }else{
    for(let j=0;j<pts.length;j++){
     const next=(j+1)%pts.length;
     if(inner){v(...inner[j]);v(...pts[j]);v(...pts[next]);v(...pts[next]);v(...inner[next]);v(...inner[j]);}
     else{v(cast.x,cast.z);v(...pts[j]);v(...pts[next]);}
    }
   }
   geo.setDrawRange(0,n);geo.userData.used=n;attr.needsUpdate=true;
   zone.material.color.setHex(outline&&foe.cue?0xfffbd9:color);
   zone.material.opacity=outline?(inward?.76:.95):(inward?.105:run.contains(cast)?.27:.12);
  }
 }
 contour(c,m,r=1){
  const points=[],d=m.reach*r;
  if(m.shape==='lane'){
   for(const [f,s] of [[-.61,-1],[d,-1],[d,1],[-.61,1]]){
    points.push([c.x+f*sin(c.dir)+s*m.half*cos(c.dir),c.z+f*cos(c.dir)-s*m.half*sin(c.dir)]);
   }
  }else{
   if(m.shape==='arc')points.push([c.x,c.z]);
   const half=m.span||PI;
   for(let i=0;i<=54;i++){
    const a=c.dir+half*(2*i/54-1);points.push([c.x+sin(a)*d,c.z+cos(a)*d]);
   }
  }
  return points;
 }
 path(points,y,fill,stroke,width=1,closed=true){
  const g=this.g;g.beginPath();let n=0,cut=false;
  for(const [x,z,h] of points){
   const p=this.point(x,h??y,z);if(!p){cut=true;continue}
   if(!n||cut)g.moveTo(...p);else g.lineTo(...p);n++;cut=false;
  }
  if(!n)return;
  if(closed)g.closePath();
  if(fill){g.fillStyle=fill;g.fill()}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
 }
 paint(run,t,dt,menu,gallery){
  const g=this.g,w=this.w,h=this.h,p=run.player,b=run.boss;
  g.clearRect(0,0,w,h);g.save();

  g.globalCompositeOperation='lighter';
  const scale=h/690;
  for(let i=0;i<this.objects.length;i++){
   const {obj,x,z,gate}=this.objects[i];
   if(!obj.visible||gate||gallery||obj.children.length<6)continue;
   const heroZ=-vec.copy(this.actors.hero.position).applyMatrix4(this.camera.matrixWorldInverse).z;
   const lightZ=-vec.set(x,1,z).applyMatrix4(this.camera.matrixWorldInverse).z;
   if(lightZ>heroZ+4.5)continue;
   const pt=this.point(x,1.05*obj.scale.y,z),low=this.point(x,.12,z);if(!pt||!low)continue;
   const r=clamp(Math.abs(pt[1]-low[1])*.87,6,h*.17);
   glow(g,...pt,r,'#ff993f54');glow(g,...pt,r*.43,'#ffbb6467');
  }
  if(!menu&&!gallery&&run.mode==='path'&&!run.blessing){
   for(const s of [-1,1]){
    const q=this.point(s*1.36,.3,12.3);if(!q)continue;
    glow(g,...q,scale*51,s<0?'#49f7db62':'#ffaa395f');
    for(let i=0;i<16;i++){
     const v=(t*.72+.75*sin(32*i)+1)%1;
     const pt=this.point(s*1.36+.3*cos(i*5+t),v*1.43,12.33+sin(i*9)*.4);
     if(pt){g.fillStyle=s<0?'#8effcd':'#ffbe7b';g.fillRect(...pt,1.9*scale,3.1*scale)}
    }
   }
  }
  if(b.action==='wind'&&!gallery){
   const m=MOVES[b.move],a=run.tell,color=m.red?'#ff483f':'#ffb747',cast=b.cast;
   g.globalAlpha=.62+.28*a;

   if(m.shape==='spot'){
    const q=this.point(cast.x,.03,cast.z);
    if(q){let r=scale*35*a;glow(g,...q,r,'#ff56359a')}
   }
  }
  g.globalAlpha=1;
  for(const o of this.effects){
   o.age+=dt;const u=clamp(o.age/o.duration),fade=1-u;
   g.globalAlpha=fade;
   const v=this.point(o.x,1.17,o.z),c=o.col;
   if(o.kind==='slash'){
    const swing=[];
    for(let j=0;j<=19;j++){
     let a=(j/19-.50)*3.25*(o.combo===2?-1:1),f=o.dir+a,r=(1.42+.66*u)*o.power;
     swing.push([o.x+r*sin(f),o.z+r*cos(f),.93-.25*cos(a)-.14*a]);
    }
    this.path(swing,0,null,c+'83',scale*18*fade,false);
    this.path(swing,0,null,c,scale*4.8*fade,false);
    this.path(swing,0,null,'#fffffb',scale*1.3*fade,false);
   }else if(o.kind==='impact'){
    let m=MOVES[o.cast.move],points=this.contour(o.cast,m,1+.09*u);
    this.path(points,.06+u*.19,m.inner?null:c+'3d',c,scale*6*fade);
    if(m.inner)this.path(this.contour(o.cast,m,m.inner/m.reach),.06+u*.19,null,c,scale*5*fade);
    if(m.shape==='arc')this.path(points.slice(1),.72+u*.55,null,c,scale*10*fade,false);
    if(m.shape==='spot'){
     const q=this.point(o.x,.12,o.z);
     if(q){const r=scale*(85-72*u);glow(g,...q,r,'#ff74499d');g.fillStyle=c+'65';g.fillRect(q[0]-r*.3,0,r*.6,q[1]);}
    }
   }else if(o.kind==='dodge'){
    for(let j=0;j<4;j++){
     const d=(j-1.5)*.26,x=o.x+d*cos(o.dir),z=o.z-d*sin(o.dir);
     this.path([[x,z],[x+sin(o.dir)*2.6,z+cos(o.dir)*2.6]],.23+j*.15,null,c+'ba',2.9*scale*fade,false);
    }
   }else if(v){
    const r=scale*(o.kind==='hit'?63:o.kind==='cue'?78:141);
    glow(g,...v,r,c+'83');
    g.save();g.translate(...v);g.rotate(o.kind==='hit'?-.45:0);
    g.fillStyle='#fffbe6';g.fillRect(-r*.91,-scale*.9,r*1.82,scale*1.8);
    if(['cue','counter','break'].includes(o.kind)){g.fillRect(-scale,-r*.52,scale*2,r*1.04)}
    g.restore();
    if(o.kind!=='hit'){
     g.beginPath();g.arc(...v,r*(.20+u),0,TAU);g.strokeStyle=c;g.lineWidth=scale*2*fade;g.stroke();
    }
   }
  }
  this.effects=this.effects.filter(o=>o.age<o.duration);
  for(const d of this.particles){
   d.age+=dt;d.x+=d.dx*dt;d.y+=d.dy*dt;d.z+=d.dz*dt;d.dy-=9.9*dt;
   const q=this.point(d.x,d.y,d.z);if(!q||d.y<0)continue;
   g.globalAlpha=clamp(1-d.age/d.duration);g.fillStyle=d.col;const r=d.r*scale;
   g.fillRect(q[0],q[1],r,r*1.77);
  }
  this.particles=this.particles.filter(o=>o.age<o.duration&&o.y>0);
  g.globalAlpha=1;
  if(!gallery){
   for(let j=0;j<(this.reduced?13:73);j++){
    const x=w*((j*.618+.02*sin(t*.34+j)+2)%1),y=h*((j*.738+1-.034*t*(j%4+1)+65)%1);
    const size=scale*(.85+.7*sin(j*77+t));
    g.fillStyle=j%3?'#ffc57987':'#ffe8a2bb';g.fillRect(x,(y+h)%h,size,size*1.44);
   }
  }
  g.restore();
  if(run.realm==='late'&&!menu&&!gallery){
   this.later.atmosphere({g,w,h,camera:this.camera,point:(x,y,z)=>this.project(x,y,z)},run,t);
   if(run.artZone&&run.artZone.until>run.time){
    const a=run.artZone,pts=[];
    for(let j=0;j<52;j++)pts.push([a.x+sin(j*TAU/52)*a.radius,a.z+cos(j*TAU/52)*a.radius,run.groundY(a.x+sin(j*TAU/52)*a.radius,a.z+cos(j*TAU/52)*a.radius)-this.floorY+.041]);
    this.path(pts,.04,'#a991eb2b','#c3a5f8a0',Math.max(1.65,scale*2.99));
   }
  }else if(run.realm==='chuong'&&!menu&&!gallery){
   this.forest.atmosphere({g,w,h,point:(x,y,z)=>this.project(x,y,z)},run,t);
  }else if(run.realm==='crypt'&&!menu&&!gallery){
   this.crypt.atmosphere(this,run,t);
   if(this.forestGate.visible){
    const at=this.forestGate.position,xy=this.point(at.x,1.78,at.z);
    if(xy)glow(g,...xy,scale*28,'#acd88f73');
   }
  }
  else if(run.profile){
   this.field.effects(this,run,t,menu||gallery);
   if(run.profile?.senFallen!==undefined)this.surface3.overlay(this,run,t);
  }
  if(this.fadeIn>.009){
   g.save();g.globalAlpha=this.fadeIn/.34;g.fillStyle='#071219';g.fillRect(0,0,w,h);g.restore();
  }
  if(this.flash>.03&&!this.reduced){g.globalAlpha=this.flash*.6;g.fillStyle='#ffddb9';g.fillRect(0,0,w,h);g.globalAlpha=1}
  if(this.pain>.02){
   const gradient=g.createRadialGradient(w/2,h/2,h*.19,w/2,h/2,w*.62);gradient.addColorStop(0,'#c90b0b00');gradient.addColorStop(1,'#dc1e0e');g.fillStyle=gradient;g.globalAlpha=this.pain;g.fillRect(0,0,w,h);g.globalAlpha=1;
  }
 }
}
