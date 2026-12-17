// Reforged surface stretch: traverse Hang Keng, claim its ore, then watch
// the flooded stair at Điện Hoa rise when Sen falls.
import * as T from './three.mjs';
import {decorateUndercrypt,setUndercryptState} from './undercrypt-art.mjs';
import {caveVariant,surface3} from './undercrypt.mjs';
import {glow} from './environment.mjs';
import {TAU,clamp,dist} from './combat.mjs';
import {obscuresPlayer} from './camera-clear.mjs';
const {PI}=Math;
const b=new T.BoxGeometry(),stone=new T.IcosahedronGeometry(1,1),shard=new T.OctahedronGeometry(.5),
 pot=new T.CylinderGeometry(.5,.59,1,9),ring=new T.TorusGeometry(.64,.046,5,27);
const m=(color,roughness=.67,metalness=.16)=>new T.MeshStandardMaterial({color,roughness,metalness});
const f=(color,opacity=1)=>new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity>=1,side:T.DoubleSide,toneMapped:false});
const basalt=m(0x243944),slate=m(0x2e4854),ore=m(0x9dbbb0,.38,.48),brocade=m(0x6c5057),
 brass=m(0xb89565,.44,.42),ember=f(0xffa868),teal=f(0x9cffda),dark=m(0x211f35),mahogany=m(0x63413d);
const wall=m(0x1e3341,.88);
function put(g,geo,mm,x,y,z,sx=1,sy=sx,sz=sx){const o=new T.Mesh(geo,mm);o.position.set(x,y,z);o.scale.set(sx,sy,sz);g.add(o);return o}
function place(p,x,z){const q=new T.Group();q.position.set(x,0,z);p.add(q);return q}
function post(p,x,z,sp=1){
 const o=place(p,x,z);o.scale.setScalar(sp);
 put(o,pot,basalt,0,.1,0,.8,.20,.8);put(o,pot,brass,0,.27,0,.61,.12,.61);
 put(o,b,dark,0,.523,0,.36,.38,.33);put(o,b,ember,0,.817,0,.43,.258,.41);
 put(o,pot,brass,0,.964,0,.58,.082,.58);put(o,shard,ember,0,1.097,0,.14,.31,.14);
 return o;
}
function cave(parent){
 const {x,z}=caveVariant.entrance,p=place(parent,x,z),geo=new T.DodecahedronGeometry(1,0);
 for(let side of [-1,1]){
  for(let i=0;i<6;i++){
   const z=-i*1.12-.36,x=side*(2.37+.19*Math.sin(i*2.7)),n=1.08+(i%4)*.27;
   const o=put(p,stone,i%2?basalt:slate,x,.60+n*.18,z,n*.97,1.1+n*.44,n*1.12);
   o.rotation.set(i*.49,side*.37+i*.80,side*.19);
   const q=put(p,geo,wall,x+side*.34,1.92,z+.21,n*1.1,1.22,n*.93);
   q.rotation.set(-.24*i,.92*i,side*.24);
  }
  const c=put(p,stone,slate,side*1.50,2.99,-.88,1.01,.53,1.32);c.rotation.z=side*.48;
  post(p,side*1.33,.60,.70);
  put(p,shard,ore,side*1.84,.52,-2.32,.20,1.34,.38).rotation.z=side*.31;
 }
 for(let i=0;i<7;i++){
  const o=put(p,stone,wall,(i-3)*.62,3.04+(Math.abs(i-3)%3)*.16,-1.46+(i%3)*.46,1.32,.61,1.44);
  o.rotation.set(.14*i,i*1.45,(i-3)*.17);
 }
 const shadow=put(p,new T.PlaneGeometry(5.2,6.81),f(0x091b27,.47),0,.008,-2.7);shadow.rotation.x=-Math.PI/2;
 const plaque=put(p,b,basalt,0,2.75,.18,1.38,.33,.13);
 for(const x of [-.43,0,.43])put(p,shard,brass,x,2.73,.286,.19,.17,.085);
 return p;
}
function forge(parent){
 const x=surface3[0].x,z=surface3[0].z,g=place(parent,x+.58,z-.29);
 put(g,pot,basalt,0,.225,0,1.26,.45,1.25);put(g,pot,brass,0,.49,0,1.07,.13,1.04);
 put(g,b,dark,-.08,.686,-.06,.88,.27,.681);put(g,b,ore,-.10,.868,-.08,1.18,.11,.56);
 put(g,shard,ore,.55,.866,-.09,.53,.29,.54).rotation.z=PI*.51;
 for(let j=0;j<5;j++)put(g,shard,ember,-.60+Math.sin(j*2.3)*.17,.31+j*.09,.57+Math.cos(j*3)*.19,.103,.18,.091);
 post(g,-.97,.59,.62);
 const y=.47;put(g,b,mahogany,.88,y,.41,.67,.81,.62);
 put(g,b,brocade,.885,.96,.401,.72,.18,.74);
 return g;
}
function chest(parent,x,z){
 const p=place(parent,x,z);
 put(p,b,mahogany,0,.18,0,.85,.35,.52);put(p,b,brass,0,.37,0,.82,.071,.53);
 for(const s of [-1,1])put(p,b,brass,s*.28,.224,0,.082,.361,.54);
 const lid=put(p,b,mahogany,0,.435,0,.83,.14,.54);
 for(let n=0;n<4;n++)put(p,shard,teal,.2*Math.sin(n*2.12),.62+n*.085,.17*Math.cos(n*2.3),.12,.26,.15);
 return p;
}
export class SurfaceReforged{
 constructor(scene,soft){
  this.scene=scene;this.root=place(scene,0,0);
  this.cave=cave(this.root);this.caveWalls=this.cave.children.filter(o=>o.isMesh&&o.position.y>1.1);
  this.forge=forge(this.root);this.ore=chest(this.root,surface3[1].x,surface3[1].z);
  this.portal=decorateUndercrypt('entrance',{quality:soft?'lite':'full',open:true,rise:0});
  this.portal.position.set(-8.05,0,-5.73);this.portal.rotation.y=PI*.27;this.portal.scale.setScalar(.73);this.root.add(this.portal);
  this.steps=place(this.root,-7.46,-5.02);this.steps.rotation.y=PI*.28;
  for(let j=0;j<6;j++){
   const s=put(this.steps,b,j%2?slate:basalt,0,-j*.084,.68-j*.48,3.1-j*.09,.19,.58);
   if(j%2===0)put(this.steps,b,brass,0,s.position.y+.102,s.position.z+.23,2.97-j*.081,.025,.062);
  }
  this.water=place(this.root,-8.03,-5.61);
  for(let j=0;j<3;j++){
   const o=put(this.water,new T.CircleGeometry(3.52+j*.55,42),f(j%2?0x3f6694:0x58aaa7,.14+j*.044),0,.033+.004*j,0,1,.73,1);o.rotation.x=-PI/2;
  }
  this.waterRing=put(this.water,new T.RingGeometry(4.21,4.27,42),f(0x96e2dd,.64),0,.058,0,1,.72,1);this.waterRing.rotation.x=-PI/2;
  this.q=new T.Vector3();this.rise=0;this.item=null;
 }
 frame(run,stage,t,dt,on){
  this.root.visible=on;
  if(!on)return;
  const p=run.player,q=run.profile,c=stage.camera;
  for(const o of [this.cave,this.forge,this.ore,this.portal,this.steps,this.water]){
   this.q.set(o.position.x,1,o.position.z).applyMatrix4(c.matrixWorldInverse);
   const isCave=o===this.cave;
   o.visible=this.q.z<(isCave?4.8:3.9)&&this.q.z>-43&&Math.abs(this.q.x)<-this.q.z*Math.tan(c.fov*PI/360)*c.aspect+(isCave?6.8:4.5);
  }
  const cave=this.cave.position;
  if(this.cave.visible)for(const o of this.caveWalls)
   o.visible=!run.isWorld||!obscuresPlayer(c,p,cave.x+o.position.x,o.position.y,cave.z+o.position.z,o.scale.x,o.scale.y,o.scale.z);
  this.ore.visible&&=q.seals.includes('non')&&!q.oreTaken;
  const target=q.drained?(run.mode==='after-sen'?run.drain:1):0;
  this.rise+=clamp(dt*10)*(target-this.rise);
  this.portal.visible&&=q.drained;
  if(this.portal.visible)setUndercryptState(this.portal,{open:true,rise:this.rise});
  this.steps.visible&&=this.rise>.45;
  this.water.visible&&=(!q.drained||this.rise<.96);
  this.water.position.y=-this.rise*.56;
  this.water.scale.setScalar(.95-this.rise*.52+.019*Math.sin(t*2.46));
  this.item=run.interaction;
 }
 overlay(stage,run,t){
  if(!this.root.visible||!run.isWorld)return;
  const p=run.player,g=stage.g,items=surface3;
  g.save();g.globalCompositeOperation='lighter';
  if(this.forge.visible&&dist(p,items[0])<15){
   const q=stage.point(items[0].x,1.1,items[0].z);if(q)glow(g,...q,stage.h*.089,'#ff9644bc');
   for(let i=0;i<14;i++){const h=(t*.79+i*.412)%1,pt=stage.point(items[0].x+.58+.24*Math.sin(39*i+h),.34+h*1.75,items[0].z+.14*Math.sin(i*3));
    if(pt){g.fillStyle='#ffac6598';g.fillRect(...pt,1.37,2.0)}
   }
  }
  if(this.item&&items.some(e=>e.id===this.item.id)){
   const it=this.item,point=stage.point(it.x,1.52+.13*Math.sin(t*2.9),it.z);
   if(point){const [x,y]=point;glow(g,x,y,stage.h*.038,'#a5ffe89b');g.fillStyle='#fff1c1';g.beginPath();g.moveTo(x,y-6);g.lineTo(x+4.5,y);g.lineTo(x,y+6);g.lineTo(x-4.5,y);g.fill()}
  }
  g.restore();
 }
}
// Blade art is matched to the data reducer's equipped ID; it changes immediately.
export function arsenal(parent){
 const entries=new Map();
 const mount=(name)=>{const g=new T.Group();parent.add(g);g.visible=false;entries.set(name,g);return g};
 let q=mount('reed');put(q,pot,mahogany,0,.09,0,.079,2.62,.079);
 put(q,shard,teal,0,1.56,0,.39,.95,.19);put(q,b,brass,0,1.28,0,.44,.084,.18);
 q=mount('moon');put(q,pot,dark,0,-.21,0,.119,.52,.112);
 put(q,b,brass,0,.04,0,.55,.097,.21);
 const blade=new T.Shape();blade.moveTo(-.011,0);blade.bezierCurveTo(-.23,.70,-.08,1.42,.63,1.98);blade.bezierCurveTo(.23,1.24,.19,.63,.25,.08);blade.closePath();
 const eg=new T.ExtrudeGeometry(blade,{depth:.083,bevelEnabled:true,bevelThickness:.059,bevelSize:.043,bevelSegments:2,curveSegments:13});
 put(q,eg,ore,0,0,-.035);put(q,shard,teal,.15,.44,.07,.097,.32,.04);
 q=mount('bell');put(q,pot,mahogany,0,.054,0,.112,1.25,.11);
 put(q,new T.CylinderGeometry(.33,.60,.82,12),brass,0,1.01,0,.91,1,.91);
 put(q,ring,ember,0,.636,0,.87).rotation.x=PI/2;
 put(q,shard,teal,0,.45,0,.204,.34,.204);
 q=mount('vow');put(q,pot,brass,0,-.23,0,.111,.62,.111);
 put(q,eg,brass,0,0,0,.8,1.06,1.1);put(q,shard,teal,.036,.92,.11,.22,1.32,.135);
 return entries;
}
