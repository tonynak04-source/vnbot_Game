// Five authored Thất Vực regions, for the same offline renderer as Đầm Vọng.
// Gameplay owns the positions, heights, unlocks, encounters and all decisions.
import * as T from './three.mjs';
import * as W from './late-world.mjs';
import {decorateLate,lateArtKind} from './late-art.mjs';
import {fieldActor} from './mascots.mjs';
import {glow} from './environment.mjs';
const CITY='kinh-thanh-tro',PEAK='thien-son-vo',SEA='bien-guong',DEEP='dia-cung-vo-danh',COURT='nguyet-dai';
const {PI,sin,cos,abs,min,max,floor,ceil,hypot}=Math,TAU=PI*2;
const rng=seed=>()=>{seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296;};
const D=(x,z,a,b)=>hypot(x-a,z-b);
const clamp=(n,a=0,b=1)=>max(a,min(b,n));
const sample=(arr,k)=>arr[(k%arr.length+arr.length)%arr.length];
const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.94,metalness:.05,side:T.DoubleSide});
const emit=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide});
const water=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,transparent:true,depthWrite:false,opacity:.55,side:T.DoubleSide});
const reflection=new T.MeshBasicMaterial({color:0x87a6bc,vertexColors:true,toneMapped:false,side:T.DoubleSide});
const memo=new Map(),color=(c)=>{if(!memo.has(c))memo.set(c,new T.Color(c));return memo.get(c);};
const tone=(c,f)=>color(c).clone().multiplyScalar(f);
const group=(p,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g;};
const pos=(x,y,z,r,a)=>[x+r*cos(a),y,z+r*sin(a)];
const ids=xs=>new Set((Array.isArray(xs)?xs:Object.values(xs??{})).map(x=>typeof x==='string'?x:x.id));
const fontColors={
 [CITY]:{rim:0xe09a70,skirt:0x663b42,bank:0x39272f,deep:0x241f29,orn:0xd89b72,pool:-7.04,height:4.8,glow:'#ff9b657e'},
 [PEAK]:{rim:0xc3d7c0,skirt:0x677a84,bank:0x414f67,deep:0x455974,orn:0xd8c79b,pool:-13.3,height:7.2,glow:'#f3d6a888'},
 [SEA]:{rim:0x96cec8,skirt:0x40717c,bank:0x24475b,deep:0x162e43,orn:0xb5d7d4,pool:-.42,height:3.8,glow:'#73e0f095'},
 [DEEP]:{rim:0xa2a4ab,skirt:0x474961,bank:0x292e47,deep:0x182239,orn:0xb9a5d3,pool:-29.2,height:4.1,glow:'#a69ce497'},
 [COURT]:{rim:0xcc95a5,skirt:0x514463,bank:0x37344e,deep:0x2b233e,orn:0xe3bd90,pool:-6.2,height:7.7,glow:'#ed9fb88b'},
};
const style={
 'red-stone':[0x895849,0x966452,0x63473f],ash:[0x714048,0x795250,0x604248],
 brick:[0x92574d,0x98715e,0x734340],chalk:[0x8b8b76,0xa4a38a,0x727362],cobble:[0x677777,0x7b8884,0x536667],
 kiln:[0x75504c,0x805354,0x503d45],terrace:[0x667e84,0x82908b,0x576674],temple:[0x677b79,0x828f7d,0x535f65],
 snow:[0xaab3a8,0xb9c4bd,0x8f9e9a],'moon-rock':[0x82879b,0x9aa0a7,0x6b7487],
 spring:[0x658d8a,0x769b93,0x507675],cave:[0x4a5265,0x58627a,0x3c4256],
 bridge:[0x806c50,0x9b8663,0x655a4d],stone:[0x717b81,0x80908c,0x586670],
 beach:[0x9b8b79,0xa99c86,0x7c7e74],rafts:[0x65837f,0x829487,0x526d70],
 submerged:[0x4d7482,0x608898,0x375c76],ship:[0x686b75,0x828074,0x525e66],
 undercrypt:[0x555066,0x696478,0x41455f],ribstone:[0x555a76,0x626a83,0x434b68],
 eclipse:[0x62546a,0x756778,0x4d455d],obsidian:[0x3f3d54,0x514c64,0x2e324d],
};
function mesh(p,g,m,x=0,y=0,z=0,a=1,b=a,c=a){
 const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(a,b,c);p.add(o);return o;
}
function patch(parent){
 const pack=[{p:[],c:[]},{p:[],c:[]},{p:[],c:[]}];
 function tri(a,b,c,k,channel=0){
  const q=pack[channel],v=typeof k==='number'?color(k):k;
  if(!a.every(Number.isFinite)||!b.every(Number.isFinite)||!c.every(Number.isFinite))return;
  q.p.push(...a,...b,...c);q.c.push(v.r,v.g,v.b,v.r,v.g,v.b,v.r,v.g,v.b);
 }
 function quad(a,b,c,d,k,channel=0){tri(a,b,c,k,channel);tri(a,c,d,k,channel);}
 function ring(x,y,z,r,rr,c,n=18,channel=0){
  for(let j=0;j<n;j++){
   const a=j*TAU/n,b=(j+1)*TAU/n;
   quad(pos(x,y,z,r,a),pos(x,y,z,rr,a),pos(x,y,z,rr,b),pos(x,y,z,r,b),c,channel);
  }
 }
 function rock(x,y,z,r,h,c,k,lean=.17){
  const N=6,p=(j,t)=>{
   const a=j*TAU/N+k*1.19,s=.86+.13*sin(j*44.1+k*3.03);
   return [x+r*s*cos(a)*(t?.65:1)+t*lean*r,y+t*h*(.76+.23*sin(a-.2)),z+r*s*sin(a)*(t?.61:1)+t*r*.08];
  };
  for(let j=0;j<N;j++){
   quad(p(j,0),p(j+1,0),p(j+1,1),p(j,1),tone(c,.71+.22*cos(k+j)));
   tri(p(j,1),p(j+1,1),[x+.19*r,y+h,z-.14*r],tone(c,.91+.12*sin(j*82.9)));
  }
 }
 function prism(a,b,w,c,channel=0){
  const rx=b[0]-a[0],rz=b[2]-a[2],d=hypot(rx,rz)||1,ux=rz/d*w,uz=-rx/d*w;
  const A=[a[0]+ux,a[1],a[2]+uz],B=[a[0]-ux,a[1],a[2]-uz],X=[b[0]+ux,b[1],b[2]+uz],Z=[b[0]-ux,b[1],b[2]-uz];
  quad(A,B,Z,X,c,channel);
  quad(A,[A[0],A[1]-.123,A[2]],[X[0],X[1]-.123,X[2]],X,tone(c,.63),channel);
 }
 function done(){
  for(const [j,d] of pack.entries()){
   if(!d.p.length)continue;
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(d.p,3));
   g.setAttribute('color',new T.Float32BufferAttribute(d.c,3));g.computeVertexNormals();g.computeBoundingSphere();g.userData.lateOwned=true;
   const o=new T.Mesh(g,[material,emit,water][j]);o.matrixAutoUpdate=false;
   if(j===2)o.renderOrder=55;
   parent.add(o);
  }
 }
 return {tri,quad,ring,rock,prism,done};
}

function field(view,height,region){
 const links=view.routes.flatMap(r=>r.points.slice(1).map(([X,Z],i)=>{
  const [x,z]=r.points[i],u=X-x,v=Z-z;return {x,z,u,v,inv:1/(u*u+v*v),r};
 }));
 const F=fontColors[region];
 return (x,z)=>{
  let d=Infinity,room=null,rd=Infinity,route=null,td=Infinity;
  for(const a of view.rooms){
   const k=D(x,z,a.x,a.z)-a.r;
   if(k<rd){rd=k;room=a;}
  }
  for(const l of links){
   const u=x-l.x,v=z-l.z,t=clamp((u*l.u+v*l.v)*l.inv);
   const gap=hypot(u-t*l.u,v-t*l.v)-l.r.w;
   if(gap<td){td=gap;route=l.r;}
  }
  d=min(td,rd);
  const ceremonial=region===CITY&&(room?.id==='approach'||room?.id==='square')&&route?.id==='causeway';
  let useRoute=route&&(rd>0||td<0&&(ceremonial||route.style==='bridge'||rd>-(room?.r??0)*.62));
  const subset=style[(useRoute?route?.style:room?.style)]??style.stone;
  const jitter=.97+.037*sin(1.38*x+z*.72)*cos(z*.97-x*1.14);
  const k=useRoute?1:0,mat=ceremonial&&useRoute?tone(0x946950,jitter):tone(subset[k],jitter);
  return {x,z,d,y:d<2.25?height(x,z)-.019:F.pool,mat,edge:useRoute?.2:.63};
 };
}
function tiles(parent,view,height,region,soft){
 const P=fontColors[region],grab=field(view,height,region),B=view.bounds,unit=soft?1.28:1.12,n=9,S=n*unit,cache=new Map(),builds=[];
 const ck=(x,z)=>{
  const key=x+':'+z;if(!cache.has(key))cache.set(key,grab(x*unit,z*unit));return cache.get(key);
 };
 const at=(o,k=0)=>[o.x,o.y+k,o.z];
 function intersect(a,b){
  const t=clamp(a.d/(a.d-b.d));
  const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;
  return {x,z,y:height(x,z)-.019,d:0,mat:a.d<0?a.mat:b.mat,edge:min(a.edge,b.edge)};
 }
 for(let u=floor(B.minX/S);u<=ceil(B.maxX/S);u++)for(let v=floor(B.minZ/S);v<=ceil(B.maxZ/S);v++){
  const x=u*n,z=v*n,cx=(x+n*.5)*unit,cz=(z+n*.5)*unit;
  if(grab(cx,cz).d>S*.78)continue;
  const g=group(parent),shape=patch(g);
  let stored=0,yMin=99,yMax=-99;
  function fragment(cells){
   const poly=[],rim=[];let cap=null;
   for(let j=0;j<3;j++){
    const A=cells[j],B=cells[(j+1)%3];
    if(A.d<=0){poly.push(A);cap=A;}
    if((A.d<=0)!==(B.d<=0)){const e=intersect(A,B);rim.push(e);poly.push(e);}
   }
   if(poly.length<3)return;
   for(const b of poly){yMin=min(b.y,yMin);yMax=max(b.y,yMax);}
   const color=cap?.mat??poly[0].mat;
   for(let i=1;i+1<poly.length;i++)shape.tri(at(poly[0]),at(poly[i]),at(poly[i+1]),color);
   stored++;
   if(rim.length===2&&cap){
    const [a,b]=rim,ax=a.x+(cap.x-a.x)*.14,az=a.z+(cap.z-a.z)*.14,bx=b.x+(cap.x-b.x)*.14,bz=b.z+(cap.z-b.z)*.14;
    shape.quad(at(a,.004),at(b,.004),[bx,b.y+.008,bz],[ax,a.y+.008,az],P.rim);
    const depth=o=>min(o.y-.41,max(P.pool-.19,o.y-P.height));
    const foot=o=>{
     let best=99,c=null;
     for(const r of view.rooms){
      const f=D(o.x,o.z,r.x,r.z);
      if(f<best){best=f;c=r;}
     }
     const lean=(region===PEAK||region===COURT)&&c&&best<c.r+.78?.09:0;
     return [o.x+(c?c.x-o.x:0)*lean,depth(o),o.z+(c?c.z-o.z:0)*lean];
    };
    shape.quad(at(a),at(b),foot(b),foot(a),tone(P.bank,.87+.13*sin(a.x*1.13+b.z*.94)));
   }
  }
  for(let j=0;j<n;j++)for(let k=0;k<n;k++){
   const a=ck(x+j,z+k),b=ck(x+j+1,z+k),c=ck(x+j+1,z+k+1),d=ck(x+j,z+k+1);
   if(min(a.d,b.d,c.d,d.d)>=0)continue;
   if((j+k)%2){fragment([a,d,b]);fragment([b,d,c]);}
   else{fragment([a,d,c]);fragment([a,c,b]);}
  }
  if(stored){shape.done();builds.push({g,kind:'terrain',id:'world-floor',x:cx,y:(yMin+yMax)*.5,z:cz,r:S*.78,ry:(yMax-yMin)*.51+.68});}
  else parent.remove(g);
 }
 return builds;
}
function ground(g,a,region,height){
 if(region===CITY&&a.id==='approach'){
  const p=(x,z)=>[x,height(x,z)+.013,z],lo=56.9,hi=68.7;
  // Fired brick paving, stone butt edge and staggered masonry seams.
  for(let j=0;j<13;j++){
   const z=lo+j*.89,thick=.044+.004*sin(j*.62);
   for(let k=-2;k<2;k++){
    const x=k*.91+((j%2)?.113:0),b=x+.838;
    g.quad(p(x,z),p(b,z+.027*sin(j)),p(b,z+thick),p(x,z+thick),j%3===0?0x6d4d43:0x7d6550);
    if(k!==1)g.quad(p(b,z+.062),p(b+.031,z+.064),p(b+.029,z+.747),p(b,z+.734),0x745744);
   }
   if(j%3!==2)for(const sign of [-1,1]){
    const x=sign*2.109,t=x+sign*.056;
    g.quad(p(x,z),p(t,z),p(t,min(hi,z+.83)),p(x,min(hi,z+.83)),j%3===1?0xb68265:0x9c765b);
   }
  }
 }
 if(!['throne','dragon','mirror','underscript','deep-arena','shadow','nail','king','square','foyer'].includes(a.id))return;
 const F=fontColors[region],r=a.r*.56,n=29;
 const y=(x,z)=>height(x,z)+.006;
 function curve(j,q,K=0){
  const p=pos(a.x,0,a.z,q,j*TAU/n);p[1]=y(p[0],p[2])+K;return p;
 }
 for(let j=0;j<n;j++){
  g.quad(curve(j,r),curve(j+1,r),curve(j+1,r-.043),curve(j,r-.043),F.orn);
  if(j%3===0)g.tri(curve(j,r-.08),curve(j+.45,r-.13),curve(j+.65,r-.59),F.rim);
 }
}
function road(g,r,region,lite,height){
 const F=fontColors[region],col=style[r.style]??style.stone,deck=r.style==='bridge',raised=region===PEAK||region===COURT;
 for(let i=1;i<r.points.length;i++){
  const [x,z]=r.points[i-1],[X,Z]=r.points[i],L=D(x,z,X,Z),dx=(X-x)/L,dz=(Z-z)/L;
  if(L<.02)continue;
  const n=ceil(L/(deck?(lite?1.29:.89):2.84)),p=(u,v,H=0)=>{
   const a=x+u*dx-v*dz,b=z+u*dz+v*dx;
   return [a,height(a,b)+H,b];
  };
  for(let j=0;j<n;j++){
   const a=L*j/n,b=L*(j+1)/n,w=r.w,c=(a+b)*.5;
   for(const s of [-1,1]){
    if(deck){
     const base=p(c,s*(w-.21),-.09),top=p(c,s*(w-.21),.74+.10*cos(c*.57));
     if(j%2===0)g.prism(base,top,.046,F.skirt);
     g.prism(p(a,s*(w-.22),.73+.10*cos(a*.57)),p(b,s*(w-.22),.73+.10*cos(b*.57)),.038,F.orn);
    }else if(raised&&j%5===1){
     const q=w*.52;
     g.tri(p(c-.085,s*q,.013),p(c+.12,s*(q+.13),.013),p(c+.17,s*(q-.13),.013),F.orn);
    }
   }
   if(deck||j%2===1)g.quad(p(c-.032,-w*.62,.010),p(c+.014,-w*.62,.010),p(c+.075,w*.63,.010),p(c+.027,w*.63,.010),tone(col[2],.88));
  }
 }
}
const decMat={
 rock:new T.MeshStandardMaterial({color:0x545a71,roughness:.91}),
 gold:new T.MeshStandardMaterial({color:0xb78054,roughness:.63}),
 ink:new T.MeshStandardMaterial({color:0x202534,roughness:.78}),
 snow:new T.MeshStandardMaterial({color:0x587889,roughness:.66}),
 pale:new T.MeshBasicMaterial({color:0xc2ebdf,toneMapped:false}),
 fire:new T.MeshBasicMaterial({color:0xffb577,toneMapped:false}),
 ruby:new T.MeshBasicMaterial({color:0xf890ae,toneMapped:false}),
};
const geo={box:new T.BoxGeometry(),stone:new T.IcosahedronGeometry(1,0),shape:new T.IcosahedronGeometry(1,1),
  flower:new T.OctahedronGeometry(.5,0),post:new T.CylinderGeometry(.47,.53,1,7),torus:new T.TorusGeometry(.63,.034,4,18),moon:new T.TorusGeometry(.82,.071,6,17)};
const isNight=region=>region===DEEP||region===COURT;
function paintedStand(p,a){
 const o=group(p,a.x,a.y,a.z),id=a.kind,c=id==='portal'?decMat.pale:id==='rest'?decMat.fire:id==='loot'?decMat.ruby:decMat.pale;
 mesh(o,geo.post,decMat.rock,0,.064,0,.56,.14,.56);
 if(id==='portal'){
  mesh(o,geo.box,decMat.ink,0,.32,0,.21,.52,.32);
  mesh(o,geo.torus,decMat.gold,0,.67,.014,.58,.58,.58);
  mesh(o,geo.flower,c,0,.68,.11,.22,.48,.24);
 }else if(id==='rest'){
  mesh(o,geo.post,decMat.ink,0,.31,0,.29,.49,.29);
  mesh(o,geo.post,decMat.gold,0,.53,0,.41,.127,.41);
  mesh(o,geo.flower,c,0,.73,0,.25,.43,.26);
 }else{
  mesh(o,geo.post,decMat.ink,0,.20,0,.36,.29,.36);
  mesh(o,geo.flower,c,0,.37,0,id==='choice'?.28:.19,.26,.23);
 }
 return o;
}
function signedLand(x,z,map){
 let d=Infinity;
 for(const a of map.rooms)d=min(d,D(x,z,a.x,a.z)-a.r);
 for(const r of map.routes)for(let j=1;j<r.points.length;j++){
  const [a,b]=r.points[j-1],[c,e]=r.points[j],u=c-a,v=e-b,n=u*u+v*v||1;
  const t=clamp(((x-a)*u+(z-b)*v)/n);
  d=min(d,D(x,z,a+t*u,b+t*v)-r.w);
 }
 return d;
}
function overland(map,span,r,build){
 const id=map.id,F=fontColors[id],rand=rng(floor(r.x*31+r.z*47+r.y*57+154319));
 const N=id===DEEP?10:id===CITY?8:id===PEAK?6:8;
 for(let j=0;j<N;j++){
  const a=(j+.39*rand())*TAU/N,t=r.r+.89+rand()*.86;
  const x=r.x+cos(a)*t,z=r.z+sin(a)*t,scale=.57+rand()*1.42;
  if(signedLand(x,z,map)<scale*.57)continue;
  const y=min(r.y-.29,max(F.pool-.015,r.y-F.height+.16));
  const h=scale*(id===DEEP?3.48:id===CITY?1.99:id===PEAK?1.55:id===SEA?1.03:2.17);
  const g=build(x,y+h*.43,z,scale*(id===COURT?1.01:1.34),h*.84);
  if(id===CITY&&j%2===0){
   // Burned portico columns: ash lattice scattered in pairs, not generic trees.
   g.rock(x,y,z,scale,h,0x6a4846,a,.06);
   g.prism([x-.34*scale,y+h*.69,z-.61],[x+.62*scale,y+h*.69,z+.55],.147,F.skirt);
   if(j%4===0)g.rock(x+.69*scale,y,z-.67*scale,scale*.63,h*.63,0x69403e,a+.1);
  }else if(id===DEEP){
   g.rock(x,y,z,scale,h,0x444a68,a);
   g.rock(x-.75*scale,y,z+.61*scale,scale*.56,h*.61,0x3b465d,a+.5);
   if(j%3===1)g.prism([x+.24*scale,y+.46,z-.63*scale],[x+.43*scale,y+h*.68,z-.37*scale],.042,0x7d98be,1);
  }else if(id===COURT){
   g.rock(x,y,z,scale,h,0x494059,a,.24);
   g.prism([x+.14*scale,y+h*.37,z-.19*scale],[x+.36*scale,y+h*.83,z+.19*scale],.071,0xc68bad,1);
  }else{
   g.rock(x,y,z,scale,h,id===PEAK?0x7e989c:0x355873,a);
   if(j%3===1)g.rock(x+scale*.56,y,z+scale*.39,scale*.65,h*.64,id===PEAK?0x9faaa6:0x416b78,a+.17);
  }
  g.done();
 }
}
function waterCell(g,id,x,z,D,y,smooth=false){
 const F=fontColors[id],N=3,t=D/N,rand=rng(floor(x*378.33+z*83.22+3151));
 const primary=id===SEA?0x285676:F.deep;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const u=x+i*t,v=z+j*t,c=.93+.057*sin(u*.047+v*.112)+.021*cos(u*.195-v*.084);
  const floorPos=(x,z)=>[x,y+(id===CITY?.24*sin(x*.21+z*.13)*cos(z*.161):0),z];
  const P=id===CITY&&((j+i)%3===1)?0x3a2831:primary;
  g.tri(floorPos(u,v),floorPos(u,v+t),floorPos(u+t,v+t),tone(P,c),smooth?2:0);
  g.tri(floorPos(u,v),floorPos(u+t,v+t),floorPos(u+t,v),tone(P,c+.015),smooth?2:0);
  if(id===SEA){
   const X=u+.37+rand()*t*.41,Z=v+.38+rand()*t*.68,l=.45+rand()*1.22,w=rand()*.032+.022;
   g.quad([X,y+.013,Z],[X+l,y+.013,Z-.025],[X+.92*l,y+.013,Z+w],[X+.04,y+.013,Z+w],
    tone(0x537f9a,.70+rand()*.38),smooth?2:0);
  }
 }
}
function mirrorCopy(parent,source,yp){
 const g=group(parent,source.position.x,2*yp-source.position.y,source.position.z);
 g.rotation.copy(source.rotation);g.scale.copy(source.scale);g.scale.y*=-1;
 g.name='Reflected set piece';
 for(const child of source.children){
  const sourceGeom=child.geometry;if(!sourceGeom)continue;
  const position=sourceGeom.attributes.position,c=sourceGeom.attributes.color,i=sourceGeom.index?.array;
  const yl=(yp-source.position.y)/source.scale.y-child.position.y,P=[],C=[];
  for(let k=0;k<(i?.length??position.count);k+=3){
   const f=[k,k+1,k+2].map(j=>{
    const a=i?i[j]:j;return {p:[position.getX(a),position.getY(a),position.getZ(a)],c:c?[c.getX(a),c.getY(a),c.getZ(a)]:[1,1,1]};
   });
   const clip=[];
   for(let j=0;j<3;j++){
    const a=f[j],b=f[(j+1)%3],inside=a.p[1]>=yl,next=b.p[1]>=yl;
    if(inside)clip.push(a);
    if(inside!==next){
     const t=(yl-a.p[1])/(b.p[1]-a.p[1]);
     clip.push({p:a.p.map((v,i)=>v+(b.p[i]-v)*t),c:a.c.map((v,i)=>v+(b.c[i]-v)*t)});
    }
   }
   for(let j=1;j+1<clip.length;j++)for(const u of [clip[0],clip[j],clip[j+1]]){P.push(...u.p);C.push(...u.c);}
  }
  if(!P.length)continue;
  const b=new T.BufferGeometry();
  b.setAttribute('position',new T.Float32BufferAttribute(P,3));b.setAttribute('color',new T.Float32BufferAttribute(C,3));
  b.computeVertexNormals();b.computeBoundingSphere();
  const o=new T.Mesh(b,reflection);o.position.copy(child.position);o.rotation.copy(child.rotation);o.scale.copy(child.scale);g.add(o);
 }
 return g;
}

// Painted distant silhouettes are only atmosphere, never walkable geometry.
const airPalette={
 [CITY]:['#281c2c','#784849','#a96654','#473537'],
 [PEAK]:['#213d68','#6a91a7','#c0beb0','#556f83'],
 [SEA]:['#142e4a','#376789','#91aeb0','#294b67'],
 [DEEP]:['#101327','#302a48','#625369','#251e37'],
 [COURT]:['#251629','#68516f','#ad6872','#3f344f'],
};
export function drawLateAir(canvas,region,phase=false){
 if(region&&typeof region==='object'){
  phase=region.phase??phase;region=region.region??region.id;
 }
 const c=airPalette[region]??airPalette[CITY],g=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 const f=g.createLinearGradient(0,0,0,h),rand=rng(64078+String(region).length*937);
 for(const [i,k] of [[0,c[0]],[.35,c[1]],[.63,c[2]],[1,c[3]]])f.addColorStop(i,k);
 g.fillStyle=f;g.fillRect(0,0,w,h);
 const cx=w*(region===COURT?.53:region===PEAK?.76:.68),cy=h*(region===COURT?.26:region===SEA?.37:.26);
 if(region!==DEEP){
  const d=(region===COURT?.125:region===PEAK?.056:.079)*h;
  const halo=g.createRadialGradient(cx,cy,d*.45,cx,cy,d*3.99);
  halo.addColorStop(0,region===COURT?'#f599b0bb':'#ffe5bc77');
  halo.addColorStop(.43,phase?'#ff7c9477':'#ffcc9c33');halo.addColorStop(1,'#0000');
  g.fillStyle=halo;g.fillRect(0,0,w,h);
  g.beginPath();g.arc(cx,cy,d,0,TAU);
  g.fillStyle=region===COURT?'#210e2a':region===SEA?'#bde1d8':'#ffe1b4';g.fill();
  if(region===COURT){
   g.beginPath();g.arc(cx,cy,d+.9,.17,5.88);g.lineWidth=max(1.8,h*.004);g.strokeStyle='#ffd2bfbe';g.stroke();
   g.beginPath();g.arc(cx,cy,d*1.16,3.88,5.76);g.lineWidth=1;g.strokeStyle='#f798bc92';g.stroke();
  }
 }
 const silhouettes={
  [CITY]:['#795159','#624851','#553c45','#453038','#342937'],
  [PEAK]:['#a8b7b5','#91a7ae','#7995a6','#5c7c91','#496880'],
  [SEA]:['#7092a1','#517690','#405e79','#314f6a','#24425e'],
  [DEEP]:['#4c3c59','#443747','#362f48','#28273c','#242338'],
  [COURT]:['#835e77','#755671','#61445f','#503c56','#473750'],
 }[region]??['#5f5054','#4c4148','#3c3842','#302c35','#28252d'];
 for(let j=0;j<5;j++){
  g.beginPath();g.moveTo(0,h);
  for(let i=0;i<=w+9;i+=9){
   const x=i/w,t=(j+1)*.065,k=(region===DEEP?.22:.51)+t;
   const z=region===PEAK?-.091*abs(sin(x*13.4+j*.89))-.064*abs(sin(i*.021+j)):sin(x*6.4+j)*.041+sin(x*27.1+j*2)*.018;
   g.lineTo(i,h*(k+z+rand()*.026));
  }
  g.lineTo(w,h);g.fillStyle=silhouettes[j];g.closePath();g.fill();
 }
 if(region===CITY||region===SEA||region===COURT){
  const fill=region===CITY?'#58343eaa':region===SEA?'#325972a0':'#563a55bd';
  for(let i=0;i<8;i++){
   const x=w*(i/7+.021*sin(i*52.2)),y=h*(.57+rand()*.115),d=w*(.026+rand()*.034),a=h*(.052+rand()*.033);
   g.fillStyle=fill;g.beginPath();g.moveTo(x-d*1.38,y);g.quadraticCurveTo(x-d*.84,y-a*.1,x-d*.64,y-a);
   g.lineTo(x+d*.64,y-a);g.quadraticCurveTo(x+d*.84,y-a*.1,x+d*1.38,y);g.closePath();g.fill();
   g.fillRect(x-d*.73,y,d*1.46,a*1.13);
  }
 }
 if(region===DEEP){
  for(let i=0;i<42;i++){
   const x=i*w/39,h0=h*(.08+rand()*.22),d=w*(.014+rand()*.018);
   g.fillStyle=i%2?'#1c1b2e':'#221d34';g.beginPath();g.moveTo(x-d,0);g.lineTo(x+d,0);g.lineTo(x+d*.32,h0*.76);
   g.lineTo(x-d*.24,h0);g.closePath();g.fill();
  }
  const beam=g.createLinearGradient(w*.16,0,w*.63,h*.66);
  beam.addColorStop(0,'#a5a1c461');beam.addColorStop(.63,'#bca1d121');beam.addColorStop(1,'#0000');
  g.fillStyle=beam;g.fillRect(0,0,w,h);
 }
 if(region===PEAK){
  for(let j=0;j<16;j++){
   const x=rand()*w,y=h*(.42+j*.033),r=w*(.093+rand()*.27);
   const f=g.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,'#d1d9be42');f.addColorStop(1,'#0000');
   g.fillStyle=f;g.save();g.scale(1,.32);g.fillRect(x-r,(y-.32*r)/.32,2*r,2*r);g.restore();
  }
 }
}

const normalized=(w)=>w?.world??w;
const waterY=fontColors[SEA].pool;
const reflectedKinds=new Set(['mirror-roof','ghost-ship','mirror-portal']);
function objectBounds(g){
 const b=new T.Box3().setFromObject(g),d=new T.Vector3(),p=new T.Vector3();
 b.getSize(d);b.getCenter(p);
 return {x:p.x,y:p.y,z:p.z,r:max(d.x,d.z)*.58,ry:d.y*.54};
}
function VISIBLE(c,box,cam,soft){
 if(!cam)return true;
 const g=c.set(box.x,box.y,box.z).applyMatrix4(cam.matrixWorldInverse);
 const r=max(box.r,box.ry??1),k=Math.tan(cam.fov*PI/360);
 return g.z<=r*.81&&g.z>-(soft?49:79)-r&&abs(g.x)<-g.z*k*cam.aspect+r&&abs(g.y)<-g.z*k+r;
}
function cover(b,p,g){
 const x=g.position.x-p.x,z=g.position.z-p.z,d=x*x+z*z,vx=b.x-p.x,vz=b.z-p.z;
 if(d<.03)return false;
 const t=(vx*x+vz*z)/d;if(t<.18||t>1.20)return false;
 const rr=b.r*.58+.37,yr=(b.ry??b.r)*.92+.19,y=p.y+.89+(g.position.y-p.y-.89)*t;
 const u=vx-x*t,v=vz-z*t;
 return (u*u+v*v)/(rr*rr)+(b.y-y)**2/(yr*yr)<.85;
}
function basis(region,p){
 if(region===CITY)return p.role==='city-lord'?'general':p.kind;
 if(region===PEAK&&p.id==='chained-dragon')return 'dragon';
 if(region===SEA&&p.id.includes('double'))return 'mirror';
 if(region===DEEP&&p.role?.includes('lord'))return 'archivist';
 if(region===COURT&&p.id==='nail-king')return 'eclipse';
 if(region===COURT&&p.id==='first-shadow')return 'mirror';
 return p.kind;
}
function skin(p,a,region){
 const k=basis(region,a);
 if(['non','ran','spirit','ao','lost'].includes(k))return fieldActor(p,k);
 if(k==='mirror'){
  const o=fieldActor(p,'ran');
  const shine=new T.MeshStandardMaterial({color:region===SEA?0x6b9cb7:0x746389,roughness:.52,metalness:.2,side:T.DoubleSide});
  o.body.traverse(m=>{if(m.isMesh&&m.geometry&&m.position.z<.28)m.material=shine;});
  const veil=mesh(o.body,geo.moon,region===SEA?decMat.pale:decMat.ruby,0,1.21,-.30,1.14,1.19,1.06);
  veil.rotation.x=-.13;return o;
 }
 if(['merchant','smith','soldier','keeper','scholar'].includes(k)){
  const o=fieldActor(p,k==='soldier'?'non':k==='scholar'?'lost':'ao');
  if(k==='merchant')mesh(o.body,geo.post,decMat.gold,-.54,.38,.18,.44,.30,.39);
  if(k==='smith')mesh(o.body,geo.box,decMat.ink,0,.55,.313,.51,.38,.13);
  return o;
 }
 const g=group(p),body=group(g),tool=group(g),fins=[],eyes=[];
 const bronzed=k==='general'||k==='husk',dragon=k==='dragon',moon=k==='eclipse',color=bronzed?decMat.gold:decMat.snow;
 const face=bronzed?decMat.rock:decMat.ink;
 if(dragon){
  const spine=[[-.88,.18,-.74],[-.65,.37,-.51],[-.28,.78,-.34],[.08,1.03,.09],[.31,1.39,.28],[.22,1.72,.54]];
  for(const [i,[x,y,z]] of spine.entries())
   mesh(body,geo.shape,i%2?color:decMat.ink,x,y,z,.41+i*.009,.31+i*.022,.50+i*.019).rotation.y=.4-i*.15;
  for(const s of [-1,1]){
   const fin=group(body,.29+s*.33,1.19,-.13);fins.push(fin);
   mesh(fin,geo.flower,decMat.gold,s*.83,.46,.08,1.37,1.55,.32).rotation.z=-s*.74;
   mesh(fin,geo.flower,color,s*.50,.44,.09,1.14,1.33,.45).rotation.z=-s*.47;
  }
  mesh(body,geo.shape,color,.21,1.87,.78,.52,.50,.61);
  mesh(body,geo.box,face,.21,1.67,1.11,.54,.20,.43);
  for(const s of [-1,1]){
   mesh(body,geo.flower,decMat.gold,.21+s*.39,2.08,.46,.22,.82,.19).rotation.z=-s*.26;
   eyes.push(mesh(body,geo.flower,decMat.pale,.20+s*.27,1.94,1.13,.17,.22,.13));
  }
 }else{
  mesh(body,geo.shape,decMat.ink,0,.90,0,.88,1.00,.66);
  mesh(body,geo.post,color,0,1.15,-.04,1.92,1.30,1.57);
  if(bronzed){
   mesh(body,geo.shape,decMat.ink,0,1.78,.24,.67,.52,.56);
   mesh(body,geo.shape,face,0,1.63,.673,.48,.53,.141);
   mesh(body,geo.torus,decMat.gold,0,1.65,.792,.62,.72,.63);
  }else{
   mesh(body,geo.moon,decMat.gold,0,1.44,-.34,moon?1.48:1.08,moon?1.49:1.02,1);
   mesh(body,geo.shape,face,0,1.63,.491,.61,.65,.38);
   const m=moon?decMat.ruby:decMat.pale;
   for(const s of [-1,1]){
    eyes.push(mesh(body,geo.flower,m,s*.25,1.67,.837,.26,.39,.146));
    mesh(body,geo.flower,color,s*.71,1.28,-.21,.52,1.10,.40).rotation.z=-s*.43;
   }
  }
  mesh(tool,geo.post,decMat.ink,0,.64,0,.126,1.82,.128);
  mesh(tool,geo.flower,color,0,1.49,.045,moon?.48:.32,.97,.23);
 }
 return {g,body,hand:tool,eyes,fins,cloth:[],glow:mesh(body,geo.flower,moon?decMat.ruby:decMat.fire,0,.47,.65,.19,.31,.20)};
}
function own(g){
 g.traverse(o=>{if(o.geometry)o.geometry.userData.lateOwned=true;});return g;
}
function unset(g){
 const geom=new Set();
 g.traverse(o=>{if(o.geometry?.userData.lateOwned)geom.add(o.geometry);});
 for(const x of geom)x.dispose();
 g.clear();
}
const extra={
 [CITY]:[
  {id:'ash-sil-a',kind:'ash-ruin',x:-14.9,y:-3.3,z:47.4,dir:.34,scale:1.1},
  {id:'ash-sil-b',kind:'ash-ruin',x:14.3,y:-4.1,z:66.6,dir:-.45,scale:.98},
 ],
 [PEAK]:[
  {id:'peak-sil-a',kind:'sky-temple',x:-42,y:-5.0,z:60.8,dir:.56,scale:.65},
 ],
 [SEA]:[
  {id:'sea-surface-sunken-a',kind:'mirror-roof',x:7.4,y:-.56,z:52.4,dir:.62,scale:.89},
  {id:'sea-surface-sunken-b',kind:'mirror-roof',x:32.2,y:-.57,z:54.6,dir:-.58,scale:.81},
 ],
};
export class LateScene {
 constructor(scene,soft){
  this.scene=scene;this.root=group(scene);this.root.visible=false;this.root.name='Thất Vực';this.soft=this.cpu=!!soft;
  this.visible=false;this.region=null;this.aim=new T.Vector3();this.legacy=null;this.terrainKey='';
 }
 setRenderer(soft){
  if(this.soft===!!soft)return;this.soft=this.cpu=!!soft;
  if(this.current){unset(this.current);this.root.remove(this.current);this.current=null;}
  this.region=null;this.terrainKey='';
  if(!soft)this.releaseLegacy();
 }
 suspendLegacy(){
  if(!this.soft)return;
  const d=this.scene.userData,s=this.legacy??={};
  for(const k of ['floor','regionFloor'])if(d[k]!=null){s[k]=d[k];d[k]=null;}
 }
 releaseLegacy(){
  if(!this.legacy)return;
  for(const k of ['floor','regionFloor'])if(this.legacy[k]!=null&&this.scene.userData[k]==null)this.scene.userData[k]=this.legacy[k];
  this.legacy=null;
 }
 mount(id){
  if(this.current){unset(this.current);this.root.remove(this.current);}
  this.region=id;const map=W.LATE_REGIONS[id],f=fontColors[id],root=this.current=group(this.root);
  this.geo=[];this.fx=[];this.actor=[];this.fighter=new Map();this.terrainKey='';this.live=null;
  const slot=(kind,a,g,details={})=>{
   const b={...a,...details,kind,g};
   this.geo.push(b);return b;
  };
  for(const a of map.rooms){
   const o=group(root);
   slot('room',a,o,{r:a.r+.64,ry:f.height*.75,a});
   overland(map,root,a,(x,y,z,r,ry)=>{
    const m=group(root);slot('scenery',{x,y,z,r,ry,id:a.id},m);
    return patch(m);
   });
  }
  for(const a of map.routes){
   const o=group(root),l=a.points.length,x=a.points.reduce((s,b)=>s+b[0]/l,0),z=a.points.reduce((s,b)=>s+b[1]/l,0),
    y=a.points.reduce((s,b)=>s+b[2]/l,0),r=max(...a.points.map(b=>D(x,z,b[0],b[1])))+a.w,ry=max(1,...a.points.map(b=>abs(y-b[2])));
   slot('route',{x,y,z,r,ry,id:a.id},o,{a});
  }
  for(const a of [...map.props,...(extra[id]??[])]){
   const k=lateArtKind(a.kind);if(!k)continue;
   const o=own(decorateLate(k,{quality:this.soft?'lite':'full'}));o.position.set(a.x,a.y,a.z);o.rotation.y=a.dir??0;o.scale.setScalar(a.scale??1);root.add(o);
   o.updateMatrixWorld(true);const b=objectBounds(o);
   const node=slot('prop',a,o,{...b,scenic:extra[id]?.some(x=>x.id===a.id)??false});
   if(id===SEA&&reflectedKinds.has(k)&&a.y>-2.1){
    const r=own(mirrorCopy(root,o,waterY));node.mirror=r;
    if(k==='mirror-roof'){
     const surface=node.wake=group(root),f=patch(surface),N=this.soft?11:18;
     for(const side of [-1,1]){
      const yaw=a.dir??0,radius=(a.scale??1)*1.94,x=a.x+side*radius*cos(yaw),z=a.z-side*radius*sin(yaw);
      for(let j=0;j<N;j++){
       if(j%4===1)continue;
       const t=(j+.25)*TAU/N,u=(j+1)*TAU/N,rr=(a.scale??1)*(.67+.10*sin(j)),sw=waterY+.030;
       f.quad(pos(x,sw,z,rr,t),pos(x,sw,z,rr-.031,t),pos(x,sw,z,rr-.047,u),pos(x,sw,z,rr,u),0x6fabb8,2);
      }
     }
     f.done();own(surface);
    }
   }
  }
  const B=map.bounds,l=l=>l-8,step=15.5;
  for(let x=l(B.minX);x<B.maxX+8;x+=step)for(let z=l(B.minZ);z<B.maxZ+8;z+=step){
   const o=group(root),q=patch(o);
   if(id===SEA)waterCell(q,id,x,z,step,-10.6,false);
   waterCell(q,id,x,z,step,f.pool,id===SEA);q.done();own(o);
   slot('flood',{x:x+step*.5,z:z+step*.5,y:f.pool,r:step*.73,id:'sea'},o);
  }
  const markers=[...map.findings];
  for(const a of markers){
   const o=paintedStand(root,a);slot('mark',{...a,r:1.19,id:a.id},o,{a});
  }
  for(const a of map.actors){const o=skin(root,a,id);this.actor.push({o,a});}
  for(const a of map.fighters){const o=skin(root,a,id);this.fighter.set(a.id,{a,o});}
  for(const [x,z,r,y] of map.solids){
   if(map.props.some(a=>D(x,z,a.x,a.z)<1.7&&abs(a.y-y)<.92))continue;
   const o=group(root),g=patch(o);g.rock(x,y-.044,z,r*.97,r*1.20,f.skirt,x*.39+z*.26);g.done();own(o);
   slot('rock',{x,y:y+.59*r,z,r:r*1.10,id:'solid'},o);
  }
  this.focus=group(root);const ring=new T.RingGeometry(.72,.786,27),alpha=new T.MeshBasicMaterial({color:0xf8dbab,transparent:true,opacity:.81,depthWrite:false,side:T.DoubleSide,toneMapped:false});
  mesh(this.focus,ring,alpha,0,.025,0).rotation.x=-PI/2;
  this.focusGlint=mesh(this.focus,geo.flower,decMat.pale,0,1.54,0,.19,.35,.15);
  own(this.focus.children[0]);this.focus.visible=false;
 }
 floorGeometry(view,height){
  const M={room:ids(view.rooms),route:ids(view.routes)},key=[...M.room,...M.route].join('/');
  if(key===this.terrainKey)return;
  this.terrainKey=key;
  for(const b of this.geo)if(b.kind==='terrain'){unset(b.g);this.current.remove(b.g);}
  this.geo=this.geo.filter(b=>b.kind!=='terrain');
  this.geo.push(...tiles(this.current,view,height,this.region,this.soft));
  for(const b of this.geo){
   if(b.kind!=='room'&&b.kind!=='route')continue;
   unset(b.g);
   if(!M[b.kind].has(b.id))continue;
   const g=patch(b.g);
   if(b.kind==='room')ground(g,b.a,this.region,height);
   else road(g,b.a,this.region,this.soft,height);
   g.done();own(b.g);
  }
 }
 update(run,cam,t=run?.time??0){
  this.frame(run,{camera:cam},t,0,run?.realm==='late');
 }
 frame(run,stage,t=0,dt=0,show=true){
  const w=normalized(run?.late??run?.profile?.late),view=show&&w&&W.lateScene?W.lateScene(w):null;
  if(!view){
   this.visible=this.root.visible=false;this.releaseLegacy();delete this.scene.userData.lateFloorY;return;
  }
  const height=(x,z)=>W.lateHeightAt(x,z,w);
  return this.frameView(view,run,stage,t,height);
 }
 // A render-only view, useful for offscreen gallery checks with no save edits.
 frameView(view,run,stage,t,height){
  const id=view.id??view.region;if(!Object.hasOwn(W.LATE_REGIONS,id))return false;
  if(this.region!==id)this.mount(id);
  this.visible=this.root.visible=true;this.suspendLegacy();
  const pos=run.player??{x:run.x??0,z:run.z??0},y=run.floorY??pos.y??height(pos.x,pos.z),p={x:pos.x,z:pos.z,y};
  this.scene.userData.lateFloorY=y;this.currentPlayer=p;this.submerged=id===SEA&&y<waterY-1.35;
  const cam=stage.camera,visible=b=>VISIBLE(this.aim,b,cam,this.soft);
  if(this.live!==view){
   this.live=view;
   this.av={room:ids(view.rooms),route:ids(view.routes),prop:ids(view.props),mark:ids([...(view.markers??view.findings??[]),...(view.portals??[])]),
    actor:ids(view.actors),fighter:ids(view.fighters)};
   this.marks=new Map([...(view.findings??[]),...(view.portals??[])].map(a=>[a.id,a]));
   this.floorGeometry(view,height);
   for(const b of this.geo)if(b.kind==='mark'&&this.av.mark.has(b.id))b.g.position.y=height(b.x,b.z);
  }
  for(const b of this.geo){
   const k=b.kind,on=this.av[k]?.has(b.id)??true,scenery=k==='scenery',seaCull=k==='flood'&&this.submerged;
   b.g.visible=(scenery?this.av.room.has(b.id):on||b.scenic)&&visible(b);
   if(b.g.visible&&cam&&scenery&&cover(b,p,cam))b.g.visible=false;
   if(b.g.visible&&cam&&k==='prop'){
    const near=D(cam.position.x,cam.position.z,b.x,b.z);
    if(near<b.r*.38&&cover(b,p,cam))b.g.visible=false;
   }
   if(k==='flood'&&id===SEA)for(const o of b.g.children)if(o.material===water)o.visible=!seaCull;
   if(b.mirror)b.mirror.visible=b.g.visible&&!this.submerged;
   if(b.wake)b.wake.visible=b.g.visible&&!this.submerged;
   if(k==='mark'&&b.g.visible){
    const a=this.marks.get(b.id),jewel=b.g.children.at(-1);
    if(a?.kind==='portal'&&jewel)jewel.material=a.open===false?decMat.rock:decMat.pale;
   }
  }
  for(const {a,o} of this.actor){
   const y0=height(a.x,a.z);
   o.g.visible=this.av.actor.has(a.id)&&visible({x:a.x,y:y0+1,z:a.z,r:1.53});
   if(o.g.visible){o.g.position.set(a.x,y0,a.z);o.g.rotation.y=D(p.x,p.z,a.x,a.z)<5.3?Math.atan2(p.x-a.x,p.z-a.z):(a.dir??0);}
  }
  for(const {o} of this.fighter.values())o.g.visible=false;
  for(const e of run.enemies??[]){
   const x=this.fighter.get(e.id);if(!x)continue;
   const {o,a}=x,focused=a.role?.includes('lord')||a.role?.includes('king'),h=height(e.x,e.z),age=(run.time??t)-(e.lastHit??-30);
   o.g.visible=(e.hp>0||age<1.08)&&visible({x:e.x,y:h+1.15,z:e.z,r:focused?4.12:2.25});
   if(!o.g.visible)continue;
   const w=e.action==='wind'?clamp((e.clock??0)/max(e.duration??1,.01)):0;
   o.g.position.set(e.x,h+(a.id==='chained-dragon'?.29:e.kind==='spirit'?.16:0)+.029*sin(t*3.48+a.x),e.z);
   o.g.rotation.y=e.dir??0;const scale=focused?1.32:1;
   o.g.scale.setScalar(scale*(e.hp>0?1:max(.12,1-age)));
   o.body.rotation.set(-.22*w,.09*w+.036*sin(t*2.11+a.z),e.action==='stun'?.33:-.066*w);
   o.body.scale.setScalar(e.hp>0?1+.10*w:.94);
   if(o.hand){o.hand.position.set(e.kind==='non'?.67:-.73,.70+.29*w,.29+.48*w);
    o.hand.rotation.set(.66*w,-.33*w,-.31+.94*w);}
   if(o.fins)for(const [j,m] of o.fins.entries())m.rotation.z=(j?1:-1)*(.34*sin(t*3.63)+.56*w);
   if(o.eyes)for(const m of o.eyes)m.material=e.phase>1||e.cue?decMat.ruby:decMat.pale;
  }
  const k=run.interaction;
  this.focus.visible=!!k&&Number.isFinite(k.x)&&Number.isFinite(k.z);
  if(this.focus.visible){
   const y0=height(k.x,k.z);this.focus.position.set(k.x,y0,k.z);this.focusGlint.rotation.y=t*1.30;
   this.focusGlint.position.y=1.57+.079*sin(t*3.17);
  }
  return true;
 }
 atmosphere(stage,run,t){
  if(!this.visible||!stage.g)return;
  const g=stage.g,W=stage.w,H=stage.h,p=this.currentPlayer,id=this.region,F=fontColors[id];
  if(!W||!H)return;
  g.save();g.globalCompositeOperation='lighter';
  const n=this.soft?24:41;
  for(let j=0;j<n;j++){
   const x=W*((j*.618033+t*.006*(j%4)-.019*sin(t*.83+j)+4)%1);
   const y=H*((j*.3269+t*.015*(id===CITY?-2:id===DEEP?1:-.37)*((j%5)+1)+4)%1);
   const a=j%5===0;
   const col=id===CITY?(a?'#f9a26273':'#d481624b'):id===PEAK?(a?'#fbeeaf55':'#b7eceb42'):
    id===SEA?'#97fbff41':id===DEEP?'#c69cee49':a?'#ffe5bd66':'#fdb4d34c';
   g.fillStyle=col;g.fillRect(x,y,a?2.19:1.21,a?2.32:1.31+j%3*.47);
  }
  if(stage.point){
   if(this.focus.visible){
    const a=this.focus.position,v=stage.point(a.x,a.y+1.58,a.z);
    if(v)glow(g,...v,H*.04,F.glow);
   }
   for(const b of this.geo){
    if(b.kind!=='prop'||b.scenic||!b.g.visible||D(b.x,b.z,p.x,p.z)>10.3)continue;
    const v=stage.point(b.x,b.y+.27,b.z);
    if(v)glow(g,...v,H*(this.submerged?.066:.036),F.glow);
   }
  }
  g.restore();
  if(this.submerged){
   const fill=g.createLinearGradient(0,0,0,H);
   fill.addColorStop(0,'#22669c35');fill.addColorStop(.40,'#36528211');fill.addColorStop(1,'#122a4d20');
   g.fillStyle=fill;g.fillRect(0,0,W,H);
  }
 }
 drawAir(ctx,camera,run,t=run?.time??0){
  this.atmosphere({g:ctx,w:ctx.canvas.width,h:ctx.canvas.height,camera},run,t);
 }
}
