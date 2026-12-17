// Visible Rừng Chuông Mù layers. Paths, gates and interaction marks all come
// from the world snapshot. This visual module neither grants progress nor moves
// the player. Seeded color/geometry only, including on machines without WebGL.
import * as T from './three.mjs';
import {decorateChuong,setChuongState} from './chuong-art.mjs';
import {chuongScene,chuongRooms,chuongRoutes,chuongProps,chuongSolids,chuongActors,
 chuongFindings,chuongFighters,chuongHeightAt} from './chuong-world.mjs';
import {fieldActor} from './mascots.mjs';
import {glow} from './environment.mjs';

const {PI,cos,sin,hypot,floor,abs,min,max,ceil}=Math,TAU=PI*2;
const rnd=s=>()=>{s=Math.imul(1664525,s)+1013904223|0;return (s>>>0)/4294967296;};
const dist=(x,z,xx,zz)=>hypot(x-xx,z-zz);
const yFor=layer=>chuongHeightAt(0,0,{layer});
const family={
 forest:{soil:[0x3e5746,0x425a49,0x46654b,0x4e644a],edge:0x6f8465,bank:0x344d45,silt:0x173935,ledge:.65},
 canopy:{soil:[0x554f3b,0x655841,0x5d5744,0x746548],edge:0xb79661,bank:0x4e4536,silt:0x302d28,ledge:.43},
 well:{soil:[0x2c4350,0x344d56,0x3b515a,0x404d55],edge:0x6d8d89,bank:0x29454b,silt:0x102b35,ledge:.58},
};
const trails={
 stone:[0x58685e,0x637263,0x556862,0x6f8774],
 reed:[0x536a46,0x58724b,0x466849,0xc7af70],
 ruin:[0x666557,0x716c5b,0x5b6054,0xbd9e70],
 water:[0x447174,0x517c78,0x396667,0x80c3b8],
 secret:[0x456554,0x5c7861,0x3d5f59,0xcab278],
 shortcut:[0x605e47,0x676b53,0x4b5e48,0xc2ad6b],
 bridge:[0x5c583f,0x716143,0x514738,0xb49a77],
 forge:[0x534b4a,0x665955,0x534448,0xe6a97f],
 undercroft:[0x434b5c,0x4d5268,0x394556,0xacb5bd],
};
const base=new T.MeshStandardMaterial({vertexColors:true,roughness:.93,metalness:0,side:T.DoubleSide});
const light=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide});
const library=new Map();
function color(v){if(!library.has(v))library.set(v,new T.Color(v));return library.get(v);}
const shade=(v,k)=>color(v).clone().multiplyScalar(k);
const pick=(a,i)=>a[(i%a.length+a.length)%a.length];
const geom={box:new T.BoxGeometry(),ico:new T.IcosahedronGeometry(1,0),sap:new T.IcosahedronGeometry(1,1),gem:new T.OctahedronGeometry(.5),
 disk:new T.CylinderGeometry(.47,.55,1,7),cyl:new T.CylinderGeometry(.5,.5,1,6),moon:new T.TorusGeometry(.67,.071,4,14)};
const flat=(v)=>new T.MeshBasicMaterial({color:v,toneMapped:false,side:T.DoubleSide});
const mate=(v)=>new T.MeshStandardMaterial({color:v,roughness:.79,metalness:.10});
const M={heavy:mate(0x384746),bark:mate(0x3c472f),gold:mate(0xaf8553),patin:mate(0x6b837d),shadow:mate(0x151e24),
 warm:flat(0xffdb95),cyan:flat(0x89f4d9),cold:flat(0x70b5c3),fire:flat(0xf19372),neutral:flat(0xe0c9aa)};
const along=(x,y,z,r,a)=>[x+r*cos(a),y,z+r*sin(a)];
function group(p,x=0,y=0,z=0){const o=new T.Group();o.position.set(x,y,z);p.add(o);return o;}
function stamp(p,g,m,x=0,y=0,z=0,sx=1,sy=sx,sz=sx){
 const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);p.add(o);return o;
}
function build(parent){
 const b=[{p:[],c:[]},{p:[],c:[]}];
 function tri(a,z,d,c,lit=false){
  const t=b[lit?1:0],v=typeof c==='number'?color(c):c;
  t.p.push(...a,...z,...d);t.c.push(v.r,v.g,v.b,v.r,v.g,v.b,v.r,v.g,v.b);
 }
 function quad(a,b,c,d,m,on=false){tri(a,b,c,m,on);tri(a,c,d,m,on);}
 function disc(x,y,z,r,c,n=12,on=false){
  const o=[x,y,z];for(let j=0;j<n;j++)tri(o,along(x,y,z,r,(j+1)*TAU/n),along(x,y,z,r,j*TAU/n),c,on);
 }
 function ring(x,y,z,outer,inner,c,n=24,on=false){
  for(let j=0;j<n;j++){
   const a=j*TAU/n,b=(j+1)*TAU/n;
   quad(along(x,y,z,outer,a),along(x,y,z,inner,a),along(x,y,z,inner,b),along(x,y,z,outer,b),c,on);
  }
 }
 function tube(path,n,c,twist=0){
  const xyz=path.map(([x,y,z])=>new T.Vector3(x,y,z));
  const walls=xyz.map((p,i)=>{
   const dir=xyz[min(i+1,xyz.length-1)].clone().sub(xyz[max(0,i-1)]).normalize();
   const right=dir.clone().cross(abs(dir.z)>.9?new T.Vector3(1,0,0):new T.Vector3(0,0,1)).normalize();
   const u=dir.clone().cross(right);return Array.from({length:n},(_,j)=>{
    const a=j*TAU/n+twist*i,r=path[i][3];
    return p.clone().addScaledVector(right,r*cos(a)).addScaledVector(u,r*sin(a)).toArray();
   });
  });
  for(let i=1;i<walls.length;i++)for(let j=0;j<n;j++){
   const k=(j+1)%n,c0=shade(c,.86+((i*13+j*9)%17)*.018);
   quad(walls[i-1][j],walls[i][j],walls[i][k],walls[i-1][k],c0);
  }
  for(let j=0;j<n;j++){const k=(j+1)%n;tri(xyz[0].toArray(),walls[0][j],walls[0][k],c);tri(xyz.at(-1).toArray(),walls.at(-1)[k],walls.at(-1)[j],c);}
 }
 function rock(x,y,z,r,h,c,angle=0){
  const f=rnd(floor((z+53)*(x+90)*47)),n=5;
  const profile=Array.from({length:n},()=>.73+f()*.29);
  const p=(j,k)=>[x+(cos(j*TAU/n+angle)*profile[j%n])*r*(k?.51:1)+k*.17*r,
   y+(k?h*(.72+profile[j%n]*.23):0),z+sin(j*TAU/n+angle)*r*profile[j%n]*(k?.56:1)];
  for(let j=0;j<n;j++){quad(p(j,0),p(j+1,0),p(j+1,1),p(j,1),shade(c,.72+.40*profile[j]));
   tri(p(j,1),p(j+1,1),[x+.16*r,y+h,z-.19*r],shade(c,1.03+.15*profile[j]));}
 }
 function finish(){
  for(const [i,t] of b.entries()){
   if(!t.p.length)continue;
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(t.p,3));
   g.setAttribute('color',new T.Float32BufferAttribute(t.c,3));
   g.computeVertexNormals();g.computeBoundingSphere();
   const o=new T.Mesh(g,i?light:base);o.matrixAutoUpdate=false;parent.add(o);
  }
 }
 return {tri,quad,disc,ring,tube,rock,finish};
}

function pad(g,r,key){
 const f=family[r.layer],y=yFor(r.layer)-.025,rad=r.r,R=rad+.04;
 const n=max(15,ceil(R*4.2)),rows=max(2,ceil(R/2.57));
 const pts=(i,d,dy=0)=>along(r.x,y+dy,r.z,d,TAU*(i+(key.length%3)*.09)/n);
 for(let i=0;i<n;i++){
  for(let j=0;j<rows;j++){
   const a=R*(j/rows),b=R*((j+1)/rows);
   const c=shade(pick(f.soil,j*3+floor(i/3.1)+key.length),.95+.08*sin(i*.47+j*.91));
   if(j===0)g.tri([r.x,y,r.z],pts(i+1,b),pts(i,b),c);
   else g.quad(pts(i,a),pts(i+1,a),pts(i+1,b),pts(i,b),c);
  }
  const sh=floor(i/2.9)%4,bank=sh===2?f.bank:f.silt;
  g.quad(pts(i,R),pts(i+1,R),pts(i+1,R+.092,-f.ledge),pts(i,R+.092,-f.ledge),bank);
  if(i%7!==2)g.quad(pts(i,R,.002),pts(i+1,R,.002),pts(i+1,R-.15,.002),pts(i,R-.15,.002),f.edge);
 }
 if(['fork','grave','temple','aviary','censer','tomb'].includes(key)){
  const x=r.x,z=r.z,rr=rad*(key==='fork'?.41:.52),scale=key==='fork'?1:.85;
  const c=r.layer==='well'?0x6c8b97:key==='temple'?0xb28c68:0x9b9d74;
  g.ring(x,y+.006,z,rr,rr-.074*scale,c,26);
  g.ring(x,y+.007,z,rr*.72,rr*.72-.042*scale,shade(c,.68),24);
  for(let j=0;j<12;j++){
   const a=j*TAU/12,p=(n,rr)=>along(x,y+.007,z,rr,a+n);
   g.tri(p(-.036,rr*.92),p(.038,rr*.92),p(0,rr*.68),c);
  }
 }
 const rand=rnd(key.length*1381+3819);
 for(let j=0;j<14;j++){
  const a=rand()*TAU,h=rad*(.33+rand()*.56),w=.22+rand()*.64;
  const x=r.x+cos(a)*h,z=r.z+sin(a)*h;
  const p=(u,v)=>[x+u*cos(a)-v*sin(a),y+.008,z+u*sin(a)+v*cos(a)];
  g.tri(p(-w,0),p(.21*w,-.048),p(w,.033),shade(f.edge,.64));
 }
}
function route(g,r){
 const y=yFor(r.layer)-.019,f=family[r.layer],P=trails[r.style]??trails.stone;
 for(const [i,[x,z]] of r.points.entries())g.disc(x,y+.002+i*.00008,z,r.w,P[0],16);
 for(let i=1;i<r.points.length;i++){
  const [x,z]=r.points[i-1],[X,Z]=r.points[i],length=dist(x,z,X,Z),nx=(X-x)/length,nz=(Z-z)/length;
  const b=max(3,ceil(length/(r.style==='bridge'?1.03:1.77))),w=r.w;
  const p=(u,v,h=0)=>[x+nx*u-nz*v,y+h+i*.00055,z+nz*u+nx*v];
  for(let j=0;j<b;j++){
   const a=length*j/b,c=length*(j+1)/b,m=(a+c)*.5;
   const lanes=[-w,-w*.58,0,w*.58,w];
   for(let k=1;k<lanes.length;k++){
    const q=lanes[k-1],t=lanes[k],color=P[k===1||k===4?0:(i+j+k)%6===0?2:1];
    g.quad(p(a,q),p(a,t),p(c,t),p(c,q),shade(color,.91+.10*sin(i*2.4+j*2+k*.9)));
   }
   for(const s of [-1,1]){
    g.quad(p(a,s*w),p(c,s*w),p(c,s*(w+.022),-f.ledge*.47),p(a,s*(w+.022),-f.ledge*.47),f.bank);
    if(r.style==='bridge'||(j+i)%2===0)
     g.quad(p(a,s*(w-.055),.006),p(c,s*(w-.055),.006),p(c,s*(w-.115),.006),p(a,s*(w-.115),.006),P[3]);
   }
   if(r.style==='bridge'||((j+i)%4===1&&r.style!=='water')){
    const dw=r.style==='bridge'?w*.88:w*.58;
    g.quad(p(m-.033,-dw,.008),p(m+.008,-dw,.008),p(m+.377,dw,.008),p(m+.307,dw,.008),shade(P[2],.81));
   }
  }
 }
}

function flood(g,x,z,size,layer){
 const f=family[layer],Y=yFor(layer)-f.ledge+.017,r=rnd(floor((x+63.2)*(z+82.12)*263)),cells=3,step=size/cells;
 for(let i=0;i<cells;i++)for(let j=0;j<cells;j++){
  const u=x+i*step,v=z+j*step,ink=layer==='well'?0x193645:0x1f3b39;
  const delta=.96+.047*sin(u*.14+v*.113)+.025*cos(v*.29-u*.31);
  g.tri([u,Y,v],[u,Y,v+step],[u+step,Y,v+step],shade(ink,delta));
  g.tri([u,Y,v],[u+step,Y,v+step],[u+step,Y,v],shade(ink,delta+.014));
  if(i%2||j%2){
   const t=u+.22+r()*step*.56,w=v+.39+r()*(step-.7),k=.22+r()*.76;
   g.quad([t,Y+.008,w],[t+k,Y+.008,w+.008],[t+k+.055,Y+.008,w+.024],[t+.038,Y+.008,w+.023],
    layer==='well'?0x365462:0x3b6052);
  }
 }
}
function outside(x,z,layer) {
 let d=Infinity;
 for(const room of Object.values(chuongRooms))if(room.layer===layer)d=min(d,dist(x,z,room.x,room.z)-room.r);
 for(const r of chuongRoutes)if(r.layer===layer)for(let i=1;i<r.points.length;i++){
  const [a,b]=r.points[i-1],[c,e]=r.points[i],u=c-a,v=e-b;
  const w=min(1,max(0,((x-a)*u+(z-b)*v)/(u*u+v*v)));
  d=min(d,dist(x,z,a+w*u,b+w*v)-r.w);
 }
 return d;
}
function crown(g,x,y,z,r,seed){
 const rnd0=rnd(seed),n=6;
 const cols=[0x224441,0x345846,0x436647,0x727146,0x4d7253];
 const apex=[x-r*.14,y+r*.64,z+r*.14];
 for(let j=0;j<n;j++){
  const a=j*TAU/n+.31,b=(j+1)*TAU/n+.31;
  const p=along(x,y+.19*r*sin(j+seed),z,r*(.77+.19*rnd0()),a);
  const q=along(x,y+.19*r*sin(j+1+seed),z,r*(.78+.19*rnd0()),b);
  const inner=along(x,y-.32*r,z,r*.55,a+.3);
  g.tri(apex,p,q,pick(cols,j+seed));g.tri(inner,q,p,shade(pick(cols,j+seed),.67));
 }
}
function snag(g,x,y,z,scale,seed,lite){
 const r=rnd(seed),h=scale*(3.9+r()*1.12),a=r()*TAU,w=.19+.19*scale,u=.69*sin(a)*scale,v=.66*cos(a)*scale;
 const p=(k,d,t)=>[x+k*u,y+h*t,z+k*v,d*w];
 g.tube([p(0,1.35,0),p(.40,.87,.31),p(.82,.74,.70),p(1,.43,1)],lite?4:6,0x354739,.1);
 g.tube([p(.62,.51,.52),[x-u*.67,y+h*.76,z+v*.84,.11*w*6],[x-u*1.12,y+h*.88,z+v*.93,.13*w]],4,0x536046,.17);
 g.tube([p(.70,.61,.65),[x+u*1.31,y+h*.83,z-v*.28,.91*w],[x+u*1.77,y+h*.91,z-v*.68,.10*w]],4,0x3f5342,.21);
 crown(g,x+u,y+h,z+v,scale*(.93+.39*r()),seed+9);
 crown(g,x-u*1.05,y+h*.87,z+v*.96,scale*.73,seed+3);
 if(!lite)crown(g,x+u*1.67,y+h*.88,z-v*.66,scale*.81,seed+11);
 if(seed%3===0){
  const c=[x+u*.58,y+h*.58,z+v*.55];
  g.tube([[x,y-.021,z,.27*w],[x-.47,y+.39,z+.13,.51*w],[...c,.28*w]],4,0x5a6a45,.13);
 }
}
function surround(fill,r,key,soft=false){
 const seed=key.length*5729+floor(r.x*5+r.z*7),random=rnd(seed),layer=r.layer,y=yFor(layer);
 let n=layer==='forest'?(soft?12:17):layer==='well'?(soft?10:15):7;
 for(let j=0;j<n;j++){
  const a=(j+.4*random())*TAU/n,rad=r.r+.68+random()*.65;
  const x=r.x+cos(a)*rad,z=r.z+sin(a)*rad;
  if(outside(x,z,layer)<.64)continue;
  if(layer==='well'){
   const k=.8+random()*2.15,cl=[0x263c4c,0x334a4e,0x3e4e56,0x414f58];
   const h=k*(1.68+random()*.7),g=fill(x,y-.66+h*.46,z,k*1.17,h*.55);
   g.rock(x,y-.66,z,k,h,pick(cl,j),a);
   g.rock(x-.68*k,y-.63,z+.49*k,k*.52,k*.96,pick(cl,j+3),a+.4);
   if(j%3===1)g.rock(x+.41*k,y-.61,z-.40*k,k*.26,k*.32,0x47736d,a+1.3);
   g.finish();
  }else if(layer==='forest'){
   const k=.69+random()*.71;
   if(j%4===0&&key!=='temple'){
    const g=fill(x,y+.11,z,k+.71,.86*k);
    g.rock(x,y-.66,z,.71+k,.89+k*.66,j%3===0?0x42685b:0x55644d,a);
    g.finish();continue;
   }
   const g=fill(x,y+1.7*k,z,1.15*k,2.62*k);
   snag(g,x,y-.67,z,k,seed+j,soft);
   if(j%3===1)g.rock(x+.78,y-.642,z+.49,k*.77,k*.46,0x364c3c,a);
   g.finish();
  }else if(j%3===2){
   // Foliage below the platform edge, leaving the upper walkable surface clear.
   const rad=.93+random()*.69,g=fill(x,y-.87,z,rad,rad*.70);
   crown(g,x,y-.92,z,rad,seed+j);g.finish();
  }
 }
}
function supports(fill,r,key){
 const top=yFor('canopy')-.07;
 if(key==='foot'){
  // Gốc Trăm Năm itself holds the west side of this deck. The other
  // support stands on the authored solid at (-22,44.5), not in the lane.
  const x=-22,z=44.5,g=fill(x,top*.49,z,.57,top*.60);
  g.tube([[x,-.045,z,.40],[x-.02,1.84,z-.02,.33],[x-.09,3.48,z-.11,.26],
   [x-.28,top,z-.68,.22]],6,0x526043,.19);
  g.tube([[x-.097,4.04,z-.19,.24],[x-.47,4.73,z-1.02,.18],[x-.83,top,z-1.64,.125]],5,0x5d6046,.17);
  g.finish();return;
 }
 const n=4;
 for(let j=0;j<n;j++){
  const a=(j+.9)*TAU/n,u=cos(a),v=sin(a);
  const rad=r.r*.69,x=r.x+u*rad,z=r.z+v*rad;
  const angle=[-v,u],k=(j%2?.34:.41);
  let ground=outside(x,z,'forest')<.13?-.04:-.68;
  // When a support would sit on a ground-level lane, bring its lower root
  // back into the off-trail berm instead of creating a hidden collider.
  let gx=x+u*.46,gz=z+v*.46;
  for(let i=0;i<4&&outside(gx,gz,'forest')<.51;i++){gx+=u*.60;gz+=v*.60;ground=-.681;}
  const g=fill((gx+x)*.50,(top+ground)*.48,(gz+z)*.50,.58+dist(x,z,gx,gz)*.48,(top-ground)*.61);
  g.tube([[gx,ground,gz,k*1.26],[gx+angle[0]*.17,1.70,gz+angle[1]*.19,k*.87],
   [x+u*.13,top-2.15,z+v*.16,k*.68],[x,top,z,k*.60]],5,j%2?0x465339:0x3d4b35,.16);
  if(j%2===1)g.tube([[x,top-1.6,z,k*.61],[r.x+u*1.51,top-.17,r.z+v*1.51,k*.49]],4,0x596343,.14);
  g.finish();
 }
}
function cueTiles(g,r){
 const [x,z]=r.points[0],[xx,zz]=r.points[1],l=dist(x,z,xx,zz),ux=(xx-x)/l,uz=(zz-z)/l,
  y=yFor(r.layer)-.004,c=r.id==='west'?0x9be9c6:0xffda93;
 for(let j=0;j<3;j++){
  const t=3.47+j*1.48;
  const p=(q,w)=>[x+(t+q)*ux-w*uz,y,z+(t+q)*uz+w*ux];
  g.quad(p(-.33,-.62),p(-.19,-.67),p(.36,-.04),p(.21,-.015),c,true);
  g.quad(p(.36,-.04),p(.21,-.015),p(-.33,.57),p(-.19,.63),c,true);
 }
}
function fixture(parent,a,y){
 const g=group(parent,a.x,y,a.z),c=a.kind==='rest'||a.kind==='lantern'||a.kind==='flare'?M.warm:
  a.kind==='bell'||a.kind==='tuning'||a.kind==='resin'?M.cyan:M.cold;
 if(a.kind==='rest'||a.kind==='bell'||a.kind==='flare'||a.kind==='lantern'){
  stamp(g,geom.disk,M.heavy,0,.08,0,.7,.17,.68);
  stamp(g,geom.cyl,M.gold,0,.33,0,.28,.52,.31);
  stamp(g,geom.disk,M.shadow,0,.64,0,.49,.142,.49);
  stamp(g,geom.gem,c,0,.78,0,.26,.39,.25);
  if(a.kind==='bell'){
   const leaf=stamp(g,geom.moon,M.gold,0,.79,.022,.49,.49,.49);
   leaf.rotation.y=a.dir||.13;
  }
 }else if(['back','ascend','descend','summon','door','epilogue'].includes(a.kind)){
  const x=a.id==='sink'?.42:.36,z=.1;
  stamp(g,geom.disk,M.patin,x,.073,z,.61,.14,.57);
  stamp(g,geom.box,M.heavy,x,.29,z,.25,.46,.28);
  stamp(g,geom.gem,c,x,.69,z,.18,.30,.18);
 }else{
  stamp(g,geom.disk,M.heavy,0,.061,0,.48,.13,.48);
  if(a.kind==='memory')stamp(g,geom.box,M.patin,0,.35,0,.4,.59,.175);
  else stamp(g,geom.gem,c,0,.34,0,.19,.33,.19);
 }
 return g;
}

function villager(p,a){
 const shape={merchant:'ao',smith:'ao',child:'lost',boatman:'lost',warden:'non',acolyte:'ao'}[a.kind]??'ao';
 const o=fieldActor(p,shape);
 if(a.kind==='child')o.g.scale.setScalar(.72);
 if(a.kind==='warden')o.g.scale.setScalar(1.21);
 if(a.kind==='merchant')stamp(o.body,geom.disk,M.gold,-.55,.44,.08,.41,.36,.45);
 if(a.kind==='smith'){
  stamp(o.body,geom.box,M.shadow,0,.48,.40,.56,.48,.14).rotation.x=-.17;
  stamp(o.body,geom.gem,M.gold,-.61,.74,.29,.19,.39,.21);
 }
 if(a.kind==='boatman')stamp(o.body,geom.cyl,M.bark,-.78,.92,.15,.123,1.85,.11).rotation.z=-.33;
 if(a.kind==='acolyte')stamp(o.body,geom.gem,M.fire,0,.68,.552,.137,.214,.08);
 return o;
}
function combatant(p,a){
 if(a.kind!=='husk'&&a.kind!=='undertow')return fieldActor(p,a.kind);
 const g=group(p),body=group(g),hand=group(g),shade=a.kind==='husk',plates=shade?M.gold:M.patin;
 stamp(body,geom.sap,M.shadow,0,1.06,0,.87,1.14,.73);
 if(shade){
  stamp(body,geom.disk,plates,0,1.27,0,1.72,1.65,1.53);
  stamp(body,geom.moon,M.heavy,0,.49,0,1.11,.95,1).rotation.x=PI*.5;
  stamp(body,geom.moon,M.gold,0,2.10,-.07,.55,.55,.54);
 }else{
  stamp(body,geom.ico,M.heavy,0,1.40,-.07,1.12,1.22,.89);
  for(let j=-3;j<=3;j++){
   const q=.33*j;
   stamp(body,geom.gem,plates,q*1.34,1.93-.092*abs(j),-.27,.35,1.05,.18).rotation.z=-q;
  }
  stamp(body,geom.moon,M.gold,0,1.55,-.40,1.51,1.85,.83);
 }
 stamp(body,geom.sap,M.shadow,0,1.11,.59,.66,.55,.30);
 const eyes=[-1,1].map(s=>stamp(body,geom.gem,shade?M.fire:M.cyan,s*.25,1.20,.841,.21,.34,.15));
 const glow=stamp(body,geom.gem,shade?M.fire:M.cyan,0,.66,.638,.23,.34,.23);
 stamp(hand,geom.cyl,M.heavy,0,.44,0,.18,1.41,.15);
 stamp(hand,geom.gem,plates,0,1.04,0,shade?.84:.40,shade?.63:1.09,.28);
 return {g,body,hand,eyes,glow,cloth:[]};
}

function viewport(entry,camera,receiver,soft){
 const d=max(entry.r??4,1.1),p=receiver.set(entry.x,entry.y??0,entry.z).applyMatrix4(camera.matrixWorldInverse);
 if(p.z>d*.94||p.z<-(soft?42:66)-d)return false;
 const h=Math.tan(camera.fov*PI/360),v=-p.z*h;
 return abs(p.x)<v*camera.aspect+d&&abs(p.y)<v+d;
}
function occlusion(entry,player,camera,y){
 const dx=camera.position.x-player.x,dz=camera.position.z-player.z,s=dx*dx+dz*dz;
 if(s<.01)return false;
 const a=entry.x-player.x,b=entry.z-player.z,t=(a*dx+b*dz)/s;
 if(t<.22||t>1.14)return false;
 const cx=a-t*dx,cz=b-t*dz,cy=entry.y-(y+.93+(camera.position.y-y-.93)*t);
 const vert=entry.ry??entry.r*.81;
 return (cx*cx+cz*cz)/((entry.r*.65+.31)**2)+cy*cy/((vert+.31)**2)<.95;
}
export function drawChuongAir(canvas,layer='forest',night=false){
 if(layer&&typeof layer==='object'){night=Boolean(layer.night);layer=layer.layer??'forest';}
 const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height,r=rnd(4819),sky=g.createLinearGradient(0,0,0,h);
 const bands=layer==='well'?['#0c1827','#254452','#101f2a']:
  night?['#111b29','#405361','#1a3737']:layer==='canopy'?['#243b4d','#7c9982','#31544d']:['#243946','#698d7c','#2f4b42'];
 sky.addColorStop(0,bands[0]);sky.addColorStop(layer==='well'?.46:.57,bands[1]);sky.addColorStop(1,bands[2]);
 g.fillStyle=sky;g.fillRect(0,0,w,h);
 if(layer!=='well'){
  const [x,y]=[w*.73,h*.24],rad=h*(night?.07:.09),halo=g.createRadialGradient(x,y,.05*rad,x,y,rad*4.7);
  halo.addColorStop(0,night?'#e5f8d280':'#ffe4af67');halo.addColorStop(.38,'#acd5b14b');halo.addColorStop(1,'#0000');
  g.fillStyle=halo;g.fillRect(0,0,w,h);
  g.fillStyle=night?'#d7e3c7':'#d4e2b4';g.beginPath();g.arc(x,y,rad*.54,0,TAU);g.fill();
 }
 for(let k=0;k<4;k++){
  const colors=layer==='well'?['#213543','#1b2b39','#202f3b','#142533']:
   night?['#3b4c56','#32454f','#2d4646','#254340']:['#658774','#577866','#4d705f','#3d6055'];
  g.fillStyle=colors[k];g.beginPath();g.moveTo(0,h);
  for(let i=0;i<=w+7;i+=7){
   const x=w*.71+i,tt=layer==='well'?.16:.52,base=tt+k*.069;
   const top=sin(x*.0101+k)*.059+sin(x*.017-k*.55)*.032+sin(x*.031+k*3.1+r()*.61)*.015;
   g.lineTo(i,h*(base+top));
  }
  g.lineTo(w,h);g.closePath();g.fill();
 }
 if(layer!=='well'){
  // A vertical treeline behind the low-poly grove supplies a real skyline.
  for(let j=0;j<2;j++){
   const treeColor=j===0?(night?'#344f51':'#5b7c70'):(night?'#294448':'#487064');
   const rand=rnd(57128+j*381);g.fillStyle=treeColor;
   for(let i=0;i<19;i++){
    const x=w*(i/18+(rand()-.5)*.05),y=h*(.63+j*.067+.038*sin(i*.74+j)),len=h*(.071+rand()*.11),k=w*(.016+rand()*.013);
    g.beginPath();g.moveTo(x-k*.09,y+len*.17);g.lineTo(x+k*.12,y+len*.17);
    g.lineTo(x+k*.22,y-len*.56);g.lineTo(x+k*.84,y-len*.43);g.lineTo(x+k*.46,y-len);
    g.lineTo(x-k*.11,y-len*1.17);g.lineTo(x-k*.63,y-len*.84);g.lineTo(x-k*.92,y-len*.34);g.lineTo(x-k*.24,y-len*.51);
    g.closePath();g.fill();
   }
  }
 }
 if(layer==='well'){
  for(let i=0;i<36;i++){
   const x=i*w/33+sin(i*.89)*w*.027,y=h*(.070+r()*.19),z=w*(.007+r()*.027);
   g.fillStyle=i%2?'#12212a':'#1a2935';g.beginPath();g.moveTo(x-z,-3);g.lineTo(x+z,-3);
   g.lineTo(x+z*.3,y*.68);g.lineTo(x-z*.37,y);g.closePath();g.fill();
  }
 }
}

const HIDE=['floor','regionFloor'];
export class ChuongScene{
 constructor(scene,soft){
  this.scene=scene;this.root=group(scene);this.root.visible=false;this.root.name='Rừng Chuông Mù';
  this.soft=this.cpu=!!soft;this.ready=false;this.visible=false;this.level='forest';
  this.vertices=new T.Vector3();this.p={x:0,z:0};this.casts=[];this.foes=new Map();
  this.bits=[];this.mainArt=[];
  this.snapshot=null;this.forRealm={};this.pulseAt=-99;this.lastTone='';
 }
 slot(tag,layer,x,y,z,r,g,names=''){
  const b={tag,layer,x,y,z,r,g,names};this.bits.push(b);return b;
 }
 ensure(){
  if(this.ready)return;
  this.ready=true;
  const s=this.root;
  for(const [id,r] of Object.entries(chuongRooms)){
   const y=yFor(r.layer),a=group(s),g=build(a);pad(g,r,id);
   g.finish();this.slot('room',r.layer,r.x,y+.21,r.z,r.r+1.1,a,id);
   const alloc=(x,y,z,rx,ry)=>{
    const b=group(s);this.slot('scenery',r.layer,x,y,z,rx,b,id).ry=ry;
    return build(b);
   };
   surround(alloc,r,id,this.soft);
   if(r.layer==='canopy')supports(alloc,r,id);
  }
  for(const r of chuongRoutes){
   if(r.id==='ropes')continue;
   const a=group(s),f=build(a);route(f,r);
   if(r.id==='west'||r.id==='east')cueTiles(f,r);
   f.finish();
   const x=r.points.reduce((sum,[x])=>sum+x,0)/r.points.length,z=r.points.reduce((sum,[,z])=>sum+z,0)/r.points.length;
   const radius=max(...r.points.map(([a,b])=>dist(x,z,a,b)))+r.w;
   this.slot('route',r.layer,x,yFor(r.layer)-.12,z,radius,a,r.id);
  }
  for(const layer of ['forest','well']){
   const B=layer==='forest'?[-57,57,-30,89]:[-31,34,-9,56],d=11.8,y=yFor(layer)-family[layer].ledge;
   for(let x=B[0];x<B[1];x+=d)for(let z=B[2];z<B[3];z+=d){
    const a=group(s),g=build(a);flood(g,x,z,d,layer);g.finish();
    this.slot('water',layer,x+d*.5,y,z+d*.5,d*.71,a);
   }
  }
  for(const [layer,solids] of Object.entries(chuongSolids)){
   const arr=layer==='forest'?solids.slice(7):solids,y=yFor(layer);
   for(const [x,z,r] of arr){
    const a=group(s),g=build(a);g.rock(x,y,z,r*.97,r*(layer==='well'?1.31:1.44),
      layer==='well'?0x456367:layer==='canopy'?0x546347:0x556e57,.3*x-z);
    g.finish();this.slot('stone',layer,x,y+.61*r,z,r*1.30,a);
   }
  }
  for(const a of chuongProps){
   const origin=a.kind==='bridge'?0:yFor(a.layer),g=decorateChuong(a.kind,{quality:this.soft?'lite':'full',span:a.span});
   g.position.set(a.x,origin,a.z);s.add(g);
   const lo=a.kind==='bridge'?5.65:a.kind==='well'?1.24:a.kind==='forge'?2.56:a.kind==='tree'?4.00:3.41;
   const R=a.kind==='bridge'?7:a.kind==='well'?3:a.kind==='forge'?4:a.kind==='tree'?4.2:4.1;
   const desc=this.slot('prop',a.layer,a.x,origin+lo,a.z,R,g,a.kind);this.mainArt.push({a,desc});
  }
  for(const a of chuongFindings){
   const y=yFor(a.layer);this.slot('finding',a.layer,a.x,y+.33,a.z,.95,fixture(s,a,y),a.id);
  }
  for(const a of chuongActors){
   const o=villager(s,a);o.g.position.set(a.x,yFor(a.layer),a.z);
   this.casts.push({a,o});
  }
  for(const a of chuongFighters){const o=combatant(s,a);o.g.visible=false;this.foes.set(a.id,{a,o});}
  const active=this.indicator=group(s);
  const g=new T.RingGeometry(.73,.795,28),m=new T.MeshBasicMaterial({color:0xf6dda0,transparent:true,opacity:.7,depthWrite:false,side:T.DoubleSide,toneMapped:false});
  this.indicatorRing=stamp(active,g,m);this.indicatorRing.rotation.x=-PI/2;
  this.indicatorLight=stamp(active,geom.gem,M.warm,0,1.8,0,.23,.39,.23);
  active.visible=false;
 }
 setRenderer(soft){
  soft=!!soft;if(soft===this.soft)return;
  this.soft=this.cpu=soft;
  for(const {a,desc:b} of this.mainArt){
   const prev=b.g,next=decorateChuong(a.kind,{quality:soft?'lite':'full',span:a.span});
   next.position.copy(prev.position);next.visible=prev.visible;
   this.root.remove(prev);prev.traverse(o=>o.geometry?.dispose());
   this.root.add(next);b.g=next;
  }
  if(!soft)this.releaseLegacyFloor();
 }
 suspendLegacyFloor(){
  if(!this.soft)return;
  const ud=this.scene.userData,stash=this.legacy??=(Object.create(null));
  for(const k of HIDE)if(ud[k]!=null){stash[k]=ud[k];ud[k]=null;}
 }
 releaseLegacyFloor(){
  if(!this.legacy)return;
  for(const k of HIDE)if(this.scene.userData[k]==null&&this.legacy[k]!=null)this.scene.userData[k]=this.legacy[k];
  this.legacy=null;
 }
 snapshotFor(q){
  if(q===this.snapshot)return;
  this.snapshot=q;this.level=q.layer??'forest';this.forRealm={};
  const levels=this.level==='well'?['well']:['forest','canopy'];
  for(const layer of levels){
   const v=chuongScene(layer===this.level?q:{...q,layer});
   this.forRealm[layer]={view:v,room:new Set(Object.keys(v.rooms)),route:new Set(v.routes.map(r=>r.id)),
    item:new Set(v.findings.map(r=>r.id)),actors:new Set(v.actors.map(r=>r.id)),
    foes:new Set(v.fighters.map(r=>r.id)),props:new Map(v.props.map(r=>[r.kind,r]))};
  }
 }
 update(run,camera,t=run?.time??0){
  return this.frame(run,{camera},t,0,run?.realm==='chuong'||run?.realm==='forest');
 }
 frame(run,stage,t=0,dt=0,show=true){
  const q=run?.chuong??run?.profile?.chuong;
  this.visible=!!show&&!!q?.available;this.root.visible=this.visible;
  if(!this.visible){this.releaseLegacyFloor();if(this.scene.userData.chuongFloorY!=null)delete this.scene.userData.chuongFloorY;return;}
  this.ensure();this.suspendLegacyFloor();this.snapshotFor(q);
  const y=yFor(this.level);
  this.scene.userData.chuongFloorY=y;
  const camera=stage.camera,p=run.player??{x:run.x??0,z:run.z??0};this.p=p;
  const canSee=b=>!camera||viewport(b,camera,this.vertices,this.soft);
  if(this.lastTone!==q.tone){if(this.lastTone)this.pulseAt=t;this.lastTone=q.tone;}
  for(const b of this.bits){
   const L=this.forRealm[b.layer],same=b.layer===this.level;
   if(!L){b.g.visible=false;continue;}
   const {tag,names}=b;
   if(tag==='room')b.g.visible=L.room.has(names)&&canSee(b);
   else if(tag==='scenery')b.g.visible=L.room.has(names)&&canSee({...b,r:max(b.r,b.ry)})&&
    (!camera||!occlusion(b,p,camera,y)&&!(dist(camera.position.x,camera.position.z,b.x,b.z)<1.34*b.r&&abs(camera.position.y-b.y)<b.ry+.62));
   else if(tag==='route')b.g.visible=L.route.has(names)&&canSee(b);
   else if(tag==='finding')b.g.visible=same&&L.item.has(names)&&canSee(b);
   else if(tag==='prop'){
    const info=L.props.get(names);
    b.g.visible=!!info&&canSee(b);
    if(info&&names==='tree')setChuongState(b.g,{left:info.left,right:info.right});
    // The bridge itself is traversable with ground shared by physics, so
    // never turn it off due to chase-camera occlusion.
    if(camera&&b.g.visible&&names!=='bridge'&&names!=='well'&&
      dist(camera.position.x,camera.position.z,b.x,b.z)<1.18&&occlusion(b,p,camera,y)){
     b.g.visible=false;
    }
   }else b.g.visible=canSee(b);
  }
  for(const {a,o} of this.casts){
   o.g.visible=this.level===a.layer&&this.forRealm[a.layer]?.actors.has(a.id)&&
     canSee({x:a.x,y:y+1,z:a.z,r:1.7});
   if(!o.g.visible)continue;
   const d=dist(p.x,p.z,a.x,a.z);
   o.g.rotation.y=d<5.3?Math.atan2(p.x-a.x,p.z-a.z):a.dir;
   o.body.position.y=.032*sin(t*2.6+a.x);
   o.body.rotation.z=.028*sin(t*2.1+a.z);
  }
  for(const f of this.foes.values())f.o.g.visible=false;
  for(const e of run.enemies??[]){
   const m=this.foes.get(e.id);if(!m||m.a.layer!==this.level)continue;
   const {a,o}=m,ago=(run.time??t)-(e.lastHit??-99),alive=e.hp>0,wind=e.action==='wind'?min(1,(e.clock??0)/max(e.duration??1,.001)):0,
    cue=Boolean(e.cue),elite=a.role==='lord'||a.role==='secret';
   o.g.visible=(alive||ago<1.10)&&canSee({x:e.x,y:y+1.77,z:e.z,r:elite?3.4:2.17});
   if(!o.g.visible)continue;
   const b=(e.kind==='spirit'?.18:0)+(.02+.06*elite)*sin(t*4.2+a.x);
   o.g.position.set(e.x,y+b,e.z);o.g.rotation.y=e.dir??0;o.g.scale.setScalar(elite?1.31:1);
   o.body.rotation.set(-wind*.23,wind*.11,e.action==='stun'?.33:-.06*sin(t*2.47+a.z));
   o.body.scale.setScalar(alive?1+.094*wind:max(.045,1-ago));
   if(o.hand){
    o.hand.position.set(e.kind==='non'?.54:-.67,.62+wind*.36,.225+wind*.48);
    o.hand.rotation.set(wind*.45,.18+wind*.65,-.27+1.19*wind);
   }
   if(o.eyes)for(const eye of o.eyes)eye.material=e.phase===2||cue?M.fire:M.cyan;
   if(o.glow)o.glow.visible=alive;
  }
  const k=run.interaction;
  this.indicator.visible=!!k&&(k.layer==null||k.layer===this.level);
  if(this.indicator.visible){
   this.indicator.position.set(k.x,y+.038,k.z);
   this.indicatorLight.rotation.y=t*1.19;this.indicatorLight.position.y=1.73+.11*sin(t*3.8);
  }
 }
 atmosphere(stage,run,t){
  if(!this.visible)return;
  const {g,w:W,h:H,point}=stage;if(!g||!W||!H)return;
  const {p,level:l}=this,y=yFor(l),q=run.chuong??run.profile?.chuong,N=this.soft?20:36;
  g.save();g.globalCompositeOperation='lighter';
  for(let j=0;j<N;j++){
   const px=W*((j*.628318+.012*sin(t*.55+j)+.27)%1),
   py=H*((1.24+(j*.7283+(l==='well'?.016:-.009)*t*(1+j%4))%1+.032*sin(j*2+t*.593))%1);
   g.fillStyle=l==='well'?'#66abe03d':j%3===1?'#ead0824b':'#b2e6a53a';
   g.fillRect(px,py,1.03+j%3*.35,1.19+j%4*.41);
  }
  if(point&&l==='forest'&&dist(p.x,p.z,0,48)<15){
   const near=(t-this.pulseAt),loc=point.call(stage,0,4.63,48.25);
   if(loc)glow(g,...loc,H*(.029+.072*Math.max(0,1-near/.59)),q.tone==='east'?'#f4be7274':'#9aebce74');
  }
  if(point&&this.indicator.visible){
   const at=this.indicator.position,a=point.call(stage,at.x,y+1.74+.11*sin(t*3.8),at.z);
   if(a)glow(g,...a,H*.032,'#f9dba68c');
  }
  g.restore();
 }
 drawAir(g,camera,run,t=run?.time??0){
  this.atmosphere({g,w:g.canvas.width,h:g.canvas.height,camera},run,t);
 }
}
