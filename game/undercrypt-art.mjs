// Original level art for the submerged chapter of VNBot: Kỷ Nguyên Tàn Nguyệt.
// All detail is geometry/vertex color. No network fetches, shaders, or textures.
// Landmarks face +Z and sit on y=0. Low mode is also the Canvas3D profile.
import * as T from './three.mjs';

const tau=Math.PI*2,{sin,cos,min,max,pow,abs}=Math;
const C={
 silt:0x24323a,deep:0x192e37,moss:0x335251,blue:0x36636c,
 stone:0x4e6c72,light:0x678185,wet:0x41838b,white:0xd5e4d3,
 copper:0x785a42,bronze:0xb48650,gold:0xf0bc74,petal:0xb86079,
 shell:0xe1b2a0,rubin:0xffacc7,ice:0xa0f9e2,glint:0x62cabb,
 pool:0x246174,foam:0x5cadb1,ivory:0xf3dfb9,
};
const tint=[C.moss,C.deep,C.silt,C.stone,C.stone,C.light,C.blue];
const shadeCache=new Map();
const tone=(c,i,increase)=> {
 if(!shadeCache.has(c))shadeCache.set(c,new T.Color(c));
 return shadeCache.get(c).clone().multiplyScalar(max(.45,increase+((i*43+21)%23-11)/65));
};
const vec=(p,off,cosA,sinA)=>[off[0]+p[0]*cosA-p[2]*sinA,off[1]+p[1],off[2]+p[0]*sinA+p[2]*cosA];
const angular=(θ,cx,y,cz,r)=>[cx+cos(θ)*r,y,cz+sin(θ)*r];
const arcP=(θ,cx,cy,z,r)=>[cx+cos(θ)*r,cy+sin(θ)*r,z];
const pick=(n,seq)=>seq[(n%seq.length+seq.length)%seq.length];

let solid,light;
const materials=()=>[solid??=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.83,metalness:.1}),
  light??=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,toneMapped:false})];
function sculpt(host){
 const buckets=[{p:[],c:[]},{p:[],c:[]}];
 function tri(a,b,c,col,lit=false){
  const [ux,uy,uz]=b.map((v,j)=>v-a[j]),[vx,vy,vz]=c.map((v,j)=>v-a[j]);
  const areaSq=(uy*vz-uz*vy)**2+(uz*vx-ux*vz)**2+(ux*vy-uy*vx)**2;
  if (areaSq<1e-13)return;
  const d=buckets[lit?1:0];
  if(typeof col==='number'){
   if(!shadeCache.has(col))shadeCache.set(col,new T.Color(col));
   col=shadeCache.get(col);
  }
  d.p.push(...a,...b,...c);d.c.push(col.r,col.g,col.b,col.r,col.g,col.b,col.r,col.g,col.b);
 }
 function quad(a,b,c,d,col,lit=false){tri(a,b,c,col,lit);tri(a,c,d,col,lit)}
 function plate(cx,cy,z,r,w,hue,n,a=0,b=tau,depth=0,lit=false){
  const rings=(i,inner,back)=>arcP(a+(b-a)*i/n,cx,cy,back?z-depth:z,inner?r-w:r);
  for(let i=0;i<n;i++){
   const p=rings(i,false,false),q=rings(i+1,false,false),s=rings(i+1,true,false),t=rings(i,true,false);
   quad(p,q,s,t,hue,lit);
   if(depth>0){
    const u=rings(i,false,true),v=rings(i+1,false,true),x=rings(i+1,true,true),y=rings(i,true,true);
    quad(u,y,x,v,hue,lit);quad(p,u,v,q,hue,lit);quad(t,s,x,y,hue,lit);
    if(i===0&&b-a<tau-.001)quad(t,y,u,p,hue,lit);
    if(i===n-1&&b-a<tau-.001)quad(s,q,v,x,hue,lit);
   }
  }
 }
 function band(cx,cy,cz,lo,hi,h,col,n=8,endcaps=false,twist=0,dx=0,dz=0,glow=false){
  const p=(i,b)=>angular((i+.5)*tau/n+(b?twist:0),cx+(b?dx:0),cy+(b?h:0),cz+(b?dz:0),b?hi:lo);
  for(let i=0;i<n;i++){
   const a=p(i,false),b=p(i+1,false),c=p(i+1,true),d=p(i,true);
   quad(a,d,c,b,tone(col,i,1),glow);
   if(endcaps){
    tri(a,b,[cx,cy,cz],tone(col,i,.8),glow);
    tri(c,d,[cx+dx,cy+h,cz+dz],tone(col,i,1.03),glow);
   }
  }
 }
 function prism(x,y,z,w,h,d,c,turn=0,bevel=.075){
  const bx=w*.5,bz=d*.5,cut=min(bx*.48,bz*.48,bevel);
  const pts=cut>0?[[-bx+cut,-bz],[bx-cut,-bz],[bx,-bz+cut],[bx,bz-cut],[bx-cut,bz],[-bx+cut,bz],[-bx,bz-cut],[-bx,-bz+cut]]:
   [[-bx,-bz],[bx,-bz],[bx,bz],[-bx,bz]];
  const off=[x,y,z],cs=cos(turn),sn=sin(turn);
  const p=(i,hi)=>vec([pts[i%pts.length][0],hi?h:0,pts[i%pts.length][1]],off,cs,sn);
  for(let i=0;i<pts.length;i++){
   const a=p(i,false),b=p(i+1,false),e=p(i+1,true),f=p(i,true);
   quad(a,f,e,b,tone(c,i,i%2?.86:1.02));
   if(i>0&&i+1<pts.length){
    tri(p(0,true),e,f,tone(c,i,1.14));
    tri(p(0,false),a,b,tone(c,i,.78));
   }
  }
 }
 function chip(cX,cY,cZ,w,h,d,c,f=0){
  // Eight asymmetric points, joined to an angled cap and a solid buried base.
  const θ=f*.57,n=6;const p=(i,up)=>{
   const angle=i*tau/n+θ,q=.86+.15*sin(i*76+f);
   return [cX+cos(angle)*w*q*(up?.57:1)+(up?.22*w:0),
    cY+(up?h*(.76+.24*cos(angle+.5)):0),cZ+sin(angle)*d*q*(up?.67:1)];
  };
  for(let i=0;i<n;i++){
   quad(p(i,false),p(i,true),p(i+1,true),p(i+1,false),tone(c,i,.94));
   const cap=[cX+.17*w,cY+h*.91,cZ+.24*d];
   tri(p(i+1,true),p(i,true),cap,tone(c,i,1.14));
  }
 }
 function ray(a,b,w,c,lit=false){
  // Etched short tapered stroke in the X/Y plane, held slightly above the face.
  const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);if(l<.001)return;
  const ux=-dy/l*w,uy=dx/l*w;
  quad([a[0]+ux,a[1]+uy,a[2]],[a[0]-ux,a[1]-uy,a[2]],
       [b[0]-ux*.69,b[1]-uy*.69,b[2]],[b[0]+ux*.69,b[1]+uy*.69,b[2]],c,lit);
 }
 function shard(x,y,z,w,h,d,c,glow=false,rot=0){
  const a=[x-w*.12,y,z],b=[x+.22*w,y+h,z+.17*d];
  for(let i=0;i<5;i++){
   const θ=i*tau/5+rot,φ=(i+1)*tau/5+rot,v=[x+cos(θ)*w,y+.41*h,z+sin(θ)*d],u=[x+cos(φ)*w,y+.41*h,z+sin(φ)*d];
   tri(a,v,u,tone(c,i,.88),glow);tri(v,b,u,tone(c,i,1.05),glow);
  }
 }
 function finish(){
  for (const [i,d] of buckets.entries()){
   if(!d.p.length)continue;
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(d.p,3));
   g.setAttribute('color',new T.Float32BufferAttribute(d.c,3));
   g.computeVertexNormals();g.computeBoundingSphere();
   const o=new T.Mesh(g,materials()[i]);o.matrixAutoUpdate=false;
   o.name=i?'Inlaid path marks':'Carved stone and bronze';host.add(o);
  }
 }
 return {tri,quad,plate,band,prism,chip,ray,shard,finish};
}

function moon(g,x,y,z,r,full,lite,primary=true){
 if(full){
  g.plate(x,y,z,r,r*.21,primary?C.gold:C.shell,lite?10:17,0,tau,0,true);
  g.plate(x,y,z-.013,r*.68,r*.07,C.foam,lite?9:16);
  const d=r*.42;
  g.quad([x-d,y,z+.018],[x,y+d,z+.018],[x+d,y,z+.018],[x,y-d,z+.018],C.ivory,true);
 }else{
  // Strip cut by a shifted crescent instead of painting a black disk.
  const start=.48,end=tau-.48,n=lite?9:18;
  for(let i=0;i<n;i++){
   const a=start+(end-start)*i/n,b=start+(end-start)*(i+1)/n;
   const p=arcP(a,x,y,z,r),q=arcP(b,x,y,z,r);
   const inset=r*(.05+.31*pow(-min(0,cos((a+b)*.5)),.62));
   const pp=arcP(a,x,y,z,r-inset),qq=arcP(b,x,y,z,r-inset);
   g.quad(p,q,qq,pp,primary?C.ice:C.rubin,true);
  }
 }
}
function stamp(g,x,y,z,w,h,col,lit=false){
 g.quad([x-w,y,z],[x,y+h,z],[x+w,y,z],[x,y-h,z],col,lit);
}
function lotus(g,x,y,z,s,kind=0,lite=false){
 const colors=kind?[C.rubin,C.petal,C.shell]:[C.ice,C.wet,C.foam];
 const N=lite?6:9;
 for(let i=0;i<N;i++){
  const a=i*tau/N;
  const p=(r,h,w)=>[x+r*sin(a)*s+w*cos(a)*s,y+h*s,z+r*cos(a)*s-w*sin(a)*s];
  const b=p(.08,0,0),l=p(.56,.38,-.23),r=p(.56,.40,.23),u=p(.92,i%2?.83:.60,0),m=p(.67,.43,0);
  g.quad(b,l,m,r,colors[1]);g.tri(l,u,m,colors[0]);g.tri(m,u,r,colors[2]);
 }
 g.band(x,y+.09*s,z,.24*s,.16*s,.31*s,C.bronze,6,true);
}
function coral(g,x,y,z,s,i,lite){
 const n=lite?3:5;
 for(let j=0;j<n;j++){
  const a=tau*j/n,sx=x+.19*s*cos(a),sz=z+.19*s*sin(a),h=(.5+.36*sin(42*j+7*i))*s;
  g.band(sx,y,sz,.075*s,.045*s,h,pick(i+j,[C.moss,C.wet,C.blue]),4,false,0,.25*s*cos(a),.25*s*sin(a));
  if(j%2===0)g.shard(sx+.19*s*cos(a),y+h*.85,sz+.19*s*sin(a),.084*s,.21*s,.07*s,C.foam,false,a);
 }
}
function paving(g,lite,r,cZ=0,feature=false){
 const rings=lite?8:14;
 g.band(0,0,cZ,r,r*.965,.15,C.deep,rings,true);
 g.band(0,.15,cZ,r*.965,r*.944,.12,C.moss,rings,true);
 if(feature){
  const p=(a,q,y=.276)=>angular(a,0,y,cZ,q);
  const parts=lite?10:18;
  for(let i=0;i<parts;i++){
   const a=i*tau/parts+.022,b=(i+1)*tau/parts-.025;
   g.quad(p(a,r*.945),p(a,r*.80),p(b,r*.80),p(b,r*.945),pick(i,[C.silt,C.blue,C.stone,C.moss]));
   if(i%3===1)g.quad(p(a,r*.757,.278),p(a,r*.731,.278),p(b,r*.731,.278),p(b,r*.757,.278),C.foam);
  }
 }
}

function interruptedArch(g,lite){
 const N=lite?9:15,r=2.72,inner=2.05,y=2.32,z=.55,d=1.20;
 for(let i=0;i<N;i++){
  const a=i*Math.PI/N,b=(i+1)*Math.PI/N;
  const loss=i%6===2?.14:.058,w=(i===3||i===11)?r+.11:r;
  g.plate(0,y,z,w,w-inner,pick(i+2,tint),1,a+.018,b-.018,d);
  g.plate(0,y,z+.026,inner+.09,.066,i%4===2?C.moss:C.light,1,a+.012,b-.012);
  g.plate(0,y,z+.037,w-.06,loss,i%5===4?C.gold:C.moss,1,a+.019,b-.019);
 }
 for(let s of [-1,1]){
  const r=2.445,x=s*r;
  g.prism(x,0,-.04,1.34,.30,1.85,C.deep);
  g.prism(x,.30,-.04,1.21,.30,1.57,C.blue);
  g.prism(x,.60,-.04,.99,1.18,1.30,C.stone);
  g.prism(x,1.78,-.04,1.16,.49,1.43,C.moss);
  for(let j=0;j<3;j++){
   const y=.81+j*.29,z=.68;
   g.ray([x-.30,y,z],[x-.09,y+.012,z],.022,C.silt);
   g.ray([x+.26,y+.016,z],[x+.04,y-.007,z],.025,C.deep);
  }
  // Lime left by receding water, same measured level on both gate posts.
  for(const side of [-1,1]){
   const z=side>0?.616:-.696;
   g.ray([x-.395,.991,z],[x+.415,1.001,z],.025,C.foam);
   g.ray([x-.241,1.062,z],[x+.335,1.067,z],.014,C.wet);
  }
  for(const z of [.685,-.715]){
   stamp(g,x,1.54,z,.203,.278,C.silt);
   stamp(g,x,1.54,z+Math.sign(z)*.016,.101,.146,C.wet,true);
  }
  const m=s*(2.95-(lite?0:.08));
  g.chip(m,.025,-1.07,.36,.29,.31,C.stone,s+2);
  g.chip(s*3.13,.03,.95,.26,.48,.42,C.deep,s+4);
  if(!lite)coral(g,s*2.98,.10,-.11,.68,s+4,lite);
 }
 // Flared top of the crest and the small two-moon processional seal.
 g.prism(0,4.94,-.06,1.02,.22,1.18,C.deep);
 g.prism(0,5.16,-.04,1.39,.36,1.28,C.stone);
 g.prism(0,5.52,-.30,.80,.31,.71,C.blue);
 g.prism(0,5.83,-.367,.48,.18,.52,C.light);
 g.shard(0,6.01,-.36,.16,.27,.14,C.ice,true);
 for(const s of [-1,1]){
  const z=s>0?.622:-.712;
  moon(g,s*.29,5.35,z,.139,s<0,lite);
  stamp(g,s*.56,5.34,z,.044,.083,C.ivory,false);
 }
 // Old wet treads come ashore subtly rather than floating above the path.
 for(let j=0;j<4;j++){
  const r=1.64-j*.07;
  g.prism(0,0,2.36-j*.44,r*2,.054+j*.021,.54,C.blue);
  g.quad([-r+.09,.059+j*.022,2.51-j*.44],[r-.12,.059+j*.022,2.51-j*.44],
   [r-.15,.056+j*.022,2.57-j*.44],[-r+.11,.056+j*.022,2.57-j*.44],j%2?C.foam:C.wet);
 }
}
function entrance(group,lite){
 const body=new T.Group();body.name='Rising stonework';group.add(body);
 const g=sculpt(body);interruptedArch(g,lite);g.finish();
 const sealed=new T.Group(),lo=sculpt(sealed),opened=new T.Group(),hi=sculpt(opened);
 sealed.name='Sluice threshold sealed';opened.name='Sluice threshold cleared';body.add(sealed,opened);
 // Seal is a visible gate, not a collision hypothesis. The level owns access.
 for(let j=0;j<5;j++){
  const x=j*.69-1.38,h=3.89-abs(x)*.48;
  lo.prism(x,.13,-.37,.66,h,.31,pick(j,[C.moss,C.deep,C.silt,C.blue]));
  for(let k=1;k<4;k++)lo.ray([x-.27,.52*k,-.204],[x+.23,.52*k+.04,-.204],.023,k===1?C.wet:C.deep);
 }
 lo.prism(0,1.06,-.165,2.07,.17,.42,C.bronze);
 lo.prism(0,2.16,-.165,2.76,.15,.39,C.copper);
 const z=.083;
 lo.plate(0,1.86,z-.005,.516,.513,C.silt,15,0,tau,.132);
 lo.plate(0,1.86,z,.51,.055,C.bronze,lite?10:17);
 moon(lo,-.225,1.87,z+.02,.168,true,lite);
 moon(lo,.225,1.87,z+.02,.181,false,lite);
 lo.plate(0,1.86,-.544,.43,.060,C.wet,10);
 lo.finish();
 // The open threshold is clear in 3D, signposted by emissive side strips.
 for(const s of [-1,1]){
  const x=s*2.04;
  hi.prism(x,.255,.53,.176,.14,.13,C.bronze);
  hi.ray([x,.45,.63],[x,2.26,.63],.035,C.ice,true);
  stamp(hi,x,2.32,.635,.083,.13,C.gold,true);
 }
 for(const [r,w,col] of [[2.15,.045,C.glint],[2.279,.026,C.bronze]])
  hi.plate(0,2.32,.611,r,w,col,lite?12:22,0,Math.PI,0,col===C.glint);
 for(let i=0;i<6;i++){
  const x=-1.43+i*.58,y=.075+i*.001;
  hi.quad([x,y,.096],[x+.09,y,-.061],[x+.175,y,.095],[x+.093,y,.22],C.ice,true);
 }
 hi.finish();
 return {closed:sealed,open:opened,body};
}

function bell(group,lite){
 const g=sculpt(group);paving(g,lite,2.92,.12,true);
 // Two buttresses carry a crossbeam left from the old stone bell chamber.
 for(const s of [-1,1]){
  const x=2.14*s;g.prism(x,.27,-.13,1.12,.38,1.67,C.deep);
  g.prism(x,.65,-.13,.86,1.93,1.19,C.stone);
  g.prism(x,2.58,-.13,.94,.21,1.29,C.moss,0,0);
  g.prism(x,2.79,-.13,.70,.93,.98,C.blue);
  g.prism(x,3.72,-.13,1.0,.34,1.17,C.stone);
  g.prism(x,4.06,-.13,.74,.20,.94,C.deep,0,0);
  g.prism(x,4.26,-.13,.92,.28,1.17,C.light);
  const y=1.51,z=.479;
  g.ray([x,y-.50,z],[x,y+.36,z],.037,C.deep);
  stamp(g,x,y-.32,z+.005,.12,.16,C.silt);
  stamp(g,x,y+.33,z+.006,.13,.22,C.gold,true);
  g.chip(s*2.40,.27,.82,.40,.31,.43,C.moss,s+3);
  if(!lite){
   coral(g,s*2.08,.27,-.95,.65,s+5,lite);
   g.chip(s*2.58,.27,.88,.23,.21,.31,C.deep,s+7);
  }
 }
 g.prism(0,3.93,-.12,4.60,.45,.65,C.deep);
 g.prism(0,4.38,-.12,5.39,.32,.81,C.blue);
 g.prism(0,4.70,-.14,3.91,.20,.67,C.light,0,0);
 for(const s of [-1,1]){
  g.shard(s*2.71,4.49,-.12,.191,.44,.26,C.gold);
  g.prism(s*1.63,4.39,-.12,.092,.25,.85,C.bronze,0,0);
  if(!lite)g.prism(s*1.78,4.40,-.12,.069,.24,.86,C.copper,0,0);
 }
 const bronzeDress=[[1.00,1.21,1.13,.19,C.copper],[1.19,1.15,.91,.42,C.bronze],
  [1.61,.91,.78,.54,C.moss],[2.15,.78,.73,.40,C.blue],[2.55,.73,.58,.32,C.copper],
  [2.87,.58,.38,.30,C.bronze],[3.17,.38,.20,.11,C.copper]];
 const n=lite?8:12;
 for(const [y,b,t,h,c] of bronzeDress)
  g.band(0,y,.23,b,t,h,c,n,b>=1.20||y>3.1);
 for(const [y,r,h,c] of [[1.02,1.245,.075,C.bronze],[1.56,.975,.08,C.copper],[2.19,.832,.071,C.gold],[2.55,.776,.059,C.bronze]])
  g.band(0,y,.23,r,r*.97,h,c,n,false);
 g.band(0,.76,.24,.195,.158,.28,C.ivory,6,true);
 g.band(0,1.02,.24,.066,.07,.37,C.copper,6,false);
 g.plate(0,3.57,.27,.34,.113,C.bronze,lite?8:12,0,tau,.18);
 for(let j=0;j<3;j++){
  const y=3.94+j*.16;g.plate(j%2?.027:0,y,j%2?-.03:.045,.105,.048,C.gold,lite?6:8,0,tau,.035);
 }
 const deco=lite?6:10;
 for(let k=0;k<deco;k++){
  const a=tau*k/deco,r=.795,z=.23+r*cos(a),x=r*sin(a);
  const p=(u,v)=>[x+u*cos(a),1.85+v,z-u*sin(a)];
  g.quad(p(0,-.14),p(.074,0),p(0,.145),p(-.074,0),k%4===0?C.ice:C.bronze,k%4===0);
 }
 g.finish();
}
function shelf(g,x,z,lite){
 g.band(x,1.16,z,.47,.53,.16,C.bronze,lite?6:10);
 g.band(x,1.32,z,.53,.54,.049,C.copper,lite?6:10,false);
 g.band(x,1.325,z,.49,.467,.030,C.deep,lite?6:10,true);
 for(let i=0;i<(lite?4:6);i++){
  const n=lite?4:6,k=i*tau/n+.2,r=.517;
  const ox=x+cos(k)*r,oz=z+sin(k)*r;
  g.shard(ox,1.34,oz,.046,.112,.046,C.foam,true,k);
 }
}
function altar(group,lite){
 const g=sculpt(group);
 paving(g,lite,2.55,-.18,true);
 g.prism(0,.26,.06,3.80,.31,1.98,C.deep);
 g.prism(0,.57,.06,3.31,.24,1.74,C.moss);
 g.prism(0,.81,.06,3.46,.35,1.91,C.stone);
 g.prism(0,1.16,-.83,2.61,.20,.41,C.bronze);
 const sx=1.030,z=.37,offerings={};
 for(const s of [-1,1]){
  shelf(g,s*sx,z,lite);
  const filled=new T.Group();filled.name=s<0?'Vật dâng bên trăng cũ':'Vật dâng bên trăng mới';group.add(filled);
  const f=sculpt(filled);
  f.band(s*sx,1.357,z,.23,.24,.114,s<0?C.gold:C.wet,7,true);
  lotus(f,s*sx,1.468,z,s<0?.33:.38,s<0?1:0,lite);
  f.shard(s*sx,1.58,z,.115,.52,.098,s<0?C.rubin:C.ice,true,s*.33);f.finish();
  offerings[s<0?'left':'right']=filled;
  g.prism(s*1.16,1.16,-.89,.92,1.36,.39,C.deep,s*-.035);
  g.prism(s*1.16,2.52,-.89,.82,.27,.40,C.stone,s*-.035);
  g.shard(s*1.14,2.79,-.88,.41,.54,.20,C.moss,false);
  g.quad([s*.73,1.51,-.68],[s*1.57,1.48,-.68],[s*1.50,2.54,-.68],[s*.82,2.51,-.68],s<0?C.copper:C.blue);
  moon(g,s*1.16,2.15,-.659,.31,s<0,lite);
  moon(g,s*1.16,2.15,-1.106,.26,s<0,lite);
  g.ray([s*1.16,1.80,-.65],[s*1.16,1.62,-.65],.020,C.gold);
 }
 // The cut marks intentionally read as symbols and route keys, not letters.
 g.plate(0,2.57,-.67,.47,.120,C.bronze,lite?9:15,0,tau,.25);
 g.shard(0,2.26,-.56,.124,.81,.083,C.ice,true);
 g.prism(0,1.16,-.88,.59,.94,.45,C.blue);
 g.prism(0,2.06,-.88,.65,.171,.49,C.gold);
 g.ray([-1.55,.92,1.026],[1.55,.92,1.026],.026,C.deep);
 for(const s of [-1,1]){
  stamp(g,.72*s,.921,1.034,.115,.094,s<0?C.rubin:C.ice,true);
  if(!lite)g.chip(s*1.85,.272,-.77,.25,.22,.31,C.blue,s+5);
 }
 g.finish();return offerings;
}

function inscriptions(group,lite,verse=3){
 const g=sculpt(group);
 const blocks=lite?5:8;
 g.prism(0,0,.01,5.72,.19,1.05,C.deep,0,.067);
 for(let i=0;i<blocks;i++){
  const w=5.69/blocks,xx=-2.845+(i+.5)*w;
  g.prism(xx,.19,0,w-.013,.21,1.05,pick(i,[C.deep,C.stone,C.moss,C.blue]),.02*sin(i*13),0);
  g.prism(xx,.40,0,w-.014,.24,.75,pick(i+1,[C.blue,C.moss,C.light]),0,0);
  const h=1.35+.46*sin(i*3.46)+.16*sin(i*4.6);
  g.prism(xx,.64,.013,w-.028,h,.59,pick(i+1,tint),.026*sin(i*3.24),.040);
 }
 // Relief panel over the uneven blocks: tide wheel between two moons.
 for(const s of [-1,1]){
  g.prism(s*1.38,.73,0,1.42,1.70,.64,C.deep,-s*.024,.126);
  g.prism(s*1.38,2.43,0,1.51,.18,.53,C.moss,-s*.024,0);
  g.prism(s*1.38,2.61,0,1.24,.19,.48,C.stone,-s*.024);
  g.prism(s*2.52,.60,-.03,.69,.80,.54,C.silt,0,0);
  g.prism(s*2.45,1.40,-.03,.74,.83,.58,C.stone,.04*s,.095);
  g.prism(s*2.42,2.23,-.03,.66,.35,.54,C.blue,.04*s,.084);
  for(const side of [-1,1]){
   const x=s*1.38,z=side*.353;
   g.plate(x,1.76,z,.56,.032,C.bronze,lite?9:16,0,tau,0);
   moon(g,x,1.76,z+side*.007,.43,s<0,lite);
   const n=lite?3:5;
   for(let i=0;i<n;i++){
    const p=s*(.94+.19*i),y=1.015+(i%2)*.06;
    stamp(g,p,y,z,.041,.066,C.foam);
   }
   g.ray([x-.47,2.29,z], [x+.45,2.29,z],.018,C.wet);
   g.ray([x-.62,.83,z],[x+.65,.83,z],.022,C.foam);
  }
 }
 g.prism(0,.62,0,1.45,1.63,.69,C.silt);
 g.prism(0,2.25,-.03,1.19,.21,.67,C.blue);
 g.prism(0,2.46,-.05,1.04,.32,.52,C.stone);
 g.prism(0,2.78,-.08,.65,.16,.43,C.moss);
 for(const side of [-1,1]){
  const z=side*.377;
  g.plate(0,1.77,z,.39,.050,C.gold,lite?8:14);
  g.plate(0,1.77,z+side*.008,.19,.058,C.wet,lite?8:14);
  for(let i=0;i<4;i++){
   const a=i*tau/4,x=cos(a)*.20,y=1.77+sin(a)*.20;
   g.ray([x,y,z],[cos(a)*.365,1.77+sin(a)*.365,z],.022,C.light);
  }
  g.ray([-.37,1.18,z],[.37,1.18,z],.022,C.bronze);
  // Bia I/II/III use one, two or three vertical tide marks on both faces.
  const marks=min(3,max(1,Math.round(verse)||3));
  for(let j=0;j<marks;j++){
   const x=(j-(marks-1)*.5)*.123;
   g.ray([x,1.1,z],[x,.92,z],.027,C.foam);
  }
 }
 for(let j=0;j<4;j++){
  const x=j*1.4-2.08,z=(j%2?.53:-.55);
  g.chip(x,.02,z,.21+.05*j,.12+.05*j,.18,C.blue,j+13);
  if(!lite&&j%2)coral(g,j*1.4-2.21,.04,.55,.33,j+4,lite);
 }
 g.finish();
}

function relic(group,lite){
 const g=sculpt(group),scale=lite?7:10;
 g.band(0,0,0,.86,.76,.14,C.blue,scale,true);
 g.band(0,.14,0,.76,.62,.15,C.deep,scale,true);
 g.band(0,.29,0,.62,.62,.095,C.copper,scale,true);
 g.band(0,.385,0,.62,.525,.066,C.gold,scale,true);
 g.band(0,.451,0,.525,.503,.08,C.silt,scale,true);
 for(let j=0;j<6;j++){
  const a=j*tau/6,r=.51;g.shard(r*cos(a),.48,r*sin(a),.075,.18,.063,C.wet,false,a);
 }
 // A lunar shard with a pierced metal cradle; thick enough to face the camera
 // from any direction but large enough to read against the floor.
 g.band(0,.53,0,.16,.105,.28,C.copper,8,true);
 g.band(0,.81,0,.108,.081,.64,C.bronze,6,false);
 g.band(0,1.45,0,.125,.170,.15,C.gold,6,true);
 for(const side of [-1,1]){
  g.plate(0,1.90,.122*side,.382,.116,C.bronze,lite?8:16,-.64,tau-.9,side>0?.21:0);
  moon(g,0,1.90,.136*side,.345,false,lite,true);
 }
 g.shard(0,1.69,0,.159,.56,.13,C.ice,true,Math.PI/8);
 if(!lite){
  for(let j=0;j<9;j++){
   const a=tau*j/9,c=.92+.014*sin(j*47),s=(j%4)/11;
   g.shard(c*cos(a),.39+s,c*sin(a),.019,.071,.014,C.ice,true,a);
  }
 }
 g.finish();
}
const displays=new WeakMap();

/** Mutates the artwork only; the expedition owns progression and collision. */
export function setUndercryptState(group,{open,left,right,rise}={}){
 const d=displays.get(group);if(!d)return group;
 if(d.closed&&open!==undefined){d.closed.visible=!open;d.open.visible=!!open;}
 if(d.body&&Number.isFinite(rise)){
  const t=min(1,max(0,rise));
  d.body.position.y=(t*t*(3-2*t)-1)*6.30;
  d.body.visible=t>.015;
 }
 if(d.left&&left!==undefined)d.left.visible=!!left;
 if(d.right&&right!==undefined)d.right.visible=!!right;
 return group;
}
/** Gallery pieces face +Z. Set quality to 'lite' for Canvas3D or small GPUs. */
export function decorateUndercrypt(kind,{quality='full',open=false,left=false,right=false,rise=1,verse=3}={}){
 const group=new T.Group(),lite=quality==='lite';
 group.name='Hậu Lăng · '+kind;
 switch(kind){
  case 'entrance': displays.set(group,entrance(group,lite));break;
  case 'bell': bell(group,lite);break;
  case 'altar': displays.set(group,altar(group,lite));break;
  case 'inscriptions': inscriptions(group,lite,verse);break;
  case 'relic': relic(group,lite);break;
  default: throw new RangeError('Unknown crypt landmark: '+kind);
 }
 return setUndercryptState(group,{open,left,right,rise});
}
