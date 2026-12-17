// Rừng Chuông Mù — original procedural props, facing +Z; terrain datum y=0.
// Shared vertex-color batches, no textures, no model files, no network.
// Both material types are supported by the fallback Canvas3D renderer.
import * as T from './three.mjs';

const {PI,cos,sin,abs,min,max}=Math,TAU=PI*2;
const C={
  bark:0x3b493b,dark:0x212d2c,black:0x17262c,fig:0x5d5745,wood:0x71674b,
  algae:0x527c5e,moss:0x355d4e,ash:0x879586,mush:0xb8a98a,
  leaf:0x53916b,jade:0x3a6d60,bamboo:0x788d46,reed:0xb8b76a,
  slate:0x3e5858,high:0x607270,stone:0x506367,deep:0x294751,blue:0x4f828e,
  forge:0x484542,brass:0x91674c,bronze:0xbb864d,warm:0xffd49a,amber:0xe69e53,
  ice:0xbdfde3,moon:0x5ecdcd,glow:0x81dbc6,coal:0x6d3533,ember:0xff9855,
};
const cache=new Map(),paint=(h)=>{if(!cache.has(h))cache.set(h,new T.Color(h));return cache.get(h);};
const tone=(h,i,f=1)=>paint(h).clone().multiplyScalar(f*(.87+(abs((i+91)*59)%37)*.0072));
const clamp=(x,a=0,b=1)=>max(a,min(b,x));
const P=(x,y,z)=>new T.Vector3(x,y,z),Y=P(0,1,0),X=P(1,0,0),Z=P(0,0,1);
const w=(n,a)=>a[((n%a.length)+a.length)%a.length];
const polar=(x,y,z,r,a)=>[x+r*cos(a),y,z+r*sin(a)];
const objColor=[new T.MeshStandardMaterial({vertexColors:true,roughness:.75,metalness:.08,side:T.DoubleSide}),
 new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide})];
function batch(group){
 const groups=[{p:[],c:[]},{p:[],c:[]}];
 function tri(a,b,c,h,lit=false){
  const [ux,uy,uz]=b.map((v,j)=>v-a[j]),[vx,vy,vz]=c.map((v,j)=>v-a[j]);
  if((uy*vz-uz*vy)**2+(uz*vx-ux*vz)**2+(ux*vy-uy*vx)**2<2e-12)return;
  const d=groups[lit?1:0];const color=typeof h==='number'?paint(h):h;
  d.p.push(...a,...b,...c);d.c.push(color.r,color.g,color.b,color.r,color.g,color.b,color.r,color.g,color.b);
 }
 function quad(a,b,c,d,h,lit=false){tri(a,b,c,h,lit);tri(a,c,d,h,lit);}
 function roundBand(x,y,z,r,t,len,h,n=8,caps=false,lit=false){
  for(let i=0;i<n;i++){
   const a=(i+.5)*TAU/n,b=(i+1.5)*TAU/n,e=polar(x,y,z,r,a),f=polar(x,y,z,r,b),
    g=polar(x,y+len,z,t,b),j=polar(x,y+len,z,t,a);
   quad(e,j,g,f,tone(h,i),lit);
   if(caps){tri(e,f,[x,y,z],tone(h,i,.94),lit);tri(j,[x,y+len,z],g,tone(h,i,1.13),lit);}
  }
 }
 function beam(a,b,halfW,halfD,h,lit=false){
  const A=P(...a),B=P(...b),unit=B.clone().sub(A).normalize();
  const right=unit.clone().cross(abs(unit.y)>.91?Z:Y).normalize().multiplyScalar(halfW);
  const up=right.clone().normalize().cross(unit).multiplyScalar(halfD);
  const p=(m,u,v)=>m.clone().addScaledVector(right,u).addScaledVector(up,v).toArray();
  const a0=p(A,-1,-1),a1=p(A,1,-1),a2=p(A,1,1),a3=p(A,-1,1);
  const b0=p(B,-1,-1),b1=p(B,1,-1),b2=p(B,1,1),b3=p(B,-1,1);
  quad(a0,a1,a2,a3,tone(h,1,.9),lit);quad(b3,b2,b1,b0,tone(h,2,1.06),lit);
  for(const [j,s,e,f,g] of [[0,a0,b0,b1,a1],[1,a1,b1,b2,a2],[2,a2,b2,b3,a3],[3,a3,b3,b0,a0]])quad(s,e,f,g,tone(h,j),lit);
 }
 function box(x,y,z,width,height,depth,c,yaw=0){
  const A=cos(yaw),B=sin(yaw),a=[-width*.5,-depth*.5],b=[width*.5,-depth*.5],s=[width*.5,depth*.5],d=[-width*.5,depth*.5];
  const p=([u,v],t)=>[x+u*A-v*B,y+t*height,z+u*B+v*A];
  const verts=[a,b,s,d];
  for(let i=0;i<4;i++){const j=(i+1)%4;quad(p(verts[i],0),p(verts[i],1),p(verts[j],1),p(verts[j],0),tone(c,i));}
  quad(p(d,0),p(s,0),p(b,0),p(a,0),tone(c,2,.73));
  quad(p(a,1),p(b,1),p(s,1),p(d,1),tone(c,1,1.10));
 }
 function tube(stations,n,c,opt={}){
  // Local stations are x,y,z, radius. Fixed transported frame avoids pinholes.
  const origin=stations.map(([x,y,z])=>P(x,y,z));
  const rings=origin.map((p,j)=>{
   const tangent=origin[min(j+1,origin.length-1)].clone().sub(origin[max(j-1,0)]).normalize();
   const axis=abs(tangent.z)<.92?Z:X;
   const r=tangent.clone().cross(axis).normalize(),f=tangent.clone().cross(r).normalize();
   const rr=stations[j][3];
   return Array.from({length:n},(_,i)=>{
    const a=TAU*i/n+.16+j*(opt.twist??.23);
    return p.clone().addScaledVector(r,rr*cos(a)).addScaledVector(f,rr*sin(a)).toArray();
   });
  });
  for(let j=1;j<rings.length;j++)for(let k=0;k<n;k++){
   const u=(k+1)%n,col=opt.bark&&k===1?C.fig:opt.bark&&k===4?C.algae:c;
   quad(rings[j-1][k],rings[j-1][u],rings[j][u],rings[j][k],tone(col,j*3+k),opt.lit);
  }
  if(opt.caps){
   for(let i=0;i<n;i++){const j=(i+1)%n;tri(rings[0][i],origin[0].toArray(),rings[0][j],c,opt.lit);
    tri(rings.at(-1)[j],origin.at(-1).toArray(),rings.at(-1)[i],c,opt.lit);}
  }
 }
 function ring(x,y,z,r,width,h,col,a=0,b=TAU,n=14,lit=false){
  const q=(i,inside,up)=>polar(x,y+(up?h:0),z,inside?r-width:r,a+(b-a)*i/n);
  for(let j=0;j<n;j++){
   const c=tone(col,j),u=q(j,false,true),v=q(j+1,false,true),s=q(j+1,true,true),t=q(j,true,true);
   quad(u,t,s,v,c,lit);
   if(h>0){
    const aa=q(j,false,false),bb=q(j+1,false,false),cc=q(j+1,true,false),dd=q(j,true,false);
    quad(aa,u,v,bb,tone(col,j,.86),lit);quad(t,dd,cc,s,tone(col,j,.71),lit);
    if(j===0)quad(u,aa,dd,t,c,lit);
    if(j===n-1)quad(v,s,cc,bb,c,lit);
   }
  }
 }
 function lantern(x,y,z,r,h,lit=false,n=7){
  const leaf=lit?C.warm:C.bronze,top=y+h,lo=y+h*.08;
  for(const [yy,rr,tt,hh,col] of [[y,r,r*.99,h*.09,C.bronze],[lo,r*.93,r*.55,h*.52,leaf],
    [y+h*.60,r*.55,r*.33,h*.29,lit?C.amber:C.jade],[y+h*.89,r*.33,r*.16,h*.11,C.brass]])
   roundBand(x,yy,z,rr,tt,hh,col,n,false,lit&&yy===lo);
  roundBand(x,y+h*.42,z,r*.68,r*.68,h*.064,C.brass,n);
  roundBand(x,y-.21*r,z+.01,r*.112,r*.076,.19*r,lit?C.ice:C.brass,5,true,lit);
 }
 function lozenge(x,y,z,w,h,col,lit=false,lean=0){
  quad([x-w,y,z],[x+lean,y+h,z],[x+w,y,z],[x-lean,y-h,z],col,lit);
 }
 function floorArrow(side,x,z,y,c,lite=false){
  const n=lite?1:2;
  for(let i=0;i<n;i++){
   const dx=side*.34*i,p=(u,v)=>[x+dx+side*u,y,z+v],k=i?.63:1;
   quad(p(-.31*k,-.32*k),p(.13*k,-.13*k),p(.39*k,-.13*k),p(-.10*k,-.39*k),c,true);
   quad(p(.39*k,-.13*k),p(.13*k,-.13*k),p(-.31*k,.074*k),p(-.10*k,.16*k),c,true);
  }
 }
 function finish(){
  for(const [i,d] of groups.entries()){
   if(!d.p.length)continue;
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(d.p,3));
   g.setAttribute('color',new T.Float32BufferAttribute(d.c,3));
   g.computeVertexNormals();g.computeBoundingSphere();
   const o=new T.Mesh(g,objColor[i]);o.matrixAutoUpdate=false;
   o.name=i?'Lacquer and path inlays':'Carved timber and dark stone';group.add(o);
  }
 }
 return {tri,quad,roundBand,beam,box,tube,ring,lantern,lozenge,floorArrow,finish};
}
function leaves(g,x,y,z,a,scale,index,lite,ghost=false){
 const n=lite?3:5;
 for(let j=0;j<n;j++){
  const an=a+j*.57-TAU*.17,L=(.93+.24*sin(j*42+index*2.5))*scale;
  const rise=(j%2===0?.39:-.23)+.115*sin(j*index-.91);
  const d=(u,v,h)=>[x+(u*cos(an)-v*sin(an))*L,y+(h+u*rise)*L,z+(u*sin(an)+v*cos(an))*L];
  const p=d(.02,0,0),q=d(.60,.232,.28+j*.020),e=d(1.34,.012-j*.055,.11+.10*sin(j)),
    s=d(.65,-.223,-.04+j*.024),rib=d(.80,.01,.267);
  const c=ghost?w(j,[C.leaf,C.blue,C.algae,C.glow]):w(j+index,[C.jade,C.leaf,C.algae,C.bamboo]);
  g.tri(p,q,rib,c);g.tri(rib,q,e,tone(c,j,1.09));g.tri(p,rib,s,tone(c,j,.71));g.tri(rib,e,s,tone(c,j,.87));
 }
}

function canopy(group,lite){
 const g=batch(group);
 // Two rooted trunks actually twist around each other over the trail.
 for(const s of [-1,1]){
  const core=[[s*2.36,0,s*.07,.49],[s*2.48,.91,-.18,.44],[s*2.65,1.96,s*.13,.40],
   [s*2.57,3.09,-s*.35,.34],[s*1.85,4.23,s*.04,.30],[s*.96,5.22,s*.24,.255],
   [s*.05,5.47,-s*.12,.235],[-s*.70,5.96,s*.05,.15],[-s*1.18,6.44,s*.29,.032]];
  g.tube(core,lite?5:7,C.bark,{caps:true,bark:true,twist:s*.34});
  g.tube([[s*2.18,.07,.50,.26],[s*2.28,1.03,.31,.207],[s*2.44,2.38,.46,.14],
   [s*2.29,3.38,.17,.13],[s*1.91,4.29,.37,.115],[s*1.35,5.03,.39,.071]],lite?4:5,C.fig,{bark:true});
  for(const [j,[x,z,h]] of [[0,[2.89,.84,.93]],[1,[2.09,-.63,1.09]],[2,[2.91,-.83,.83]]]){
   if(lite&&j===2)continue;
   g.tube([[s*x,.045,z,.17],[s*(2.48+.15*j),h*.45,z*.74,.189],[s*2.36,h,0,.231]],4,C.bark,{caps:true,bark:true});
  }
  g.tube([[s*2.55,3.41,-.22,.23],[s*3.03,4.26,-.63,.155],[s*3.19,4.87,-.86,.074],[s*3.12,5.53,-1.12,.018]],lite?4:6,C.bark,{bark:true});
  g.tube([[s*1.06,5.15,.19,.18],[s*1.69,5.63,.50,.118],[s*2.21,5.90,.73,.069],[s*2.69,5.86,.94,.014]],lite?4:5,C.fig,{bark:true});
  for(const [j,[x,y,z,h]] of [[0,[2.33,5.29,-.96,.58]],[1,[2.55,5.81,.76,.72]],[2,[.95,6.23,.04,.79]],
    [3,[1.64,5.26,-.52,.80]],[4,[1.14,6.46,-.08,.76]],[5,[2.82,5.00,-1.20,.64]]]){
   if(lite&&j>3)continue;
   leaves(g,s*x,y,z,s*(j%3)*.74+(s>0?PI*.58:PI*1.02),h,j+(s+1)*6,lite);
  }
  for(const z of [-.31,.512]){
   g.lozenge(s*2.27,1.16,z,.104,.25,C.brass);
   g.lozenge(s*2.27,1.16,z+(z<0?-.018:.018),.058,.134,C.ice,true);
  }
  g.roundBand(s*2.69,.025,-.62,.34,.31,.062,C.moss,lite?5:7,true);
  if(!lite)leaves(g,s*2.65,.25,-.59,s*.51,.49,3,false);
 }
 for(const [j,[x,y,z,r,h]] of [[0,[-1.64,3.78,.62,.28,.61]],[1,[.06,4.08,.23,.39,.83]],
   [2,[1.51,3.79,.48,.305,.69]]]){
   g.beam([x,y+h-.04,z],[x+.12,y+h+.64,z-.067],.025,.026,C.brass);
   g.lantern(x,y,z,r,h,true,lite?5:7);
   if(!lite&&j!==1)g.beam([x,y-.04,z],[x+.03,y-.38,z-.02],.023,.017,C.ember);
 }
 g.finish();
}
function bridge(group,lite,span){
 const g=batch(group),zmin=-span*.5,zmax=span*.5;
 const n=max(8,Math.ceil(span/(lite?1.10:.62))),step=span/n;
 for(let i=0;i<n;i++){
  const z=zmin+(i+.5)*step,wid=2.5-(i%6===1?.058:0);
  g.box(0,5.27,z,wid,.13,step-.025,w(i,[C.wood,C.fig,C.bark,C.fig,C.wood]));
  if(i%3===0){
   for(const s of [-1,1])g.roundBand(s*1.035,5.40,z,.036,.036,.021,C.bronze,4,true);
  }
 }
 for(const s of [-1,1]){
  const x=s*1.205,pp=lite?4:6;
  const posts=Array.from({length:pp},(_,j)=>max(zmin+.12,min(zmax-.12,zmin+j*span/(pp-1))));
  for(const z of posts){
   g.box(x,4.95,z,.16,1.28,.19,C.bark);
   g.box(x,6.18,z,.21,.091,.227,C.wood);
   g.box(x,5.78,z,.125,.13,.22,C.brass);
   if(!lite)g.beam([x,5.15,z-.23],[x,5.42,z+.19],.040,.054,C.fig);
  }
  const cords=Array.from({length:pp*2-1},(_,i)=>{
   const k=i/(pp*2-2),z=zmin+.09+k*(span-.18),h=6.23-.33*sin(k*PI)**1.3;
   return [x,h,z,.036];});
  g.tube(cords,4,C.wood,{twist:0,caps:true});
  g.tube([[s*.89,5.17,zmin,.094],[s*.89,5.05,zmin+span*.295,.09],
   [s*.89,4.97,0,.08],[s*.89,5.05,zmax-span*.295,.09],[s*.89,5.17,zmax,.094]],5,C.bark,{caps:true});
 }
 for(const [s,z] of [[1,zmin+.36],[-1,zmax-.36]]){
  g.beam([s*1.201,6.33,z],[s*.81,6.34,z+.07],.033,.032,C.brass);
  g.beam([s*.81,6.06,z+.07],[s*.81,6.34,z+.07],.022,.018,C.brass);
  g.lantern(s*.81,5.66,z+.07,.135,.39,true,lite?5:6);
 }
 g.finish();
}

function well(group,lite){
 const g=batch(group);
 const n=lite?9:15;
 // The visible water is a dark raised polygon at the same datum as terrain.
 // No depth trick that depends on an alpha shader in the software path.
 g.roundBand(0,.008,0,2.18,2.18,.033,0x0e2024,n,true);
 g.ring(0,.023,0,2.80,.67,.18,C.deep,0,TAU,n);
 for(let i=0;i<n;i++){
  const a=i*TAU/n+.016,b=(i+1)*TAU/n-.019;
  const shade=w(i,[C.jade,C.stone,C.slate,C.algae,C.high,C.moss]);
  const r=2.605+.115*sin(61*i),h=.617-.102*sin(3.2*i);
  g.ring(0,.192,0,r,.49,h,shade,a,b,1);
  g.ring(0,.180+h,0,r+.115,.563,.17,shade,a-.005,b+.004,1);
  if(i%3===0)g.ring(0,.368,0,r+.014,.036,0,C.blue,a+.15,b+.04,1);
 }
 // Steps ease around the front-right wall. The dark center always remains dark.
 const stair=lite?7:10;
 for(let i=0;i<stair;i++){
  const a=.07+i*.198,b=a+.214;g.ring(0,.042,0,2.15,.65,.29+.074*i,C.stone,a,b,1);
 }
 const water=(i,r,y=.046)=>polar(0,y,0,r,i);
 for(let i=0;i<(lite?5:9);i++){
  const a=i*TAU/9,b=a+.28;g.quad(water(a,1.24),water(b,1.24),water(b,1.30),water(a,1.283),i%3?C.jade:C.blue);
 }
 // Oxidized windlass and twin ropes drop into the black water.
 for(const s of [-1,1]){
  const x=s*1.69,z=-1.12;
  g.box(x,.66,z,.44,.32,.54,C.stone);
  g.beam([x,.97,z],[x*.93,3.37,z-.045],.157,.16,C.bark);
  g.beam([x,1.19,z],[x*.94,2.43,z+.57],.106,.117,C.wood);
  g.box(x,2.78,z,.37,.15,.39,C.brass);
 }
 g.beam([-1.85,3.40,-1.17],[1.85,3.40,-1.17],.145,.169,C.wood);
 g.beam([-1.54,2.98,-1.185],[1.58,2.98,-1.185],.097,.093,C.brass);
 for(const x of [-.17,.18]){
  g.beam([x,2.94,-1.08],[x,.14,-.36],.033,.033,C.bronze);
  g.beam([x-.01,3.39,-.978],[x-.01,2.95,-1.084],.061,.039,C.brass);
 }
 g.beam([1.53,2.98,-1.18],[1.78,2.72,-1.185],.054,.052,C.wood);
 g.beam([1.78,2.72,-1.185],[2.08,2.72,-1.10],.057,.049,C.brass);
 // Distinct pair of small threshold markers, not repeated lamppost clutter.
 for(const s of [-1,1]){
  const a=PI*.5+s*.46;
  const [x,,z]=polar(0,0,0,2.69,a);
  g.box(x,.034,z,.37,.40,.30,C.moss,s*.34);
  const c=s<0?C.ice:C.warm;
  g.roundBand(x,.431,z,.12,.062,.17,c,5,true,true);
 }
 g.finish();
}

function forgeRoof(g,lite){
 const n=lite?6:11,rows=lite?[0,.54,1]:[0,.33,.66,1];
 function p(s,u,v,offset=0){
  const t=abs(u),curl=.31*t**5;
  return [u*(2.69+.40*v),3.52+1.27*(1-v)**2+curl*(.72+.28*v)+offset,s*(.024+1.98*v)];
 }
 const col=[0x243838,0x314541,0x32473e,0x394b43,0x36423a];
 for(const side of [-1,1]){
  for(let i=0;i<n;i++){
   const a=-1+2*i/n,b=-1+2*(i+1)/n;
   for(let j=1;j<rows.length;j++){
    const u=rows[j-1],v=rows[j];
    g.quad(p(side,a,u),p(side,b,u),p(side,b,v),p(side,a,v),w(i+j*2,col));
    if(!lite&&i%2===1)g.quad(p(side,a,u,.014),p(side,a+.016,u,.014),p(side,a+.018,v,.014),p(side,a,v,.014),C.fig);
   }
   g.quad(p(side,a,1),p(side,b,1),p(side,b,1,-.075),p(side,a,1,-.075),C.wood);
   g.quad(p(side,a,1,-.075),p(side,b,1,-.075),p(side,b,0,-1.28),p(side,a,0,-1.28),C.black);
  }
  for(const e of [-1,1]){
   const bottom=t=>p(side,e,t,-(1.282*(1-t)**2+.075));
   for(let j=1;j<rows.length;j++){
    const a=rows[j-1],b=rows[j];
    g.quad(p(side,e,a),p(side,e,b),bottom(b),bottom(a),j%2?C.black:C.bark);
   }
   const c=p(side,e,1);
   g.tri(c,[c[0]+e*.154,c[1]+.13,c[2]-side*.16],[c[0]+e*.182,c[1]+.328,c[2]-side*.11],C.brass);
  }
 }
 g.beam([-2.691,4.88,0],[2.690,4.88,0],.133,.098,C.wood);
}
function forge(group,lite){
 const g=batch(group);
 g.box(0,0,-.22,5.6,.145,3.77,C.black);
 for(const s of [-1,1]){
  for(const [j,z] of [[0,1.19],[1,-1.36]]){
   const x=s*2.388;
   g.box(x,.14,z,.75,.36,.72,C.slate);
   g.box(x,.5,z,.59,.19,.59,C.stone);
   g.tube([[x,.69,z,.260],[x+s*.013,2.13,z-.06,.238],[x+s*.02,3.65,z-.05,.258]],lite?5:7,C.bark,{caps:true,bark:true,twist:0});
   g.roundBand(x,2.73,z-.04,.257,.264,.129,C.reed,lite?5:7,false);
   g.beam([x,2.61,z],[x*.75,3.37,z-j*.16],.081,.094,C.wood);
   if(j===0){
    g.lozenge(x,1.69,z+.244,.087,.213,C.amber);
    g.lozenge(x,1.69,z+.252,.040,.108,C.warm,true);
   }
  }
  g.beam([s*2.40,3.34,-1.77],[s*2.40,3.34,1.58],.141,.146,C.fig);
  g.box(s*2.40,2.86,-.03,.26,.19,2.40,C.bark);
  if(!lite){
   for(let i=0;i<5;i++)
    g.beam([s*(2.41-.013*(i%2)),1.4+i*.22,-1.40],[s*2.44,1.4+i*.22,.11],.047,.055,w(i,[C.bark,C.wood,C.moss]));
  }
 }
 g.beam([-2.77,3.37,1.24],[2.77,3.37,1.24],.132,.148,C.wood);
 g.beam([-2.76,3.40,-1.38],[2.76,3.40,-1.38],.143,.137,C.bark);
 // Split bamboo under the dark lacquer, accenting the eave at the front.
 for(const x of [-1.87,1.87]){
  g.tube([[x,3.44,1.94,.053],[x,3.56,1.37,.056],[x,3.62,1.15,.049]],
   4,C.bamboo,{caps:true,twist:0});
 }
 forgeRoof(g,lite);
 // Material and silhouette separate coal hearth, chimney and working anvil.
 const fx=.95,fz=-.71;
 g.box(fx,.145,fz,1.79,.32,1.28,C.forge);
 g.box(fx,.465,fz,1.66,.29,1.23,C.slate);
 for(const s of [-1,1]){
  g.box(fx+s*.59,.751,fz,.45,.76,1.10,C.forge);
  g.box(fx+s*.59,.752,fz+.565,.47,.12,.192,C.ash);
 }
 g.box(fx,1.44,fz,1.65,.28,1.12,C.forge);
 g.box(fx,1.72,fz,1.19,.78,.92,C.slate);
 g.box(fx,2.50,fz,.63,1.70,.61,C.black);
 g.box(fx,4.13,fz,.69,.22,.65,C.slate);
 g.box(fx,4.322,fz,.59,.97,.61,C.black);
 g.box(fx,5.28,fz,.76,.19,.72,C.slate);
 g.box(fx,1.69,fz+.452,.67,.19,.026,C.forge);
 g.box(fx,.80,fz-.36,.87,.66,.16,C.black);
 for(let j=0;j<(lite?7:12);j++){
  const a=j*TAU/6,r=j<6?.26:.14,x=fx+r*cos(a),z=fz+r*sin(a);
  g.roundBand(x,.784,z,.095,.054,.062+.061*abs(sin(j*31)),w(j,[C.ember,C.amber,C.coal]),5,true,j%3!==2);
 }
 for(let j=0;j<3;j++){
  const x=fx-.19+j*.176,z=fz+.12-.061*(j%2),h=[.36,.33,.23][j],
   a=[x-.093,.825,z],b=[x+.099,.827,z+.022],c=[x+.018,.83+h,z-.035],d=[x,.961,z+.092];
  g.tri(a,b,c,C.ember,true);g.tri(a,d,c,C.warm,true);g.tri(b,c,d,C.amber,true);
 }
 const ax=-.70,az=.35;
 g.roundBand(ax,.144,az,.49,.45,.595,C.wood,lite?7:9,true);
 g.roundBand(ax,.49,az,.48,.47,.062,C.brass,lite?6:9,false);
 g.box(ax,.73,az,.46,.15,.45,C.black);
 g.box(ax,.875,az,.36,.178,.26,C.forge);
 g.box(ax,1.05,az,.86,.123,.38,C.slate);
 g.tri([ax-.48,1.173,az+.182],[ax-.97,1.151,az],[ax-.49,1.052,az+.127],C.ash);
 g.quad([ax-.43,1.173,az+.18],[ax-.43,1.173,az-.181],[ax-.97,1.151,az],[ax-.76,1.107,az+.04],C.ash);
 g.tri([ax-.43,1.05,az-.14],[ax-.97,1.151,az],[ax-.43,1.173,az-.182],C.black);
 g.beam([ax+.11,1.195,az-.03],[ax+.30,1.195,az+.21],.036,.036,C.wood);
 g.beam([ax+.283,1.27,az+.16],[ax+.42,1.27,az+.04],.071,.047,C.stone);
 // One square placard and a single live lantern establish the front-facing cue.
 g.box(-.04,2.96,1.47,1.41,.43,.122,C.black);
 for(let i=-1;i<=1;i++)g.lozenge(i*.32,3.18-i*.006,1.538,.077,.105,i?C.bronze:C.ember,true,i*.01);
 g.beam([1.94,3.41,1.44],[1.94,3.09,1.53],.024,.022,C.brass);
 g.lantern(1.94,2.62,1.53,.178,.45,true,lite?5:7);
 g.finish();
}
function tree(group,lite){
 const g=batch(group),routeBits=[];
 const trunk=[[0,.02,0,.71],[-.35,1.12,.21,.54],[-.47,2.39,-.07,.48],[-.25,3.58,-.22,.39],
   [.25,4.51,-.28,.34],[.41,5.32,-.36,.255],[.14,6.34,-.20,.19],[.34,7.26,-.40,.071],[-.11,7.82,-.34,.018]];
 g.tube(trunk,lite?5:7,C.jade,{bark:true,caps:true,twist:.19});
 const trunkRope=[[.47,.08,.57,.128],[.145,1.01,.65,.135],[-.80,1.91,.25,.139],[-.04,2.64,-.44,.12],
   [-.04,3.33,.126,.103],[.41,4.07,.159,.074],[.52,4.82,-.28,.048]];
 g.tube(trunkRope,lite?4:5,C.moss,{bark:true,caps:true,twist:-.17});
 const roots=lite?4:6;
 for(let i=0;i<roots;i++){
  const a=i*TAU/roots+.23,p=(r,y,d)=>[r*cos(a+d),y,r*sin(a+d)];
  const shape=[[...p(2.13,.043,.21),.109],[...p(1.62,.26,-.05),.202],[...p(.95,.43,.15),.246],[...p(.55,1.01,.33),.286]];
  g.tube(shape,lite?4:5,C.bark,{bark:true,caps:true,twist:.24});
 }
 for(const s of [-1,1]){
  const colors=s<0?[C.glow,C.ice]:[C.amber,C.warm];
  const path1=[[.02,3.56,-.16,.35],[s*1.08,4.31,.42,.235],[s*1.80,4.83,.698,.173],
   [s*2.57,4.79,.84,.102],[s*3.08,5.14,1.06,.019]];
  const path2=[[.30,5.17,-.38,.31],[s*.87,5.84,-.60,.219],[s*1.66,6.75,-.88,.18],
   [s*2.42,7.22,-1.04,.082],[s*2.92,7.49,-.86,.019]];
  g.tube(path1,lite?4:6,C.bark,{bark:true,caps:true,twist:.17});
  g.tube(path2,lite?4:5,C.jade,{bark:true,caps:true,twist:.19});
  const active=new T.Group();active.name=s<0?'Chuông mở lối tây':'Chuông mở lối đông';group.add(active);
  const on=batch(active);
  const front=[[s*1.49,3.54,.72,.245,.58,4.77],[s*2.43,3.97,.87,.267,.51,4.86],[s*2.66,6.52,-.94,.251,.55,7.35]];
  for(const [j,[x,y,z,r,h,hang]] of front.entries()){
   g.beam([x,y+h-.08,z],[x+s*.07,hang,z-.01],.019,.024,C.brass);
   g.lantern(x,y,z,r,h,false,lite?5:7);
   on.roundBand(x,y+h*.30,z,r*.806,r*.711,h*.185,colors[0],lite?5:7,false,true);
   on.roundBand(x,y-.08,z,r*.123,r*.098,.133,colors[1],5,true,true);
   if(!lite){
    on.lozenge(x,y+h*.35,z+r*.80,r*.117,h*.16,colors[1],true);
    on.lozenge(x,y+h*.35,z-r*.80,r*.117,h*.16,colors[1],true);
   }
  }
  for(const [j,[x,y,z,a,v]] of [[0,[2.75,5.17,1.07,.33,.49]],[1,[2.74,7.46,-.88,.34,.54]],[2,[1.84,6.62,-.88,2.1,.74]],
   [3,[.45,7.49,-.45,.5,.63]],[4,[1.82,4.99,.65,-2.1,.54]],[5,[1.29,5.91,-.74,-.56,.51]]]){
   if(lite&&j>3)continue;
   leaves(g,s*x,y,z,s>0?a:PI-a,v,j+(s>0?8:2),lite,true);
  }
  // Raised route plaques lean outward so lamps can be read near the floor.
  const x=s*1.24;
  g.box(x,.025,1.22,.46,.57,.36,C.deep,-s*.39);
  g.box(x,.59,1.22,.53,.112,.41,C.slate,-s*.39);
  g.lozenge(x,.402,1.414,.132,.127,C.brass);
  on.lozenge(x,.402,1.425,.084,.081,colors[1],true);
  g.floorArrow(s,s*1.73,1.46,.083,C.moss,true);
  on.floorArrow(s,s*1.79,1.46,.086,colors[1],lite);
  on.finish();routeBits.push(active);
 }
 // One white clapper rings between the two colored branches.
 g.beam([.14,4.02,.58],[.15,5.19,-.11],.024,.023,C.brass);
 g.lantern(.14,3.81,.58,.28,.58,true,lite?5:7);
 g.finish();
 return {west:routeBits[0],east:routeBits[1]};
}
const routeStates=new WeakMap();
/** Active path markings on the spectral tree; no gameplay side effects. */
export function setChuongState(group,{active,left,right}={}){
 const bits=routeStates.get(group);if(!bits)return group;
 if(left!==undefined||active!==undefined)bits.west.visible=Boolean(left??active);
 if(right!==undefined||active!==undefined)bits.east.visible=Boolean(right??active);
 return group;
}
export function decorateChuong(kind,{quality='full',span=13,active=false,left,right}={}){
 const group=new T.Group(),lite=quality==='lite';
 group.name='Rừng Chuông Mù · '+kind;
 switch(kind){
 case 'canopy': canopy(group,lite);break;
 case 'bridge': bridge(group,lite,Number.isFinite(span)?clamp(span,4,25):13);break;
 case 'well': well(group,lite);break;
 case 'forge': forge(group,lite);break;
 case 'tree': routeStates.set(group,tree(group,lite));break;
 default: throw new RangeError('Unknown bell-forest landmark: '+kind);
 }
 return setChuongState(group,{active,left,right});
}
