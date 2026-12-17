// Đầm Vọng art direction: lacquer over stone, blue karst fog, terraced water.
// The diffuse atlas is procedural; structural/staging silhouettes are real 3D.
// Static foliage is baked into spatially batched meshes. Interactives stay separate.
import * as T from './three.mjs';
import {mapBounds,sites,berms,roads,land,boulders,actors,findings,fighters,landmarks,dxy} from './region.mjs';
import {decorateLandmark} from './field-art.mjs';
import {fieldActor} from './mascots.mjs';
import {glow} from './environment.mjs';
import {TAU,clamp,MOVES} from './combat.mjs';
import {obscuresPlayer} from './camera-clear.mjs';
const {sin,cos,PI}=Math;
const box=new T.BoxGeometry(),rock=new T.IcosahedronGeometry(1,0),boulderGeo=new T.IcosahedronGeometry(1,1);
const post=new T.CylinderGeometry(.44,.55,1,7),prism=new T.CylinderGeometry(.46,.46,1,6),gem=new T.OctahedronGeometry(.5);
const standard=(color,roughness=.62,metalness=.1)=>new T.MeshStandardMaterial({color,roughness,metalness});
const solid=(color)=>new T.MeshBasicMaterial({color});
const stone=standard(0x2d4853),ink=standard(0x182330),bronze=standard(0xc09b60,.45,.62);
const vapor=solid(0x8cf7cf),sapphire=solid(0x70f2ff),sun=solid(0xffd76f),coal=solid(0x7a673e);
const palette={bark:[0x272639,0x342f3b,0x4c4138,0x504b41],leaf:[0x163738,0x284847,0x436053,0x587051,0x1b4b57],
 ground:[0x27353d,0x3b515a,0x617980,0x354452,0x576265],rice:[0x61817b,0x6e8279,0x8b9c77,0x526778]};
const splitmix=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)|0;return (seed>>>0)/4294967296};
const sc=(a,t)=>a[Math.min(a.length-1,(t*a.length)|0)];
function make(parent,geo,mat,x=0,y=0,z=0,sx=1,sy=sx,sz=sx){
 const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(sx,sy,sz);parent.add(o);return o;
}
function oval(g,x,z,xr,zr,c){
 g.beginPath();g.ellipse(x,z,xr,zr,0,0,TAU);g.fillStyle=c;g.fill();
}
function line(g,pts,color,w=1,cap='round'){
 g.beginPath();for(const p of pts)g.lineTo(...p);
 g.lineWidth=w;g.lineCap=cap;g.lineJoin='round';g.strokeStyle=color;g.stroke();
}
function face(g,pts,c){
 g.beginPath();for(const p of pts)g.lineTo(...p);g.closePath();g.fillStyle=c;g.fill();
}
function hueBand(g,x,z,r,cols){
 const a=g.createRadialGradient(x,z,.15*r,x,z,r);
 cols.forEach(([t,color])=>a.addColorStop(t,color));
 g.fillStyle=a;g.fillRect(x-r,z-r,r*2,r*2);
}
function mapPaint(){
 const W=2208,H=2392,S=23; // bounds 96 × 104 metres
 const out=document.createElement('canvas');out.width=W;out.height=H;
 const water=out.getContext('2d',{willReadFrequently:true});
 const atlas=document.createElement('canvas');atlas.width=W;atlas.height=H;
 const g=atlas.getContext('2d'),r=splitmix(501541);
 const to=(x,z)=>[(x-mapBounds.minX)*S,(z-mapBounds.minZ)*S];
 water.fillStyle='#0d2431';water.fillRect(0,0,W,H);
 for(const [x,z,rr,c] of [[-27,34,22,'#204f54bd'],[24,42,25,'#304758db'],[0,63,24,'#0c5852aa'],[0,16,28,'#26395e89'],[-41,26,12,'#23687673'],[-27,72,11,'#b05d2d35'],[29,47,20,'#90375341']])glow(water,...to(x,z),rr*S,c);
 for(let i=0;i<5810;i++){
  const x=r()*W,z=r()*H,k=r();
  const l=k>.985?3+r()*65:4+r()*19;
  line(water,[[x-l,z],[x,z+sin(z*.228)*1.7]],k>.992?'#96c7cb7c':k>.70?'#6e97ab52':'#17132972',k>.94?1:.6);
 }
 // Hold one coherent land silhouette. The floor under bridges is painted
 // while rails, lanterns, stairs, huts, trees and rocks retain true depth.
 function mask(c,r0=0,roadsOnly=false){
  for(const d of [...Object.values(sites),...berms]){
   if(roadsOnly||d===sites.arena)continue;
   oval(g,...to(d.x,d.z),(d.r+r0)*S,(d.r+r0)*S,c);
  }
  for(const path of roads){
   if(path.style==='bridge'||path.unlock)continue;
   line(g,path.points.map(([x,z])=>to(x,z)),c,(path.w+r0)*2*S);
  }
 }
 mask('#081720',.61);mask('#79958a',.17);mask('#314652',0);
 g.globalCompositeOperation='source-atop';
 for(const [x,z,rad,c] of [[-24,37,15,'#66916f8d'],[25,41,15,'#9c91978a'],[0,67,13,'#a0865d8c'],[0,23,9,'#7080a5a3'],[-5,44,11,'#0d2835ac'],[17,50,13,'#82a7a053'],[-17,46,11,'#1d555fa3']])glow(g,...to(x,z),rad*S,c);
 // Veins of mineral color rather than uniform flat gray.
 for(let i=0;i<1550;i++){
  const x=r()*W,z=r()*H,k=r()*67+3;
  oval(g,x,z,k*(.65+r()*.83),k*.48,i%4===0?'#97ad9516':i%3===0?'#132d3530':'#20364019');
 }
 const pave=(route,color,edge)=>{
  if(route.unlock||route.style==='bridge')return;
  const pp=route.points.map(([x,z])=>to(x,z));
  line(g,pp,'#192d3e9b',route.w*1.52*S);
  line(g,pp,edge,route.w*1.04*S);line(g,pp,color,route.w*.87*S);
  for(let i=0;i<pp.length-1;i++){
   const a=pp[i],b=pp[i+1],d=Math.hypot(a[0]-b[0],a[1]-b[1]),ux=(b[0]-a[0])/d,uz=(b[1]-a[1])/d;
   const dx=-uz,dz=ux;
   for(let t=0;t<d;t+=19+r()*8){
    const x=a[0]+t*ux,z=a[1]+t*uz;
    const h=15+r()*6,w=route.w*S*(.28+r()*.15);
    const P=(u,v)=>[x+u*ux+v*dx,z+u*uz+v*dz];
    face(g,[P(0,-w),P(0,w),P(h,w*.98),P(h,-w*.90)],r()>.62?'#50606c':'#44545c');
    line(g,[P(0,-w),P(0,w)],'#738879',1);line(g,[P(h,-w),P(h,w)],'#22304185',1.25);
    if(r()>.48)line(g,[P(0,1),P(h,6)],'#263c4e8f',1);
   }
  }
 };
 for(const p of roads)pave(p,p.style==='forest'?'#485644':p.style==='field'?'#5c6373':'#4c5664','#778374');
 const ornaments=[[0,69.45,2.4],[0,23,3.2],[-23,37,4.5],[25.4,40.3,4.3]];
 for(const [x,z,v] of ornaments){
  const [X,Z]=to(x,z);const scale=v*S;
  oval(g,X,Z,scale,scale,'#1f303aba');
  for(const r0 of [1,.91,.77,.45,.40,.21]){
   g.beginPath();g.arc(X,Z,r0*scale,0,TAU);g.strokeStyle=r0>.8?'#a98d5ea0':'#b2c2c077';g.lineWidth=r0>.8?2.3:1.1;g.stroke();
  }
  for(let i=0;i<14;i++){
   const a=i*TAU/14;face(g,[[X+scale*sin(a-.085)*.92,Z+scale*cos(a-.085)*.92],
    [X+scale*sin(a)*.49,Z+scale*cos(a)*.49],[X+scale*sin(a+.085)*.92,Z+scale*cos(a+.085)*.92]],'#a48c5a72')
  }
 }
 // Southern terraces form shallow inky reflecting pools with thin wet ridges.
 for(let j=0;j<11;j++){
  const [X,Z]=to(25.2,41.1),r0=(9-.45*j)*S;
  g.beginPath();g.ellipse(X,Z,r0,r0*.72,-.47,.63,3.90);
  g.strokeStyle=j%2?'#91bab976':'#3b79938c';g.lineWidth=j%2?2.8:6;g.stroke();
 }
 for(let i=0;i<30000;i++){
  const x=r()*W,z=r()*H;g.fillStyle=i%2?'#14213046':'#bddfc02d';g.fillRect(x,z,.65+r()*2.6,.52+r()*1.4);
 }
 for(let i=0;i<420;i++){
  const x=r()*W,z=r()*H,v=r();if(v>.52){
   face(g,[[x-3,z],[x+6,z-2],[x+5,z+1],[x+1,z+2]],r()>.33?'#d8be6870':'#8ed6c57f');
  }else if(v<.21){
   const m=1+r()*8;line(g,[[x,z],[x+m,z+r()*2],[x+m*1.3,z+r()*4],[x+m*1.8,z+r()*7]],'#1b273591',1);
  }
 }
 g.globalCompositeOperation='source-over';

 // Moon and lantern pools. Diffuse reflections are deliberately broad so the
 // low-resolution CPU renderer retains colour separation at distance.
 for(const [x,z,rr,c] of [[-4,65,4,'#ffae4755'],[6,65,3,'#ffd88344'],[-25,36,5,'#95ce8040'],[24,41,5,'#7dcfff37'],[0,25,4,'#519dff4a']])glow(water,...to(x,z),rr*S,c);
 // Blend distant water into the painted horizon; keep walkable land opaque.
 water.globalCompositeOperation='destination-in';
 for(const [ex,ez,n] of [[W,0,.16],[0,H,.16]]){
  const edge=water.createLinearGradient(0,0,ex,ez);
  edge.addColorStop(0,'#0000');edge.addColorStop(n,'#000');edge.addColorStop(1-n,'#000');edge.addColorStop(1,'#0000');
  water.fillStyle=edge;water.fillRect(0,0,W,H);
 }
 water.globalCompositeOperation='source-over';
 water.drawImage(atlas,0,0);
 return out;
}
class Scatter{
 constructor(scene,soft){this.scene=scene;this.soft=soft;this.chunks=new Map();this.transform=new T.Object3D();this.colors=new T.Color()}
 add(geo,x,y,z,sx,sy,sz,color,yaw=0,rx=0,rz=0){
  const u=Math.floor(x/10.5),v=Math.floor(z/10.5),key=u+','+v;
  let ch=this.chunks.get(key);
  if(!ch){ch={g:new T.Group(),b:new Map(),x:(u+.5)*10.5,z:(v+.5)*10.5,c:0,removable:[]};this.scene.add(ch.g);this.chunks.set(key,ch)}
  if(!ch.b.has(geo))ch.b.set(geo,[]);
  ch.b.get(geo).push([x,y,z,sx,sy,sz,color,yaw,rx,rz]);ch.c++;
 }
 finish(){
  const m=standard(0xffffff,.79,.09);const o=this.transform;
  for(const ch of this.chunks.values())for(const [geo,arr] of ch.b.entries()){
   const j=new T.InstancedMesh(geo,m,arr.length);
   for(let i=0;i<arr.length;i++){
    const [x,y,z,sx,sy,sz,c,ry,rx,rz]=arr[i];o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.scale.set(sx,sy,sz);o.updateMatrix();
    j.setMatrixAt(i,o.matrix);j.setColorAt(i,this.colors.setHex(c));
   }
   j.computeBoundingSphere();ch.g.add(j);
   if(arr.some(a=>a[1]+a[4]>2.1))ch.removable.push({j,arr,hidden:new Uint8Array(arr.length)});;
  }
 }
 update(camera,cpu,x,z){
  const ve=new T.Vector3(),vfov=Math.tan(camera.fov*PI/360)*camera.aspect;
  for(const ch of this.chunks.values()){
   const d=dxy(ch.x,ch.z,x,z);
   ve.set(ch.x,1,ch.z).applyMatrix4(camera.matrixWorldInverse);
   ch.g.visible=d<(cpu?38:67)&&ve.z<8.4&&Math.abs(ve.x)<-ve.z*vfov+10.5;
   if(!ch.g.visible)continue;
   const o=this.transform,near=d<16.5,p={x,z};
   for(const pack of ch.removable){
    for(let i=0;i<pack.arr.length;i++){
     const [u,y,v,sx,sy,sz,,ry,rx,rz]=pack.arr[i];
     const hide=near&&y+sy>2.1&&obscuresPlayer(camera,p,u,y,v,sx,sy,sz)?1:0;
     if(hide===pack.hidden[i])continue;
     pack.hidden[i]=hide;o.position.set(u,y,v);
     o.rotation.set(rx,ry,rz);o.scale.set(hide?0:sx,hide?0:sy,hide?0:sz);
     o.updateMatrix();pack.j.setMatrixAt(i,o.matrix);pack.j.instanceMatrix.needsUpdate=true;
    }
   }
  }
 }
}
function lantern(scene, x,z,style='old',s=1){
 const g=new T.Group();scene.add(g);g.position.set(x,0,z);g.scale.setScalar(s);
 const matte=standard(style==='field'?0x2e4f66:0x4a342a,.75),halo=solid(style==='field'?0x8fddde:0xffd58b);
 make(g,post,stone,0,.11,0,.57,.25,.57);
 make(g,post,matte,0,.5,0,.18,.83,.16);
 make(g,prism,ink,0,.91,0,.45,.12,.45);
 make(g,prism,halo,0,1.09,0,.319,.28,.32);
 for(const a of [0,TAU/3,TAU*2/3])make(g,box,bronze,sin(a)*.15,1.095,cos(a)*.15,.026,.27,.026);
 const roof=make(g,new T.ConeGeometry(.28,.21,6),matte,0,1.33,0);roof.rotation.y=.18;
 make(g,gem,bronze,0,1.49,0,.08,.14,.08);
 return {g,light:g.children[3],y:1.09*s,x,z,style};
}
const pine=new T.CylinderGeometry(.19,1,1,6);
function tree(s,x,z,h,random,mode){
 const n=mode==='forest'?3:2,theta=random()*TAU;
 s.add(post,x,h*.38,z,h*.135,h*.88,h*.135,sc(palette.bark,random()),theta,0,(random()-.5)*.15);
 for(let i=0;i<n;i++){
  const width=h*(.37-.071*i),y=h*(.63+.236*i);
  s.add(pine,x+.13*i,y,z-.11*i,width,h*(.63-.06*i),width*1.11,sc(palette.leaf,random()),theta+i*.56,.05*i,.05*i);
 }
}
const blades=new T.ConeGeometry(.5,1,3);
function statues(s,random){
 const r=random;
 for(let i=0;i<175;i++){
  const x=r()*83-41.5,z=12+r()*68,d=land(x,z);
  if(d<-.15||d>6.75||z<17&&Math.abs(x)<5.7)continue;
  let size=.65+r()*1.89;const h=(size*.73+r()*.23);
  s.add(i%4?rock:boulderGeo,x,h*.52-.19,z,size,h,size*(.63+r()*.42),sc(palette.ground,r()),r()*TAU,(r()-.5)*.6,(r()-.5)*.5);
  if(i%2===0&&z>23&&z<53&&x< -11&&d<4.8)tree(s,x,z,2.40+r()*2.12,r,'forest');
  if(i%3===0&&z>61&&d<3.63)tree(s,x,z,2+r()*2.4,r,'dock');
 }
 // Distinct forests beyond playable land. The tree line avoids the branch's entry and clearing.
 for(let i=0;i<39;i++){
  const a=r()*TAU,xx=-25+sin(a)*(8.5+r()*6.5),zz=37+cos(a)*(8.5+r()*6.4);
  if(land(xx,zz)<-1.15&&Math.abs(xx+25)<8.3)continue;
  tree(s,xx,zz,2.60+r()*4.05,r,'forest');
 }
 for(let i=0;i<170;i++){
  const a=r()*TAU,rr=3.4+r()*10,x=25.5+rr*sin(a),z=41.3+rr*cos(a);
  if(land(x,z)<-1.45&&rr<6.2||land(x,z)>.88)continue;
  const size=.18+r()*.51;
  s.add(blades,x,size*.41,z,.15+size*.13,size,.12+size*.19,sc(palette.rice,r()),r()*TAU,r()*.46-.23,r()*.42-.21);
  if(i%4===0)s.add(pine,x,.052,z,.24,.05,.37,sc(palette.rice,r()),r()*TAU);
 }
 for(const [x,z,v] of boulders.slice(0,9)){
  s.add(boulderGeo,x,v*.46,z,v,v*.65,v*.86,0x334957,r()*TAU,.18,.22);
  s.add(rock,x+v*.55,v*.22,z+v*.3,v*.48,v*.33,v*.41,0x54696e,r()*TAU);
 }
 // Scattered rock fins and terrace islands beyond playable land.
 for(let i=0;i<34;i++){
  const x=(i%2===0?-1:1)*(21+r()*20),z=5+r()*74;if(land(x,z)<1.2)continue;
  const h=.65+r()*3.6;
  s.add(boulderGeo,x,h*.25-.19,z,h*.58,h*.73,h*.64,sc(palette.ground,r()),r()*TAU,r()*.72-.36,r()*.56-.28);
 }
}
function hut(scene,x,z,yaw,c){
 const g=new T.Group(),woods=standard(c,.69),slate=standard(0x202b44,.71,.14);
 scene.add(g);g.position.set(x,0,z);g.rotation.y=yaw;
 make(g,box,stone,0,.18,0,3.72,.35,2.50);
 make(g,box,woods,0,1.02,0,3.04,1.51,1.94);
 for(const y of [.51,1.49])make(g,box,bronze,0,y,0,3.15,.062,2.095);
 for(const [u,v] of [[-.98,1.015],[.98,1.015]]){
  make(g,box,ink,u,1.08,v,.61,.67,.1);
  make(g,box,sun,u,1.08,v+.062,.48,.57,.04);
  for(const xx of [-.12,.03,.16])make(g,box,woods,u+xx,1.08,v+.11,.042,.61,.06);
 }
 make(g,box,ink,0,.87,1.03,.63,1.36,.11);
 for(const j of [-1,1]){
  const roof=make(g,box,slate,0,1.93,.57*j,3.82,.16,1.45);roof.rotation.x=.47*j;
  make(g,box,bronze,0,1.69,1.21*j,3.86,.044,.07);
 }
 return g;
}
function bridge(scene){
 const g=new T.Group();scene.add(g);
 const teak=standard(0x614d43,.58),pale=standard(0xbc9768,.66), dark=standard(0x2d3438,.7);
 const rel=roads.find(x=>x.unlock);
 for(let i=1;i<rel.points.length;i++){
  const a=rel.points[i-1],b=rel.points[i],n=Math.hypot(a[0]-b[0],a[1]-b[1]),k=Math.ceil(n/1.22),dir=Math.atan2(b[0]-a[0],b[1]-a[1]);
  const frame=new T.Group();g.add(frame);frame.position.set(...[a[0],-.13,a[1]]);frame.rotation.y=dir;
  for(let p=0;p<k;p++){
   const t=(p+.5)*n/k;
   const beam=make(frame,box,p%5===0?pale:teak,0,.119,t,3.81,.162,n/k-.04);
   beam.rotation.z=(p%3-1)*.017;
  }
  for(const sign of [-1,1]){
   make(frame,box,dark,sign*1.91,.28,n*.5,.126,.095,n);
   for(const v of [0,n*.98])make(frame,post,teak,sign*1.97,.27,v,.19,.74,.19);
  }
 }
 g.visible=false;return g;
}
function marked(mesh,scale=1){
 mesh.rotation.x=-PI/2;mesh.position.y=.012;mesh.scale.setScalar(scale);return mesh;
}
export class Field {
 constructor(scene,cpu){
  const original=new Set(scene.children);
  this.scene=scene;this.canvas=mapPaint();this.cpu=cpu;this.floorGPU=null;
  this.setRenderer(cpu);
  this.scatter=new Scatter(scene,cpu);const random=splitmix(92411);
  statues(this.scatter,random);this.scatter.finish();
  this.v=new T.Vector3();
  this.fixed=[hut(scene,-6.7,69.9,.45,0x6f453c),hut(scene,6.5,70.8,-.63,0x4f3b3b),hut(scene,-6.1,64.1,1.09,0x495459)];
  this.torches=[
   ...[[-2.5,70],[2.5,70],[-4,61],[4,61],[-6.5,54],[6.5,54],[-13,49],[16,48],[-2.4,28],[2.9,30],[-3.1,19],[3.2,19],[-9,23],[-19.64,26.15],[-20.43,47.0],[20.1,35.9],[30.8,42.09]].map(([x,z],i)=>lantern(scene,x,z,i===13||i>=15?'field':'old',i<4?1.12:.82))];
  this.quests=actors.map(a=>({a,o:fieldActor(scene,a.kind)}));
  this.foes=new Map(fighters.map(a=>[a.id,fieldActor(scene,a.kind)]));
  this.items=findings.map(a=>{
   const g=new T.Group();scene.add(g);g.position.set(a.x,0,a.z);
   const shine=a.kind==='jar'?sapphire:a.kind==='lantern'?sun:a.kind==='rest'?vapor:bronze;
   let light=null;
   if(a.kind==='lantern'||a.kind==='jar'){
    make(g,post,stone,0,.075,0,.56,.17,.51);
    if(a.kind==='jar'){
     const glazed=standard(0x1b7993,.25,.28);
     make(g,new T.SphereGeometry(1,12,8),glazed,0,.30,0,.26,.32,.26);
     make(g,prism,ink,0,.62,0,.29,.13,.29);
     make(g,prism,bronze,0,.697,0,.344,.054,.344);
    }else{
     make(g,post,bronze,0,.21,0,.40,.137,.40);
     make(g,prism,shine,0,.40,0,.335,.29,.31);
     make(g,new T.ConeGeometry(.21,.10,8),ink,0,.60,0);
    }
    light=make(g,gem,shine,0,.87,0,.123,.209,.123);
   }else if(a.kind==='rest'||a.kind==='altar'){
    make(g,post,stone,0,.08,0,1.83,.22,1.83);make(g,post,bronze,0,.231,0,1.59,.10,1.59);
    make(g,prism,ink,0,.41,0,.98,.34,1);
    light=make(g,gem,a.kind==='rest'?vapor:coal,0,1.08,0,.34,.79,.34);
    for(let i=0;i<8;i++)make(g,post,bronze,sin(i*TAU/8)*.67,.283,cos(i*TAU/8)*.67,.123,.14,.123);
   }
   const ring=marked(make(g,new T.RingGeometry(.74,.79,28),shine),a.kind==='gate'?1.65:1);ring.visible=false;
   return {g,a,light,ring};
  });
  this.gate=new T.Group();this.gate.position.z=15.91;scene.add(this.gate);
  const oak=standard(0x422c3a,.60),metal=standard(0x8c6b59,.5,.5);
  for(let i=-4;i<=4;i++){
   make(this.gate,box,oak,i*.414,1.60,0,.245,3.2,.274);
   make(this.gate,gem,bronze,i*.414,3.18,0,.31,.41,.289);
  }
  for(let y=.5;y<=2.7;y+=.71)make(this.gate,box,metal,0,y,.10,3.79,.16,.24);
  this.gateSeals=[make(this.gate,gem,vapor,-.51,1.61,.32,.42,.61,.19),make(this.gate,gem,sapphire,.51,1.61,.32,.42,.61,.19)];
  this.gateSeals.forEach(k=>k.visible=false);this.bridge=bridge(scene);
  this.prevGate=false;this.gateUp=0;this.inRange=new Set();
  this.decor=Object.entries(landmarks).map(([kind,{x,z}])=>{
   const g=decorateLandmark(kind,{quality:cpu?'lite':'full'});
   g.position.set(x,0,z);this.scene.add(g);return g;
  });
  this.root=new T.Group();
  for(const o of scene.children.filter(o=>!original.has(o)))this.root.add(o);
  scene.add(this.root);
 }
 setRenderer(cpu){
  this.cpu=cpu;
  if(cpu){
   const data=this.canvas.getContext('2d').getImageData(0,0,this.canvas.width,this.canvas.height);
   this.scene.userData.regionFloor={pixels:new Uint32Array(data.data.buffer),w:data.width,h:data.height,...mapBounds};
   if(this.floorGPU)this.floorGPU.visible=false;
  }else{
   const tx=new T.CanvasTexture(this.canvas);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;
   const o=new T.Mesh(new T.PlaneGeometry(mapBounds.maxX-mapBounds.minX,mapBounds.maxZ-mapBounds.minZ),new T.MeshBasicMaterial({map:tx,toneMapped:false,fog:true,transparent:true,alphaTest:.02}));
   o.rotation.x=-PI/2;o.position.set(0,-.047,(mapBounds.minZ+mapBounds.maxZ)/2);this.scene.add(o);this.floorGPU=o;
  }
 }
 visibleAt(camera,x,z,r,y=1){
  const t=this.v.set(x,y,z).applyMatrix4(camera.matrixWorldInverse);
  return t.z<r*.72&&Math.abs(t.x)<-t.z*Math.tan(camera.fov*PI/360)*camera.aspect+r&&-t.z<(this.cpu?38:68)+r;
 }
 update(run,stage,t,dt,view=true){
  const camera=stage.camera,p=run.player,q=run.profile,focus=run.focus,go=run.isWorld;
  this.scatter.update(camera,this.cpu,view?p.x:0,view?p.z:0);
  this.fixed.forEach(g=>g.visible=this.visibleAt(camera,g.position.x,g.position.z,2.5));
  const show=this.interaction=go?run.interaction:null;
  this.bridge.visible=q.shortcut;
  this.gateUp+=((q.gate?3.8:0)-this.gateUp)*clamp(dt*4.7);
  this.gate.position.y=this.gateUp;this.gate.visible=this.gateUp<3.73&&this.visibleAt(camera,0,15.91,4.1);
  this.gateSeals[0].visible=q.seals.includes('non');this.gateSeals[1].visible=q.seals.includes('ran');
  for(const g of this.decor)g.visible=this.visibleAt(camera,g.position.x,g.position.z,g.userData.radius??4.1);
  for(let i=0;i<this.torches.length;i++){
   const l=this.torches[i];
   l.g.visible=this.visibleAt(camera,l.x,l.z,.72);
   const on=i<4||q.lit||i>=15;
   l.light.visible=on;l.on=on;
  }
  for(const o of this.items){
   const {a,g,light,ring}=o;
   g.visible=this.visibleAt(camera,a.x,a.z,1.85)&&!(a.kind==='lantern'&&q.lanterns.includes(a.id))&&!(a.kind==='jar'&&q.jar);
   ring.visible=!!show&&show.id===a.id&&go;
   if(light){
    light.rotation.y=t*1.85;light.position.y=(a.kind==='altar'||a.kind==='rest'?1.11:.88)+.11*sin(t*2.6+a.x);
    if(a.kind==='altar')light.material=q.lit?vapor:coal;
   }
  }
  for(const {a,o} of this.quests){
   o.g.visible=this.visibleAt(camera,a.x,a.z,1.57)&&go;
   o.g.position.set(a.x,.022,a.z);o.g.rotation.y=dxy(a.x,a.z,p.x,p.z)<5.7?Math.atan2(p.x-a.x,p.z-a.z):a.dir;
   o.body.rotation.z=.072*sin(t*2.38+a.x);
   if(o.glow)o.glow.rotation.y=t*1.32;
  }
  const alive=new Set();
  for(const e of run.enemies){
   if(e.id==='sen-memory')continue; // rendered as the actual volumetric Sen rig in Stage
   let o=this.foes.get(e.id);alive.add(e.id);
   if(!o){o=fieldActor(this.root,e.kind);this.foes.set(e.id,o);}
   const seed=e.k??e.id.length*.91;
   o.g.visible=go&&this.visibleAt(camera,e.x,e.z,2.08)&&(e.hp>0||run.time-(e.lastHit??0)<1);
   if(!o.g.visible)continue;
   const bob=.03*sin(t*4.5+seed),w=e.action==='wind'?clamp(e.clock/e.duration):0;
   o.g.position.set(e.x,.048+bob+(e.kind==='spirit'?.22:.0),e.z);
   o.g.rotation.y=e.dir;
   const hit=clamp(1-(run.time-(e.lastHit??-2))/.21);
   o.body.rotation.set(-w*.21,0,hit*.31-(e.action==='stun'?.27:0));
   o.body.scale.setScalar(e.hp===0?Math.max(.06,1-(run.time-e.lastHit)*1.14):1+hit*.11);
   o.body.position.y=e.action==='stun'?-.14:0;
   if(o.hand){
    if(e.kind==='non'){
     o.hand.position.set(w?.65:.43,0,w?1.13:.66);o.hand.rotation.set(-w*.18,.2*w,-w*.66);
    }else{
     o.hand.position.set(-.75,.82,.26);o.hand.rotation.set(w*.92,.2,-.49+w*1.34);
     o.cloth.forEach((h,i)=>{h.rotation.set(.13*sin(t*5+i*.61),.18*cos(t*4.3-i*.56)+w*.28,.07*sin(t*3.7-i))});
    }
   }
   if(e.kind==='spirit'){o.g.rotation.z=.10*sin(t*4.1+seed);o.body.scale.y*=1+.08*sin(t*6+seed)}
   if(o.glow)o.glow.rotation.y=t*1.77;
  }
  for(const [id,o] of this.foes)if(!alive.has(id))o.g.visible=false;
 }
 effects(stage,run,t,menu){
  if(menu||!run.isWorld)return;
  const p=run.player,g=stage.g,scale=stage.h/700,cam=stage.camera;
  g.globalCompositeOperation='lighter';
  for(const n of this.torches){
   if(!n.g.visible||!n.on)continue;
   const d=dxy(p.x,p.z,n.x,n.z);if(d>21)continue;
   const pt=stage.point(n.x,n.y,n.z);if(!pt)continue;
   const r=clamp(scale*(31-d*.94),4,36);
   glow(g,...pt,r,n.style==='field'?'#53cfcc79':'#ffa24e8f');
  }
  const item=this.interaction;
  if(item){
   const a=stage.point(item.x,1.55+.08*sin(t*3),item.z);
   if(a){
    const [x,y]=a,r=6.5*scale;glow(g,x,y,r*3.7,'#a5f4d74d');
    face(g,[[x,y-r],[x+r*.80,y],[x,y+r],[x-r*.80,y]],'#f3f6c3');
   }
  }
  for(const k of this.items){
   if(!k.g.visible||!k.light||dxy(p.x,p.z,k.a.x,k.a.z)>14)continue;
   const a=stage.point(k.a.x,k.light.position.y,k.a.z);
   if(a){
    glow(g,...a,scale*(22+.4*sin(t*4)),k.a.kind==='jar'?'#41d2ff86':k.a.kind==='lantern'?'#ffa44dd0':'#76ffe888');
   }
  }
  g.globalCompositeOperation='source-over';
 }
}
