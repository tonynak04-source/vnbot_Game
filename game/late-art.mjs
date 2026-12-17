// Original authored set pieces for Thất Vực. Flat materials and vertex-color
// meshes work identically offline in Canvas3D and WebGL; no art downloads.
import * as T from './three.mjs';
const {PI,sin,cos,min,max,abs}=Math,TAU=PI*2;
const C={
 ink:0x161e29, black:0x25232c, slat:0x393741, ash:0x6a514a, coal:0x5e3431,
 lacquer:0x9a463c, verm:0xca6153, flint:0x58636c, tile:0x34505d,
 slate:0x527886, jade:0x597b78, moss:0x456457, bone:0xc4bc9b,
 brass:0x98744f,gold:0xd7b274,sun:0xfdd991,ember:0xff9269,
 frost:0xbdf9ed,glass:0x76afc7,aqua:0x537d97,cyan:0x92e7ff,
 lilac:0x9686bc,night:0x32314e,rose:0xeaa2bd,
};
const mat=[new T.MeshStandardMaterial({vertexColors:true,roughness:.82,metalness:.11,side:T.DoubleSide}),
 new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide})];
const colors=new Map(),color=c=>{if(!colors.has(c))colors.set(c,new T.Color(c));return colors.get(c);};
const shade=(c,j,k=1)=>color(c).clone().multiplyScalar(k*(.89+((j+91)*47%33)*.0078));
const V=(p)=>new T.Vector3(...p);
function paint(parent){
 const bucket=[{p:[],c:[]},{p:[],c:[]}];
 function tri(a,b,c,h,lit=false){
  const [ux,uy,uz]=b.map((v,j)=>v-a[j]),[vx,vy,vz]=c.map((v,j)=>v-a[j]);
  if((uy*vz-uz*vy)**2+(uz*vx-ux*vz)**2+(ux*vy-uy*vx)**2<1e-12)return;
  const d=bucket[lit?1:0],k=typeof h==='number'?color(h):h;
  d.p.push(...a,...b,...c);d.c.push(k.r,k.g,k.b,k.r,k.g,k.b,k.r,k.g,k.b);
 }
 const quad=(a,b,c,d,k,lit=false)=>{tri(a,b,c,k,lit);tri(a,c,d,k,lit);};
 function box(x,y,z,w,h,d,col,yaw=0){
  const a=cos(yaw),b=sin(yaw),p=(u,t,v)=>[x+u*a-v*b,y+t*h,z+u*b+v*a];
  const ring=[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]];
  for(let j=0;j<4;j++){
   const [u,v]=ring[j],[s,t]=ring[(j+1)%4];quad(p(u,0,v),p(u,1,v),p(s,1,t),p(s,0,t),shade(col,j));
  }
  quad(...[0,1,2,3].map(i=>p(ring[i][0],1,ring[i][1])),shade(col,3,1.11));
  quad(...[3,2,1,0].map(i=>p(ring[i][0],0,ring[i][1])),shade(col,2,.77));
 }
 function beam(a,b,w,h,c,lit=false){
  const A=V(a),B=V(b),d=B.clone().sub(A).normalize();
  const X=d.clone().cross(abs(d.z)>.83?new T.Vector3(0,1,0):new T.Vector3(0,0,1)).normalize();
  const Y=d.clone().cross(X).normalize(),Q=[[-w,-h],[w,-h],[w,h],[-w,h]];
  const P=(m,j)=>m.clone().addScaledVector(X,Q[j%4][0]).addScaledVector(Y,Q[j%4][1]).toArray();
  for(let j=0;j<4;j++)quad(P(A,j+1),P(A,j),P(B,j),P(B,j+1),shade(c,j),lit);
  quad(P(A,0),P(A,1),P(A,2),P(A,3),c,lit);quad(P(B,3),P(B,2),P(B,1),P(B,0),c,lit);
 }
 function ring(x,y,z,r,w,col,n=14,a=0,b=TAU,thick=0,lit=false,plane='xy'){
  const p=(j,inset,back)=>{
   const t=a+(b-a)*j/n,m=r-(inset?w:0),u=m*cos(t),v=m*sin(t),d=back?thick:0;
   return plane==='xz'?[x+u,y-d,z+v]:plane==='yz'?[x-d,y+v,z+u]:[x+u,y+v,z-d];
  };
  for(let j=0;j<n;j++){
   const A=p(j,0,0),B=p(j+1,0,0),E=p(j+1,1,0),F=p(j,1,0);quad(A,B,E,F,shade(col,j),lit);
   if(!thick)continue;
   const aa=p(j,0,1),bb=p(j+1,0,1),ee=p(j+1,1,1),ff=p(j,1,1);
   quad(aa,ff,ee,bb,shade(col,j,.8),lit);quad(A,aa,bb,B,shade(col,j,1.13),lit);quad(F,E,ee,ff,col,lit);
   if(j===0&&b-a<TAU)quad(F,ff,aa,A,col,lit);
   if(j===n-1&&b-a<TAU)quad(E,B,bb,ee,col,lit);
  }
 }
 function band(x,y,z,r,R,h,col,n=9,caps=false,lit=false){
  const p=(j,top)=>{const a=(j+.5)*TAU/n,v=top?R:r;return [x+v*cos(a),y+(top?h:0),z+v*sin(a)];};
  for(let i=0;i<n;i++){
   const a=p(i,0),b=p(i+1,0),d=p(i+1,1),c=p(i,1);
   quad(a,c,d,b,shade(col,i),lit);
   if(caps){tri(a,b,[x,y,z],col,lit);tri(d,c,[x,y+h,z],col,lit);}
  }
 }
 function rock(x,y,z,rx,h,rz,col,k=0){
  const n=6,p=(j,t)=>{
   const a=j*TAU/n+k*.90,m=.81+.17*sin(j*14.1+k);
   return [x+rx*m*cos(a)*(t?.49:1)+t*.24*rx,y+t*h*(.75+.21*cos(a)),z+rz*m*sin(a)*(t?.63:1)+t*.08];
  };
  for(let j=0;j<n;j++){
   quad(p(j,0),p(j+1,0),p(j+1,1),p(j,1),shade(col,j));tri(p(j,1),p(j+1,1),[x+rx*.17,y+h,z],shade(col,j,1.09));
  }
 }
 function jewel(x,y,z,r,h,col,lit=false){
  for(let j=0;j<5;j++){
   const a=j*TAU/5,b=(j+1)*TAU/5,p=[x+r*cos(a),y+h*.52,z+r*sin(a)],q=[x+r*cos(b),y+h*.52,z+r*sin(b)];
   tri([x,y,z],p,q,shade(col,j),lit);tri(p,[x-.10*r,y+h,z+.10*r],q,shade(col,j,1.09),lit);
  }
 }
 function stripe(x,y,z,w,h,c,lit=false){quad([x-w,y,z],[x,y+h,z],[x+w,y,z],[x,y-h,z],c,lit);}
 function finish(){
  for(const [i,d] of bucket.entries()){
   if(!d.p.length)continue;
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(d.p,3));g.setAttribute('color',new T.Float32BufferAttribute(d.c,3));
   g.computeVertexNormals();g.computeBoundingSphere();
   const o=new T.Mesh(g,mat[i]);o.matrixAutoUpdate=false;parent.add(o);
  }
 }
 return {tri,quad,box,beam,ring,band,rock,jewel,stripe,finish};
}
const pcol={ash:[C.black,C.slat,C.lacquer,C.verm],sky:[C.tile,C.slate,C.brass,C.gold],mirror:[0x273b57,0x37576b,C.jade,C.glass],void:[C.night,C.ink,C.brass,C.lilac]};
function roof(g,x,y,z,w,d,h,c,lite,{damage=false}={}){
 const n=lite?6:11,st=lite?[0,.49,1]:[0,.32,.66,1],P=pcol[c]??pcol.void;
 const p=(s,u,v,a=0)=>{
  const curl=.31*h*abs(u)**5,drop=(1-v)**2*h;
  return [x+u*w*(.81+.19*v),y+drop+curl*(.69+.31*v)+a,z+s*d*v];
 };
 for(const s of [-1,1]){
  for(let i=0;i<n;i++){
   const a=-1+2*i/n,b=-1+2*(i+1)/n;
   for(let j=1;j<st.length;j++){
    if(damage&&s>0&&i===n-2&&j!==st.length-1)continue;
    const u=st[j-1],v=st[j],m=P[(i+j)%3===0?1:0];g.quad(p(s,a,u),p(s,b,u),p(s,b,v),p(s,a,v),m);
    if(!lite&&i%2===1)g.quad(p(s,a,u,.009),p(s,a+.012,u,.009),p(s,a+.016,v,.009),p(s,a,v,.009),P[2]);
   }
   g.quad(p(s,a,1),p(s,b,1),p(s,b,1,-.101),p(s,a,1,-.101),P[3]);
   g.quad(p(s,a,1,-.101),p(s,b,1,-.101),p(s,b,0,-h-.106),p(s,a,0,-h-.106),P[0]);
  }
  for(const side of [-1,1]){
   for(let j=1;j<st.length;j++){
    const u=st[j-1],v=st[j],bot=k=>p(s,side,k,-h*(1-k)**2-.108);
    g.quad(p(s,side,u),p(s,side,v),bot(v),bot(u),P[j%2]);
   }
   const q=p(s,side,1);
   g.tri(q,[q[0]+side*.17,q[1]+.06,q[2]],[q[0]+side*.19,q[1]+.35,q[2]-s*.10],P[3]);
  }
 }
 g.beam([x-w*.81,y+h+.07,z],[x+w*.81,y+h+.07,z],.077,.076,P[2]);
}
function regularLantern(g,x,y,z,r,h,ice=false,n=7){
 for(const [j,[R,R0,len,c]] of [[0,[r*.67,r,.18,ice?C.glass:C.lacquer]],[1,[r,r,.59,ice?C.cyan:C.sun]],
 [2,[r,r*.51,.23,ice?C.jade:C.brass]]]){
  g.band(x,y+(j===0?0:j===1?.18:.77)*h,z,R,R0,h*len,c,n,j!==1,j===1);
 }
 g.band(x,y-.19*h,z,r*.20,r*.12,.24*h,C.brass,5);
}

function ashGate(g,lite){
 for(const s of [-1,1]){
  const x=s*2.36;g.box(x,0,0,1.38,.38,1.41,C.black);
  g.box(x,.38,0,1.13,.33,1.31,C.ash);
  g.box(x,.71,0,.77,3.41,.85,C.coal);
  g.box(x,1.50,0,.93,.13,.99,C.ash);
  g.box(x,3.64,0,.94,.15,.99,C.lacquer);
  g.box(x,4.08,0,1.18,.43,1.16,C.ash);
  g.stripe(x,2.64,.433,.16,.48,C.verm);
  g.stripe(x,2.64,.446,.073,.28,C.ember,true);
  g.beam([x,3.88,.69],[x,3.48,.78],.028,.026,C.brass);
  regularLantern(g,x,2.91,.78,.24,.57,false,lite?5:7);
  g.rock(s*3.04,0,-.22,.45,.87,.57,C.slat,s+2);
  if(!lite)for(let j=0;j<3;j++)g.beam([x-.32,.83+j*.44,.435],[x+.27,.87+j*.47,.435],.017,.016,C.ash);
 }
 g.box(0,3.93,0,5.51,.34,.75,C.lacquer);
 g.box(0,4.27,0,5.76,.14,.96,C.brass);
 g.box(0,4.44,0,4.52,.31,1.09,C.coal);
 g.box(0,3.89,.44,1.46,.53,.17,C.black);
 for(let j=-2;j<=2;j++)g.stripe(j*.24,4.14,.532,.052,.113,j===0?C.ember:C.verm,j===0);
 roof(g,0,4.74,0,3.22,1.58,1.15,'ash',lite);
}
function lattice(g,x,y,z,s,c,lite){
 const count=lite?4:6;
 for(let j=0;j<count;j++){
  const q=(j-(count-1)*.5)*s/(count-1);
  g.beam([x+q,y,z],[x+q,y+s,z],.027,.026,c);
 }
 for(let j=0;j<count;j++){
  const q=j*s/(count-1);
  g.beam([x-s*.5,y+q,z],[x+s*.5,y+q,z],.030,.029,c);
 }
}
function ashRuin(g,lite){
 g.box(0,0,0,5.75,.28,3.59,C.black);
 g.box(0,.28,-.27,5.27,.33,2.98,C.ash);
 for(const s of [-1,1]){
  const x=s*2.10;
  for(const z of [-.98,.72]){
   g.box(x,.61,z,.83,.24,.71,C.ash);
   g.box(x,.85,z,.41,2.38,.43,s<0?C.coal:C.black);
   g.box(x,3.23,z,.57,.20,.56,C.lacquer);
  }
 }
 g.box(0,.58,-1.04,4.04,1.67,.34,C.coal);
 g.box(0,2.24,-.87,3.45,.25,.54,C.ash);
 g.box(0,3.27,0,4.92,.26,2.80,C.black);
 for(const s of [-1,1]){
  lattice(g,s*1.37,1.15,.974,1.13,s<0?C.ash:C.coal,lite);
  g.rock(s*2.26,.07,1.54,.60,.46,.51,C.ash,s+3);
 }
 roof(g,0,3.56,0,3.15,1.77,1.14,'ash',lite,{damage:true});
 g.box(-1.04,4.44,-.13,1.57,1.26,1.31,C.slat);
 g.box(-1.04,5.70,-.11,.93,.16,1.18,C.coal);
 roof(g,-1.03,5.87,-.14,1.67,1.20,.69,'ash',lite);
 // A dead diagonal roof beam and a broken parapet make the skyline asymmetric.
 g.beam([2.80,.41,.80],[2.00,2.94,-.13],.102,.113,C.ash);
 if(!lite)g.beam([2.35,2.77,-1.06],[1.17,4.42,-.66],.084,.099,C.black);
}
function emberShrine(g,lite){
 const n=lite?7:12;g.band(0,0,0,1.49,1.42,.23,C.black,n,true);
 g.band(0,.23,0,1.40,1.29,.23,C.ash,n,true);
 g.band(0,.46,0,1.31,1.26,.12,C.brass,n,true);
 g.box(0,.58,-.06,1.26,.84,1.07,C.coal);
 g.ring(0,1.87,.38,.75,.12,C.brass,lite?9:18,0,TAU,.12);
 g.jewel(0,1.26,.16,.28,1.13,C.ember,true);
 for(const s of [-1,1]){
  g.jewel(s*.68,.59,.65,.16,.52,C.sun,true);
  g.rock(s*.81,.13,-.57,.36,.64,.38,C.coal,6+s);
 }
}
function skyTemple(g,lite){
 for(const s of [-1,1]){
  const x=s*2.35;g.box(x,-.032,0,1.92,.37,2.31,C.tile);
  g.box(x,.34,0,1.78,.18,2.04,C.bone);
  for(const z of [-.92,.83]){
   g.box(x,.52,z,.59,.29,.62,C.flint);
   g.box(x,.81,z,.48,2.96,.50,C.slate);
   g.box(x,3.72,z,.65,.10,.68,C.gold);
   g.beam([x,3.03,z],[x-.43*s,3.79,z+.21],.093,.091,C.brass);
   g.stripe(x,1.98,z+.275,.105,.31,C.frost,true);
  }
  const tip=s*3.17;g.rock(tip,-.29,-.88,.65,.82,.69,C.slate,s+6);
  regularLantern(g,x,2.46,1.07,.24,.55,true,lite?5:7);
  g.beam([x,3.02,1.07],[x,3.83,.94],.027,.024,C.brass);
 }
 for(let j=0;j<4;j++)g.box(0,0,2.24-j*.47,3.36,.077+j*.023,.56,j%2?C.bone:C.slate);
 g.box(0,3.77,0,5.61,.26,2.36,C.tile);
 g.box(0,4.03,0,6.32,.18,2.19,C.brass);
 roof(g,0,4.22,0,3.49,2.09,1.13,'sky',lite);
 g.box(0,5.32,.06,2.52,.23,1.36,C.slate);
 g.box(0,5.53,.056,2.04,1.09,1.20,C.tile);
 g.stripe(0,6.00,.675,.26,.37,C.sun,true);
 roof(g,0,6.65,.06,2.07,1.31,.79,'sky',lite);
 g.jewel(0,7.53,.058,.15,.71,C.sun,true);
}
function chains(g,lite){
 for(const s of [-1,1]){
  const x=s*2.66;g.rock(x,0,0,.84,1.44,.86,C.slate,s+4);
  g.box(x,.41,.06,.56,1.35,.54,C.tile);
  g.beam([x,1.66,.06],[x-.27*s,4.72,-.18],.146,.134,C.flint);
  g.box(x-s*.26,4.60,-.17,.64,.48,.63,C.brass);
  g.ring(x-s*.26,4.84,.15,.29,.076,C.sun,lite?8:14,0,TAU,.10);
 }
 const n=lite?8:14;
 for(let j=0;j<n;j++){
  const x=(j/(n-1)-.5)*4.73,y=4.81-2.31*sin(j*PI/(n-1)),z=-.05+.13*sin(j*.71);
  const plane=j%2?'xz':'xy';
  g.ring(x,y,z,.34,.075,j%4===0?C.gold:C.brass,lite?6:9,0,TAU,.036,false,plane);
 }
 g.jewel(0,1.56,-.007,.32,1.15,C.frost,true);
 g.ring(0,2.72,.11,.66,.065,C.glass,lite?11:17,.3,5.8,.056,true);
}
function mirrorRoof(g,lite){
 for(const s of [-1,1]){
  g.box(s*2.16,-.79,0,1.43,1.0,3.41,C.ink);
  g.box(s*2.11,-2.54,.08,.78,1.79,.81,C.aqua);
  g.box(s*2.15,.11,0,1.23,.21,3.08,C.tile);
  const x=s*2.18;
  g.box(x,.30,-.64,.51,2.05,.49,C.aqua);
  g.box(x,.30,.76,.50,2.05,.49,C.jade);
  g.box(x,2.03,0,.66,.16,1.91,C.glass);
  regularLantern(g,x,1.38,.898,.16,.44,true,lite?5:7);
 }
 g.box(0,2.25,0,4.98,.17,2.77,C.tile);
 roof(g,0,2.42,0,3.18,2.07,.88,'mirror',lite,{damage:true});
 g.ring(0,1.83,-1.38,.68,.098,C.glass,lite?9:15,0,TAU,.16);
 g.jewel(0,1.42,-1.35,.12,.47,C.cyan,true);
}
function wreck(g,lite){
 // Thick wood hull (not a billboard); curved stern and a sloping bow.
 const length=4.57,n=lite?7:12;
 const p=(i,y,s)=>{
  const t=i/n*2-1,w=1.55*(.18+.82*cos(t*PI*.5)),z=t*length;
  return [s*w*(y>0?1:.72),y+(.14+.82*abs(t)**2.6),z];
 };
 for(let j=0;j<n;j++){
  for(const s of [-1,1]){
   g.quad(p(j,1.02,s),p(j+1,1.02,s),p(j+1,-.27,s),p(j,-.27,s),j%3?C.tile:C.ink);
   g.quad(p(j,1.02,s),p(j+1,1.02,s),p(j+1,1.14,s),p(j,1.14,s),C.brass);
   if(!lite)g.quad(p(j,.71,s),p(j+1,.71,s),p(j+1,.756,s),p(j,.756,s),C.jade);
  }
  g.quad(p(j,1.02,-1),p(j+1,1.02,-1),p(j+1,1.02,1),p(j,1.02,1),j%3?C.slat:C.ash);
 }
 g.beam([0,.59,-3.82],[0,2.47,-4.68],.146,.174,C.brass);
 g.beam([0,1.17,3.84],[0,2.39,4.64],.135,.145,C.gold);
 g.beam([0,1.11,.23],[.22,6.16,.14],.108,.127,C.ash);
 g.beam([-1.70,5.31,.10],[1.84,5.67,.14],.079,.081,C.brass);
 const A=[-1.61,5.32,.09],B=[1.73,5.63,.12],E=[1.35,3.17,.71],D=[-1.42,2.88,.55],F=[-.07,4.17,.79];
 g.tri(A,B,F,C.bone);g.tri(B,E,F,0x98958a);g.tri(A,F,D,0xb6b1a1);
 g.tri(D,F,[-.14,3.21,.77],0x73999a);g.tri(F,E,[.39,3.33,.80],0x96a29b);
 for(const x of [-.91,.94])regularLantern(g,x,1.53,-2.81,.171,.52,true,lite?5:7);
 g.box(0,1.35,-2.32,1.53,.34,.91,C.tile);
}
function mirrorPortal(g,lite){
 for(const s of [-1,1]){
  const x=s*2.26;g.box(x,0,0,1.03,.47,1.17,C.tile);g.box(x,.47,0,.69,2.75,.81,C.aqua);
  g.box(x,2.83,0,.92,.46,.94,C.brass);
  g.stripe(x,1.98,.424,.16,.43,C.cyan,true);
  g.rock(x+s*.61,.015,-.53,.57,1.31,.71,C.jade,s+8);
 }
 for(const [r,w,z,h] of [[2.72,.49,.45,.81],[2.51,.09,.49,0],[2.35,.07,.52,0]])
  g.ring(0,3.04,z,r,w,h>0?C.tile:r>2.4?C.gold:C.cyan,lite?11:18,0,PI,h,r<2.4);
 g.jewel(0,5.72,-.063,.22,.63,C.cyan,true);
}

function slatePanel(g,lite,grand){
 const z=.35,n=lite?11:17;
 for(const s of [-1,1]){
  const x=s*(grand?2.74:1.98);g.box(x,0,0,1.13,.27,1.20,C.ink);
  g.box(x,.27,-.10,1.03,2.77,.71,C.night);
  g.box(x,3.04,-.11,1.12,.25,.74,C.flint);
  g.jewel(x,3.19,-.11,.47,.61,C.night);
  g.stripe(x,1.94,z,.31,.39,C.lilac);
  g.stripe(x,1.94,z+.009,.153,.23,C.cyan,true);
  for(let j=0;j<3;j++)g.beam([x-.24,.86+j*.19,z],[x+.24,.87+j*.19,z],.021,.016,C.flint);
  g.rock(x+s*.49,0,-.37,.56,1.37,.62,C.night,s+12);
 }
 g.box(0,.22,0,grand?4.44:2.81,.29,.86,C.flint);
 g.box(0,.51,-.03,grand?4.19:2.64,2.85,.69,C.ink);
 g.box(0,3.36,-.046,grand?3.24:2.45,.43,.72,C.night);
 g.box(0,3.79,-.114,grand?2.52:1.29,.26,.69,C.flint);
 for(const side of [-1,1]){
  const q=side*z+(side<0?-.038:0);
  g.ring(0,2.24,q,1.04,.048,C.brass,n);
  g.ring(0,2.24,q+.01*side,.86,.091,C.lilac,n,0,TAU,0,true);
  g.ring(0,2.24,q+.026*side,.46,.12,C.frost,n,-.36,5.18,0,true);
  const K=lite?4:7;
  for(let i=0;i<K;i++){
   const a=i*TAU/K+.08;g.stripe(.77*cos(a),2.24+.77*sin(a),q+.011*side,.034,.079,C.gold);
  }
  g.stripe(0,1.03,q+.012*side,.187,.282,C.lilac);
 }
 g.jewel(0,4.04,-.086,.14,.54,C.cyan,true);
}
function buriedAltar(g,lite){
 const n=lite?10:17;
 g.band(0,0,0,2.68,2.61,.19,C.ink,n,true);
 g.band(0,.18,0,2.63,2.48,.21,C.night,n,true);
 g.band(0,.40,0,2.48,2.36,.09,C.flint,n,true);
 g.ring(0,.491,0,2.27,.045,C.lilac,n,0,TAU,0,true,'xz');
 for(const s of [-1,1]){
  const x=s*1.74,z=-.18;g.box(x,.49,z,.71,.22,.75,C.flint);
  g.beam([x,.71,z],[x+s*.32,3.49,z-.19],.24,.21,C.night);
  g.box(x+s*.31,3.44,z-.20,.65,.26,.59,C.brass);
  g.jewel(x+s*.31,3.69,z-.192,.12,.42,C.lilac,true);
  g.rock(x,.18,.83,.38,.64,.64,C.night,s+8);
 }
 g.band(0,.50,0,.91,.74,.39,C.night,n,true);
 g.band(0,.89,0,.76,.69,.074,C.brass,n,true);
 g.jewel(0,.96,0,.38,1.42,C.frost,true);
 g.ring(0,2.79,.28,1.27,.128,C.flint,n,.47,5.88,.17);
 g.ring(0,2.79,.32,1.19,.045,C.lilac,n,.47,5.88,0,true);
 g.ring(0,2.79,.306,.82,.047,C.brass,n,1.42,4.90,.08);
}
function eclipseGate(g,lite){
 const n=lite?11:18;
 for(const s of [-1,1]){
  const x=s*2.74;g.box(x,0,-.08,1.4,.28,1.42,C.ink);
  g.box(x,.27,-.08,1.21,.18,1.23,C.flint);
  g.beam([x,.44,-.076],[x+s*.39,4.73,-.133],.315,.374,C.night);
  g.box(x+s*.36,3.89,-.137,.81,.28,.81,C.brass);
  g.rock(x+s*.56,0,.72,.75,1.06,.61,C.slat,s+9);
  g.stripe(x+s*.22,2.74,.267,.147,.41,C.rose,true);
 }
 const crack=.43;
 for(const [a,b] of [[crack,2.09],[2.25,PI-crack]]){
  g.ring(0,3.53,.23,3.48,.45,C.night,n,a,b,.52);
  g.ring(0,3.53,.265,3.40,.079,C.gold,n,a,b,0);
  g.ring(0,3.53,.307,3.06,.052,C.rose,n,a,b,0,true);
 }
 g.jewel(0,6.91,.016,.15,.33,C.frost,true);
 for(let i=0;i<4;i++){const z=2.0-.40*i;g.box(0,0,z,3.71,.062+i*.029,.54,i%2?C.night:C.flint);}
}
function throne(g,lite){
 const n=lite?11:18;
 g.band(0,0,0,3.56,3.45,.29,C.ink,n,true);
 g.band(0,.29,0,3.45,3.21,.18,C.night,n,true);
 g.band(0,.47,0,3.21,3.11,.094,C.flint,n,true);
 g.ring(0,.574,0,2.93,.066,C.rose,n,0,TAU,0,true,'xz');
 for(const s of [-1,1]){
  const x=s*2.69;
  g.rock(x,.37,-.70,.72,2.62,.65,C.night,s+21);
  g.beam([s*1.89,.56,-.62],[s*2.66,3.38,-1.07],.189,.103,C.brass);
  g.jewel(s*2.45,2.43,-.92,.16,.73,C.rose,true);
 }
 g.box(0,.55,-.33,1.39,.35,1.42,C.night);
 g.box(0,.88,-.49,1.23,.16,1.35,C.brass);
 g.box(0,1.04,-.91,1.57,1.83,.39,C.night);
 g.jewel(0,2.77,-.91,.51,1.21,C.lilac);
 const halo=3.78,z=-1.48;
 g.ring(0,halo,z,2.14,.24,C.night,n,0,TAU,.39);
 g.ring(0,halo,z+.023,2.15,.039,C.brass,n,0,TAU);
 g.ring(0,halo,z+.045,1.96,.083,C.rose,n,.14,5.96,0,true);
 for(let j=0;j<(lite?9:16);j++){
  const a=j*TAU/(lite?9:16),x=2.14*cos(a),y=halo+2.14*sin(a);
  g.stripe(x,y,z+.04,.050,.098,C.gold,j%3===0);
 }
}
const shapes={
 'ash-gate':ashGate,'ash-ruin':ashRuin,'ember-shrine':emberShrine,'sky-temple':skyTemple,'dragon-chain':chains,
 'mirror-roof':mirrorRoof,'ghost-ship':wreck,'mirror-portal':mirrorPortal,
 'name-wall':(g,lite)=>slatePanel(g,lite,true),'buried-altar':buriedAltar,
 'eclipse-gate':eclipseGate,'eclipse-throne':throne,
};
const variants={
 'city-gate':'ash-gate','ash-city-gate':'ash-gate','city-roof':'ash-ruin','ruin':'ash-ruin','city-throne':'eclipse-throne',
 'market':'ash-ruin','temple':'sky-temple','pagoda':'sky-temple','chain':'dragon-chain','wreck':'ghost-ship',
 'sunken-roof':'mirror-roof','mirror-wreck':'ghost-ship','gate-mirror':'mirror-portal','stone-table':'buried-altar',
 'crypt-wall':'name-wall','deep-wall':'name-wall','altar':'buried-altar','court-gate':'eclipse-gate','court-throne':'eclipse-throne'
};
export const lateArtKind=(key)=>Object.hasOwn(shapes,key)?key:(variants[key]??null);
export function decorateLate(kind,{quality='full'}={}){
 const resolved=lateArtKind(kind),model=new T.Group();model.name='Thất Vực · '+kind;
 if(!resolved)return model;
 const p=paint(model);shapes[resolved](p,quality==='lite');p.finish();
 return model;
}
