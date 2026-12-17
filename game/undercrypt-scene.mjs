// Geometry, lighting & atmosphere for Hậu Lăng. The navigator's signed
// footprint drives the ground art exactly; unlocked bridges are real 3D.
import * as T from './three.mjs';
import {obscuresPlayer} from './camera-clear.mjs';
import {decorateUndercrypt,setUndercryptState} from './undercrypt-art.mjs';
import {fieldActor} from './mascots.mjs';
import {glow} from './environment.mjs';
import {cryptBounds,cryptRooms,cryptRoutes,activeRoute,cryptFindings,cryptActors,subFighters,cryptLand} from './undercrypt.mjs';
import {clamp,TAU,dist} from './combat.mjs';
const {PI,cos,sin}=Math;
const rnd=seed=>()=>{seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296};
const box=new T.BoxGeometry(),rock=new T.IcosahedronGeometry(1,0),carve=new T.IcosahedronGeometry(1,1);
const gem=new T.OctahedronGeometry(.5),pot=new T.CylinderGeometry(.48,.58,1,9),tube=new T.CylinderGeometry(.5,.5,1,8);
const ball=new T.SphereGeometry(1,16,10);
const mat=(color,roughness=.68,metalness=.13)=>new T.MeshStandardMaterial({color,roughness,metalness});
const emit=(color)=>new T.MeshBasicMaterial({color,toneMapped:false});
const dark=mat(0x182b35),jade=mat(0x36616a),lava=mat(0x8a4f47,.53,.30),
 bronze=mat(0xa0784a,.47,.49),silver=mat(0x97bcae,.41,.32),moss=mat(0x5f7c5f),blue=mat(0x222e56),black=mat(0x0b152a),
 cyan=emit(0x78e8cd),red=emit(0xee9a79),amber=emit(0xffdd83),dim=emit(0x4c5f78);
function add(p,g,m,x=0,y=0,z=0,sx=1,sy=sx,sz=sx){
 const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);p.add(o);return o;
}
function group(parent,x=0,z=0){const o=new T.Group();o.position.set(x,0,z);parent.add(o);return o}
const segment=(g,points,w,c)=>{
 g.beginPath();for(const p of points)g.lineTo(...p);
 g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.strokeStyle=c;g.stroke();
};
const circle=(g,x,z,r,c)=>{
 g.beginPath();g.arc(x,z,r,0,TAU);g.fillStyle=c;g.fill()
};
function cryptAtlas(){
 const d=cryptBounds,s=27,w=Math.round((d.maxX-d.minX)*s),h=Math.round((d.maxZ-d.minZ)*s),r=rnd(2392);
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const atlas=document.createElement('canvas');atlas.width=w;atlas.height=h;
 const out=c.getContext('2d',{willReadFrequently:true}),g=atlas.getContext('2d');
 const to=(x,z)=>[(x-d.minX)*s,(z-d.minZ)*s];
 const fill=out.createLinearGradient(0,0,w,h);
 fill.addColorStop(0,'#061725');fill.addColorStop(.53,'#121b31');fill.addColorStop(1,'#062b2b');
 out.fillStyle=fill;out.fillRect(0,0,w,h);
 for(let i=0;i<2400;i++){
  const x=r()*w,z=r()*h,k=(8+r()**3*55)*(i%17===0?2.04:1);
  segment(out,[[x,z],[x+k,z+.12*k]],r()*(i%13===0?1.8:1.14),i%5?'#06536628':'#a2576e65');
 }
 function fillLand(c,expand){
  for(const room of Object.values(cryptRooms))circle(g,...to(room.x,room.z),(room.r+expand)*s,c);
  for(const rr of cryptRoutes)if(!rr.needs)segment(g,rr.points.map(p=>to(...p)),2*(rr.w+expand)*s,c);
 }
 fillLand('#031221',.52);fillLand('#57887d',.18);fillLand('#2c3d46',0);
 g.globalCompositeOperation='source-atop';
 for(const [x,z,ra,col] of [[-17,11,10,'#4c968066'],[-26,-9,13,'#57508a83'],[-44,-16,7,'#4a819e7a'],[-52,-27,11,'#5f497289'],[-54,-46,14,'#15435caa']])glow(g,...to(x,z),ra*s,col);
 for(let k=0;k<3490;k++){
  const x=r()*w,z=r()*h,l=7+r()*80;
  g.save();g.translate(x,z);g.rotate((r()-.55)*1.12);
  g.fillStyle=k%5?'#15342f23':'#8faba727';g.fillRect(0,0,l*(.7+r()),l*.27);g.restore();
 }
 for(const route of cryptRoutes){
  if(route.needs)continue;
  const pp=route.points.map(p=>to(...p));
  segment(g,pp,route.w*.95*s,'#77858a86');
  segment(g,pp,route.w*.83*s,'#45535a');
  for(let i=1;i<pp.length;i++){
   const a=pp[i-1],b=pp[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/d,uz=(b[1]-a[1])/d;
   for(let x=1;x<d;x+=15+r()*25){
    const z=(r()-.5)*3,l=route.w*s*.44;
    segment(g,[[a[0]+x*ux-l*uz,a[1]+x*uz+l*ux],[a[0]+(x+z)*ux+l*uz,a[1]+(x+z)*uz-l*ux]],1.31,'#241f378f','square');
   }
  }
 }
 for(const room of [cryptRooms.bell,cryptRooms.oath,cryptRooms.tide]){
  const [x,z]=to(room.x,room.z),k=room.r*s;
  for(let i=0;i<9;i++){
   const rad=k*(.25+i*.095);g.beginPath();g.arc(x,z,rad,0,TAU);
   g.lineWidth=i%2===0?2:.9;g.strokeStyle=i%3===2?'#84a9ab86':'#967d6675';g.stroke()
  }
  for(let q=0;q<24;q++){
   const a=q*TAU/24,dx=sin(a),dz=cos(a),x0=x+dx*k*.71,z0=z+dz*k*.71;
   segment(g,[[x0-.11*k*dz,z0+.11*k*dx],[x0+.026*k*dx,z0+.026*k*dz],[x0+.11*k*dz,z0-.11*k*dx]],1.16,'#bba48f9f');
  }
 }
 for(let k=0;k<15300;k++){
  g.fillStyle=k%3?'#08132448':'#8bb2b127';g.fillRect(r()*w,r()*h,r()*3.3,r()*1.44);
 }
 g.globalCompositeOperation='source-over';
 out.globalCompositeOperation='destination-in';
 for(const [x,y,n] of [[w,0,.18],[0,h,.14]]){
  const fade=out.createLinearGradient(0,0,x,y);
  fade.addColorStop(0,'#0000');fade.addColorStop(n,'#000');fade.addColorStop(1-n,'#000');fade.addColorStop(1,'#0000');
  out.fillStyle=fade;out.fillRect(0,0,w,h);
 }
 out.globalCompositeOperation='source-over';out.drawImage(atlas,0,0);
 return c;
}
export function drawCryptAir(canvas,phase=false){
 const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height,r=rnd(311118);
 const c=g.createLinearGradient(0,0,0,h);c.addColorStop(0,phase?'#160917':'#040b18');c.addColorStop(.43,phase?'#482a49':'#264b5d');
 c.addColorStop(.73,phase?'#291829':'#132d39');c.addColorStop(1,'#050e19');
 g.fillStyle=c;g.fillRect(0,0,w,h);
 const light=g.createRadialGradient(w*.58,h*.20,0,w*.59,h*.20,.63*h);
 light.addColorStop(0,phase?'#fa677f56':'#9fe7d14a');light.addColorStop(1,'#0000');
 g.fillStyle=light;g.fillRect(0,0,w,h);
 for(let j=0;j<4;j++){
  g.fillStyle=phase?['#3e2b44','#242338','#161d2b','#111927'][j]:['#274550','#203947','#162a39','#111f2d'][j];
  g.beginPath();g.moveTo(0,0);
  for(let i=0;i<=w+10;i+=8){
   const a=i/w;g.lineTo(i,h*(.08+j*.112)+h*(.056*sin(i*.021+j)+.07*sin(i*.0077+j))+(r()-.44)*h*.075);
  }
  g.lineTo(w,0);g.closePath();g.fill();
 }
 for(let i=0;i<32;i++){
  const x=r()*w,y=h*(.31+r()*.69),a=r()*.16+.026;
  g.fillStyle=phase?'#c17a9e18':'#89b8cc17';g.beginPath();g.ellipse(x,y,a*w,r()*8+3,-.11,0,TAU);g.fill();
 }
}
function glassRamp(p,points,w,style){
 const g=group(p);const a0=style==='returned'?0x4a5f58:style==='chime'?0x3c596d:0x4c4175;
 const top=mat(a0,.49,.27);
 for(let i=1;i<points.length;i++){
  let [x,z]=points[i-1],[X,Z]=points[i],dx=X-x,dz=Z-z,n=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz);
  const f=group(g,x,z);f.rotation.y=yaw;const k=Math.ceil(n/.91);
  for(let j=0;j<k;j++){
   const y=.056+.049*sin(j*.77),z=(j+.5)*n/k;add(f,box,j%7===0?silver:top,0,y,z,2*w+.07,.147,n/k+.026);
   if(j%3===0)for(const sign of [-1,1])add(f,gem,style==='returned'?amber:cyan,sign*(w-.14),.193,z,.138,.24,.189);
  }
  for(const sign of [-1,1])add(f,box,bronze,sign*(w+.023),.093,n*.5,.112,.133,n+.035);
 }
 return g;
}
function vessel(p,x,z,k,mm=jade){
 const g=group(p,x,z);g.scale.setScalar(k);
 add(g,pot,dark,0,.108,0,.61,.22,.61);add(g,pot,bronze,0,.226,0,.44,.063,.44);
 add(g,ball,mm,0,.488,0,.244,.279,.243);
 add(g,tube,bronze,0,.772,0,.24,.12,.24);add(g,pot,dark,0,.91,0,.30,.112,.30);
 add(g,gem,cyan,0,1.03,0,.111,.18,.121);
 return g;
}
function keeperModel(p){
 const o=fieldActor(p,'ao');
 o.g.scale.setScalar(.88);
 const cape=add(o.g,carve,blue,0,.91,-.302,.67,.90,.273);cape.rotation.z=.118;
 for(const y of [.52,.83,1.18])add(o.g,gem,silver,-.44,y,.263,.12,.18,.09);
 return o;
}
function bossSkin(parent,kind){
 const root=group(parent),body=group(root),tool=group(root),lights=[],spokes=[];
 if(kind==='husk'){
  const bell=new T.CylinderGeometry(.44,1.02,1.58,16,1,true);
  const plated=mat(0x826b52,.53,.52);plated.side=T.DoubleSide;
  add(body,bell,plated,0,1.30,0,1,1,1);
  add(body,pot,dark,0,1.968,0,1.07,.23,1.07);
  add(body,new T.TorusGeometry(.96,.094,5,28),bronze,0,.555,0).rotation.x=PI/2;
  add(body,new T.TorusGeometry(.62,.074,5,26),silver,0,1.64,0).rotation.x=PI/2;
  add(body,new T.TorusGeometry(.23,.045,5,20),bronze,0,2.17,0);
  add(body,ball,black,0,1.08,.38,.59,.63,.39);
  for(const i of [-1,1]){
   lights.push(add(body,gem,amber,i*.21,1.19,.733,.151,.295,.095));
   add(body,carve,black,i*.42,.237,.03,.353,.294,.384);
  }
  for(let i=0;i<7;i++){
   let a=i*TAU/7;const o=add(body,box,i%3?bronze:silver,.82*sin(a),.91,.82*cos(a),.11,.96,.075);
   o.rotation.set(.21*cos(a),a,-.22*sin(a));
  }
  add(tool,tube,bronze,0,.48,0,.14,1.41,.15);
  add(tool,new T.TorusGeometry(.387,.098,5,24),cyan,0,1.26,0);
  add(tool,gem,amber,0,1.29,0,.27,.485,.216);
 }else{
  const aqua=mat(0x325d82,.39,.38),marrow=mat(0x7a527c,.51,.34);
  const size=1.0;
  add(body,carve,aqua,0,1.13,0,.94,1.13,.71);
  add(body,ball,black,0,1.15,.51,.61,.65,.31);
  for(const i of [-1,1]){
   lights.push(add(body,gem,cyan,i*.27,1.32,.766,.229,.33,.116));
   add(body,carve,marrow,i*.69,.41,-.04,.42,.62,.64).rotation.z=i*.34;
  }
  for(let i=0;i<8;i++){
   const a=(i-3.5)*.442,the=group(body);
   the.position.set(sin(a)*.59,1.13+cos(a)*.57,-.17-Math.abs(i-3.5)*.045);the.rotation.z=-a;
   add(the,gem,i%2?marrow:aqua,0,.64,0,.328,1.37,.283);
   add(the,gem,i%2?bronze:silver,0,1.36,0,.187,.528,.107);
   spokes.push(the);
  }
  const ring=add(body,new T.TorusGeometry(1.29,.033,5,48),bronze,0,1.36,-.426);ring.rotation.z=.67;
  add(tool,tube,black,0,.20,0,.122,2.01,.132);
  add(tool,gem,cyan,0,1.59,0,.29,.97,.21);add(tool,gem,bronze,0,1.22,0,.57,.25,.26);
 }
 return {root,body,tool,lights,spokes};
}
function plant(group,x,y,z,k,seed,isWall=false){
 const r=rnd(seed),o=group.add?group:null;
 const sets=isWall?[[0x152536,0x304354,0x273449],[0x243642,0x425565,0x535464]]:
 [[0x274956,0x47716a,0x314959],[0x6b5d7a,0x476685,0x2a5b61]];
 for(let i=0;i<3;i++){
  const f=(i===0?1:.42+r()*.50)*k;
  let m=mat(sets[i===0?0:1][(r()*3)|0],.77,.17);
  const p=add(o,i===0?carve:rock,m,x+(i?-.64+r()*1.28:0)*k,y+f*(isWall?1.04:.86),z+(r()-.5)*k,f*.78,f*(isWall?1.60:.91),f*.89);
  p.rotation.set(.37*(r()-.5),r()*TAU,.31*(r()-.5));
  if(isWall)p.userData.cameraBlocker=true;
 }
}
export class UndercryptScene{
 constructor(scene,soft){
  this.scene=scene;this.soft=soft;this.atlas=cryptAtlas();this.root=group(scene);
  this.chunks=new Map();this.statue=[];this.items=[];this.lamps=[];this.visible=false;
  this.setRenderer(soft);
  const ch=(x,z)=>this.chunk(x,z),random=rnd(7081);
  const gates=Object.entries(cryptRooms);
  for(let i=0;i<gates.length;i++){
   const [id,r]=gates[i];
   for(let j=0;j<(id==='tide'?18:14);j++){
    const a=(j+.2+random()*.33)*TAU/(id==='tide'?18:14);
    const rr=r.r+.62+random()*.75,u=r.x+rr*sin(a),z=r.z+rr*cos(a);
    if(cryptLand(u,z,{oath:true,chime:true,vow:'return'})<-.34)continue;
    plant(ch(u,z),u,-.38,z,1.1+random()*2.78,i*427+j,true);
   }
  }
  for(const [x,z,rad] of [[-20.63,8.15,.69],[-20.43,-2.6,.99],[-34.9,-3.3,.96],[-39.7,-7.3,.74],[-44.18,-18.91,.96],[-48.60,-28.42,.91],[-50.75,-48.36,.66]]){
   plant(ch(x,z),x,0,z,rad*1.02,345+x*z,false)
  }
  for(const [x,z,sz,on] of [[-14.4,8.83,1],[ -20.6,4.9,1],[-19.5,-6,1],[-29,-15.05,1],[ -33.7,-6.67,.83],[-41.6,-13.25,.8],[-46.3,-16.2,1],[-51.1,-23.2,1],[-53.6,-34.8,1],[ -49.6,-40.4,1.04],[-58,-45,1],[-57,-51,1]]){
   const p=ch(x,z),l=vessel(p,x,z,sz);this.lamps.push({x,z,y:1.04*sz,l,on});
  }
  this.entry=decorateUndercrypt('entrance',{quality:soft?'lite':'full',open:true});
  this.entry.position.set(-16.45,0,15.28);this.entry.rotation.y=PI;ch(-16.45,15.28).add(this.entry);
  this.bell=decorateUndercrypt('bell',{quality:soft?'lite':'full'});this.bell.position.set(-25.6,0,-10.2);ch(-25.6,-10.2).add(this.bell);
  this.altar=decorateUndercrypt('altar',{quality:soft?'lite':'full'});this.altar.position.set(-53.7,0,-29.3);ch(-53.7,-29.3).add(this.altar);
  this.final=decorateUndercrypt('relic',{quality:soft?'lite':'full'});this.final.position.set(-53.3,0,-50.14);ch(-53.3,-50.14).add(this.final);
  for(const a of cryptFindings.filter(a=>a.kind==='verse')){
   const pos=[a.x+.66,a.z-1.39],r=decorateUndercrypt('inscriptions',{quality:'lite'});
   r.position.set(pos[0],0,pos[1]);r.scale.setScalar(.49);r.rotation.y=a.id==='verse2'?1.11:-.34;ch(...pos).add(r);
   this.items.push({a,o:r});
  }
  this.bellLoot=vessel(ch(-31.76,-9.92),-31.76,-9.92,1.12,lava);
  this.rest=vessel(ch(-32.52,-12.32),-32.52,-12.32,1.11,silver);
  this.keeper=keeperModel(this.root);
  this.shades=new Map();
  for(const e of subFighters){
   if(e.kind==='spirit'){const o=fieldActor(this.root,e.kind);this.shades.set(e.id,{root:o.g,body:o.body,lights:[o.glow],spokes:[]})}
   else this.shades.set(e.id,bossSkin(this.root,e.kind));
  }
  this.links=cryptRoutes.filter(a=>a.needs).map(route=>({route,g:glassRamp(this.root,route.points,route.w,route.needs)}));
  this.door=group(ch(-53.1,-38.27),-53.1,-38.27);
  const ring=add(this.door,new T.TorusGeometry(2.48,.15,6,36),mat(0x4a6580,.36,.42),0,2.42,0);
  for(let i=0;i<8;i++)add(this.door,gem,dim,-2.17+.616*i,1.2,0,.294,3.03,.272);
  this.doorBadge=add(this.door,gem,red,0,2.06,.163,.662,1.11,.24);
  this.mark=new T.Texture();
  this.aim=new T.Vector3();
  this.root.visible=false;
 }
 chunk(x,z){
  const a=Math.floor(x/9.6),b=Math.floor(z/9.6),key=a+','+b;
  let f=this.chunks.get(key);
  if(!f){f={x:(a+.5)*9.6,z:(b+.5)*9.6,g:group(this.root)};this.chunks.set(key,f)}
  return f.g;
 }
 setRenderer(soft){
  this.soft=soft;
  if(soft){
   const data=this.atlas.getContext('2d').getImageData(0,0,this.atlas.width,this.atlas.height);
   this.scene.userData.cryptFloor={pixels:new Uint32Array(data.data.buffer),w:data.width,h:data.height,...cryptBounds};
   if(this.floor)this.floor.visible=false;
  }else{
   const b=cryptBounds,tex=new T.CanvasTexture(this.atlas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
   this.floor=new T.Mesh(new T.PlaneGeometry(b.maxX-b.minX,b.maxZ-b.minZ),new T.MeshBasicMaterial({map:tex,alphaTest:.03,transparent:true,toneMapped:false,fog:true}));
   this.floor.rotation.x=-PI/2;this.floor.position.set((b.maxX+b.minX)/2,-.044,(b.maxZ+b.minZ)/2);this.root.add(this.floor);
  }
 }
 frame(run,stage,time,dt,show){
  this.root.visible=!!show;this.visible=!!show;
  if(!show)return;
  const q=run.profile,p=run.player,camera=stage.camera,v=this.aim;
  const h=Math.tan(camera.fov*PI/360)*camera.aspect;
  for(const e of this.chunks.values()){
   v.set(e.x,1,e.z).applyMatrix4(camera.matrixWorldInverse);
   const d=dist(p,e);
   e.g.visible=d<(this.soft?33:55)&&v.z<6&&Math.abs(v.x)<10-v.z*h;
   if(e.g.visible)for(const o of e.g.children)if(o.userData.cameraBlocker)
    o.visible=d>15||!obscuresPlayer(camera,p,o.position.x,o.position.y,o.position.z,o.scale.x,o.scale.y,o.scale.z);
  }
  this.entry.visible=!obscuresPlayer(camera,p,this.entry.position.x,2.35,this.entry.position.z,2.9,2.65,1.38);
  this.bell.visible=!obscuresPlayer(camera,p,this.bell.position.x,2.06,this.bell.position.z,2.9,2.46);
  setUndercryptState(this.altar,{open:q.oath,left:q.vow==='return'||q.bellOwned,right:q.chime||q.vow==='keep'});
  this.bellLoot.visible=q.bosses.includes('husk')&&!q.bellOwned;
  this.rest.visible=q.vow==='return';
  this.final.visible=q.cryptCleared;
  this.door.visible=!q.oath;
  for(const o of this.links)o.g.visible=activeRoute(o.route,q);
  const a=cryptActors[0],k=this.keeper;k.g.position.set(a.x,0,a.z);
  k.g.scale.setScalar(q.vow==='return'?1.17:.86);k.g.rotation.y=Math.atan2(p.x-a.x,p.z-a.z);
  k.body.position.y=(q.vow==='return'?.09:.011)*sin(time*2.5);
  for(const e of run.enemies){
   const o=this.shades.get(e.id);if(!o)continue;
   const alive=e.hp>0,wind=e.action==='wind'?clamp(e.clock/e.duration):0,stun=e.action==='stun',tide=e.kind==='undertow';
   o.root.visible=(alive||run.time-(e.lastHit??0)<1.35)&&dist(p,e)<40;
   o.root.position.set(e.x,.02+(tide?.28:.026)*sin(time*3.96)+wind*(tide?.58:.15),e.z);o.root.rotation.y=e.dir;
   o.body.rotation.y=.06*sin(time*2.43)-.14*wind;o.body.rotation.z=stun?.38:-.42*wind;
   o.body.scale.setScalar(alive?1+.12*wind:Math.max(.07,1-(run.time-e.lastHit)*.72));
   if(o.tool){o.tool.position.set(-1.3,.46+wind*.42,.17);o.tool.rotation.set(.31+wind*.92,wind*.45,-.58-wind*.92);}
   for(let i=0;i<o.spokes.length;i++){
    o.spokes[i].rotation.z=(i-3.5)*(.443+wind*.077)+sin(time*5.64-i*.63)*.093;
    o.spokes[i].rotation.y=sin(time*3+i*.61)*.15;
   }
   for(const l of o.lights)if(l){l.material=tide?(e.phase===2?red:cyan):e.cue?red:amber;l.scale.y*=1}
  }
  if(this.floor)this.floor.visible=!this.soft;
 }
 atmosphere(stage,run,t){
  if(!this.visible)return;
  const g=stage.g,W=stage.w,H=stage.h,p=run.player,q=run.profile;
  g.save();g.globalCompositeOperation='lighter';
  for(const a of this.lamps){
   const d=dist(a,p);if(d>16.3)continue;
   const f=stage.point(a.x,a.y,a.z);if(!f)continue;
   const s=Math.max(5,H*(.066-d*.0031));glow(g,...f,s,'#51cfb777');
  }
  if(q.vow==='return'){
   const f=stage.point(-32.52,1.13,-12.32);if(f)glow(g,...f,H*.082,'#f9d47a92');
  }
  const e=run.interaction;if(e){
   const pt=stage.point(e.x,1.48+.08*sin(t*3.5),e.z);
   if(pt){glow(g,...pt,H*.037,'#acfcad7e');g.fillStyle='#f2fedc';g.beginPath();g.moveTo(pt[0],pt[1]-5);g.lineTo(pt[0]+4,pt[1]);g.lineTo(pt[0],pt[1]+5);g.lineTo(pt[0]-4,pt[1]);g.fill();}
  }
  for(let i=0;i<46;i++){
   const x=W*((i*.31416+.012*sin(t+i))%1),y=H*(((i*.728+t*.018*(1+i%4))%1+.02*sin(i*3+t))%1);
   g.fillStyle=i%2?'#77bfe153':'#dfa79140';g.fillRect(x,y,1.1+i%3*.61,1.6+i%3*.81);
  }
  g.restore();
 }
}
