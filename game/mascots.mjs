import * as T from './three.mjs';
// Procedural silhouettes and colours based on VNBot’s Chưng and Sen.
function roundShape(w,d,r){let a=-w/2,b=-d/2,c=w/2,e=d/2,s=new T.Shape();s.moveTo(a+r,b);s.lineTo(c-r,b);s.quadraticCurveTo(c,b,c,b+r);s.lineTo(c,e-r);s.quadraticCurveTo(c,e,c-r,e);s.lineTo(a+r,e);s.quadraticCurveTo(a,e,a,e-r);s.lineTo(a,b+r);s.quadraticCurveTo(a,b,a+r,b);return s;}
const std=(color,roughness=.82,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
const basic=(color)=>new T.MeshBasicMaterial({color});

function mesh(p,g,m,x=0,y=0,z=0,sx=1,sy=sx,sz=sx){let o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);p.add(o);return o;}
function extrude(s,depth,bevel){let o=new T.ExtrudeGeometry(s,{depth,bevelEnabled:!!bevel,bevelSegments:2,bevelSize:bevel,bevelThickness:bevel,curveSegments:5});o.translate(0,0,-depth/2);return o;}
const mainBody=extrude(roundShape(1.34,1.19,.22),.94,.13);
const strapV=extrude(roundShape(.139,1.15,.023),1.209,.019);
const strapH=extrude(roundShape(1.32,.127,.043),1.186,.021);
const footGeo=extrude(roundShape(.24,.155,.07),.51,.058);
const eyeGeo=extrude(roundShape(.092,.225,.044),.037,.011);
function petal(draw){const shape=new T.Shape(),f=(x,y)=>[(x-128)*.0098,(122-y)*.0098];const t={m:(x,y)=>shape.moveTo(...f(x,y)),c:(a,b,c,d,e,g)=>shape.bezierCurveTo(...f(a,b),...f(c,d),...f(e,g)),z:()=>shape.closePath()};draw(t);return shape;}
const lotus=petal(p=>{p.m(128,40);p.c(150,62,178,78,196,120);p.c(210,160,196,206,128,206);p.c(60,206,46,160,60,120);p.c(78,78,106,62,128,40);p.z();});
const leafCenter=petal(p=>{p.m(128,72);p.c(160,94,176,130,168,168);p.c(160,196,96,196,88,168);p.c(80,130,96,94,128,72);p.z();});
const leafSide=petal(p=>{p.m(60,120);p.c(80,140,96,172,100,204);p.c(70,200,52,184,52,158);p.c(52,142,55,130,60,120);p.z();});
function loft(shape,ys=.98,zmax=.47){
 const pts=shape.getSpacedPoints(36).slice(0,-1),layers=[[-.95,.53],[-.78,.80],[-.46,.95],[0,1],[.47,.96],[.78,.83],[.96,.60],[1,.30]],p=[],ix=[];
 for(let n=0;n<layers.length;n++)for(let j=0;j<pts.length;j++){let [z,k]=layers[n],pt=pts[j], hi=Math.max(0,Math.min(1,(pt.y-.11)/.73)),taper=(.98-.70*(hi*hi*(3-2*hi)));p.push(pt.x*k,pt.y*(.73+.27*k)*ys,z*zmax*taper);}
 const L=pts.length;
 for(let i=0;i<layers.length-1;i++)for(let j=0;j<L;j++){let a=i*L+j,b=i*L+(j+1)%L;ix.push(a,b,a+L,b,b+L,a+L);}
 for(const k of [0,layers.length-1]){let a=p.length/3;p.push(0,0,layers[k][0]*zmax*.88);for(let j=0;j<L;j++){let b=k*L+j,c=k*L+(j+1)%L;ix.push(a,k?c:b,k?b:c);}}
 const m=new T.BufferGeometry();m.setAttribute("position",new T.Float32BufferAttribute(p,3));m.setIndex(ix);m.computeVertexNormals();return m;
}
const senBody=loft(lotus);
const frontPetal=extrude(leafCenter,.071,.019),sidePetal=extrude(leafSide,.053,.018);
function wrapPetal(src,side){
 const g=src.clone(),a=g.attributes.position;
 for(let i=0;i<a.count;i++){
   let x=a.getX(i)*.965,y=a.getY(i)*.955,z=a.getZ(i),hi=Math.max(0,Math.min(1,(y-.11)/.73));
   const bulk=(.98-.70*(hi*hi*(3-2*hi)));
   const profile=side?.326-.21*Math.max(0,Math.abs(x)-.35):.407-.08*Math.abs(x);
   a.setXYZ(i,x,y,z*.52+profile*bulk);
 }
 g.computeVertexNormals();return g;
}
const frontWrap=wrapPetal(frontPetal,false),sideWrap=wrapPetal(sidePetal,true);
const beltH=extrude(roundShape(1.615,1.228,.148),.102,.008).rotateX(-Math.PI/2);
const beltV=extrude(roundShape(1.228,1.46,.139),.126,.008).rotateY(Math.PI/2);
export function mascot(parent,sen=false){
 const group=new T.Group();parent.add(group);const shell=std(sen?0xf192a0:0x78823f,.58);const foot=std(sen?0xca7883:0x596536);const leaf=std(0xe0bd72,.53,.1),eye=basic(0x13131b);
 const body=new T.Group();group.add(body);const cy=sen?1.017:.91;
 if(sen)shell.side=T.DoubleSide;
 mesh(body,sen?senBody:mainBody,shell,0,cy);
 if(!sen){
  const ribbon=std(0xe2c98a,.55,.08);
  mesh(body,beltV,ribbon,0,.91,0);
  mesh(body,beltH,ribbon,0,.71,0);
 }else{
  const pale=std(0xffb6ba,.58),lobes=std(0xd66881,.63);pale.side=lobes.side=T.DoubleSide;
  for(const face of [-1,1]){
    mesh(body,frontWrap,pale,0,cy,0,1,1,face);
    mesh(body,sideWrap,lobes,0,cy,0,1,1,face);
    mesh(body,sideWrap,lobes,0,cy,0,-1,1,face);
  }
 }
 const feet=[-.35,.35].map(x=>mesh(group,footGeo,foot,x,.148,.055));
 for(const x of [-.225,.225])mesh(body,eyeGeo,eye,x,sen?.772:1.012,sen?.459:.646);
 return {group,body,feet};
}
// Spear and blade silhouettes are intentionally asymmetric to telegraph direction.
const cube=new T.BoxGeometry(), gem=new T.OctahedronGeometry(.5,0), tube=new T.CylinderGeometry(.5,.5,1,8);
const bronze=std(0x9b623c,.4,.6),gold=std(0xefd090,.46,.45),ink=std(0x182435,.53,.36);
const fire=basic(0xffdca5),edge=basic(0xf0fff4),rune=basic(0x73ffe0),velvet=std(0x8c263f,.66,.03);
const silks=[std(0x942b39),std(0xb3333e),std(0xd1534b),std(0xec7954)];
const sculpt=(points,d=.045,r=.012)=>{let s=new T.Shape();points.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();return extrude(s,d,r)};
const blade=sculpt([[-.088,0],[.116,0],[.12,1.07],[.045,1.43],[-.19,1.95],[-.06,1.31]]);
const breath=sculpt([[.071,.18],[.142,1.15],[.033,1.48],[-.19,1.95],[.072,1.28]],.012,0);
const bladeDark=std(0x46a6a0,.27,.65);
const spear=sculpt([[-.073,.12],[-.23,.53],[-.13,1.2],[.29,1.88],[.07,1.12],[.23,.68],[.12,.39],[.02,.09]],.062);
const spearGlow=sculpt([[-.24,.54],[-.145,1.21],[.298,1.9],[-.055,1.14],[-.15,.62]],.018,0);
export function blades(parent,sen){
 const g=new T.Group();parent.add(g);
 if(!sen){
  mesh(g,tube,ink,0,-.27,0,.092,.58,.092);
  mesh(g,tube,bronze,0,.04,0,.51,.062,.21);
  mesh(g,tube,fire,0,.081,0,.46,.036,.19);
  mesh(g,gem,gold,0,-.54,0,.21,.24,.21);
  mesh(g,blade,bladeDark);mesh(g,breath,edge,0,0,0,1,1,4.8);
  mesh(g,gem,rune,0,.24,0,.13,.25,.13);
 }else{
  mesh(g,tube,ink,0,-.84,0,.109,2.9,.109);
  for(const y of [-2.24,-1.6,-1.5,-.78,-.72,-.32,-.24,.31])mesh(g,tube,bronze,0,y,0,.138,.052,.138);
  mesh(g,gem,fire,0,-2.34,0,.179,.384,.179);
  mesh(g,spear,std(0x85343c,.43,.31),0,.33,0);mesh(g,spearGlow,basic(0xffad7b),0,.33,0,1,1,4.5);
  mesh(g,tube,gold,0,.36,0,.38,.07,.38);
  for(const j of [-1,1])mesh(g,gem,gold,j*.136,.53,0,.18,.56,.155).rotation.z=-.38*j;
 }
 return g;
}
function silk(parent){
 const knots=[];let p=parent;
 for(let i=0;i<7;i++){
  const knot=new T.Group();p.add(knot);knot.position.z=i?-.284:0;
  const o=mesh(knot,cube,silks[Math.floor(i/2)],0,0,-.152,.236*(1-.084*i),.044,.32);
  if(i===4)mesh(knot,cube,fire,0,.022,-.138,.155,.008,.031);
  knots.push(knot);p=knot;
 }
 return knots;
}
// A petal is a folded, double-layer shell: both its rim and underside are visible.
function leafMesh(){
 const xyz=[],ind=[],rows=10,w=5;
 for(let face=0;face<2;face++){
  for(let j=0;j<=rows;j++)for(let i=0;i<w;i++){
   const t=j/rows,u=2*i/(w-1)-1;
   xyz.push(.55*u*(.05+Math.sin(t*Math.PI)**.67),t*2.19,
    -.24*u*u*Math.sin(t*Math.PI)+.38*Math.sin(t*3.92)-.033*face);
  }
  const off=face*(rows+1)*w;
  for(let j=0;j<rows;j++)for(let i=0;i<w-1;i++){
   const k=off+j*w+i;ind.push(k,k+1,k+w,k+1,k+w+1,k+w);
  }
 }
 const offset=(rows+1)*w;
 for(const i of [0,w-1])for(let j=0;j<rows;j++){
  const k=j*w+i;ind.push(k,k+w,k+offset,k+w,k+w+offset,k+offset);
 }
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(ind);g.computeVertexNormals();return g;
}
export function castActors(scene){
 const hero=new T.Group(),queen=new T.Group();scene.add(hero,queen);
 const chung=mascot(hero),sen=mascot(queen,true);
 const sword=blades(hero,false),staff=blades(queen,true);
 hero.scale.setScalar(.865);queen.scale.setScalar(1.32);
 // A knotted red sash. Keep the pale bánh chưng binding unobstructed at the front.
 const knot=mesh(chung.body,gem,velvet,.43,1.26,-.63,.37,.32,.23);knot.rotation.z=.4;
 const thread=silk(chung.body);thread[0].position.set(.43,1.27,-.63);
 mesh(chung.body,gem,gold,.44,1.27,-.71,.129,.19,.092);
 const petalGeo=leafMesh(),wings=[],halo=new T.Group();queen.add(halo);
 const deep=std(0x812849,.48,.26),rose=std(0xc3546d,.41,.24),tip=std(0xf5b07c,.48,.16);
 for(const m of [deep,rose,tip])m.side=T.DoubleSide;
 for(let i=-3;i<=3;i++){
  let g=new T.Group();queen.add(g);g.position.set(0,.76,-.48);
  const age=Math.abs(i),scale=1-age*.055;
  const pet=mesh(g,petalGeo,age%2?deep:rose,0,.39,-.16,scale,scale,1);
  mesh(g,petalGeo,age%2?rose:deep,0,.64,-.11,.58*scale,.75*scale,.90);
  mesh(g,gem,tip,0,2.61*scale,-.35,.12,.24,.09);wings.push(g);
 }
 // Lunar diadem and a constellation of ceremonial hairpins.
 const circ=mesh(halo,new T.TorusGeometry(1.55,.024,4,72),gold,0,0,0);
 for(let i=0;i<16;i++){
  const a=i*Math.PI/8;let o=mesh(halo,gem,i%2?bronze:fire,1.56*Math.sin(a),1.56*Math.cos(a),0,.09,i%4?.15:.31,.08);o.rotation.z=-a;
 }
 halo.position.set(0,1.57,-.92);
 for(const i of [-1,1]){
  mesh(sen.body,gem,gold,.65*i,1.07,-.07,.175,.32,.11).rotation.z=.23*i;
  mesh(sen.body,tube,bronze,.676*i,.758,-.075,.024,.42,.024);
  mesh(sen.body,gem,fire,.676*i,.54,-.075,.08,.21,.08);
 }
 return {hero,queen,chung,sen,sword,staff,thread,wings,halo,deep,rose};
}
const ball=new T.SphereGeometry(1,16,10), bent=new T.CylinderGeometry(.5,.5,1,10);
const knee=std(0x72584a,.54), cobalt=std(0x4d5a80,.53,.12), scarfA=std(0x1c2745,.95), scarfB=std(0xbbc3df,.85);
const robe=std(0xf1e6cf,.67), lead=std(0x596643,.67), darkEye=basic(0x0a1222);
robe.side=T.DoubleSide;cobalt.side=T.DoubleSide;
const aodaiRound=petal(p=>{p.m(128,66);p.c(174,66,200,124,202,166);p.c(204,202,178,208,128,208);p.c(78,208,52,202,54,166);p.c(56,124,82,66,128,66);p.z();});
const ranRound=petal(p=>{p.m(54,190);p.c(46,116,80,70,128,70);p.c(176,70,210,116,202,190);p.c(200,208,56,208,54,190);p.z()});
const aoBody=loft(aodaiRound,1.04,.455),ranBody=loft(ranRound,1.04,.491);
const threadTone=new T.Color();
function gingham(){
 const geo=new T.BufferGeometry(),position=[],colors=[];
 const shell=new T.Mesh(ranBody,new T.MeshBasicMaterial({side:T.DoubleSide}));
 const ray=new T.Raycaster(),o=new T.Vector3(),d=new T.Vector3();
 const rows=Array.from({length:4},(_,k)=>Array.from({length:32},(_,i)=>{
  const a=i*Math.PI/16,x=Math.sin(a),z=Math.cos(a),y=.55+k*.084+.055*x*x;
  o.set(x*2,y-1.01,z*2);d.set(-x,0,-z);ray.set(o,d);
  const hit=ray.intersectObject(shell,false)[0];
  return hit?[hit.point.x+x*.037,y,hit.point.z+z*.037]:[x*.746,y,z*.511];
 }));
 const ring=(i,j)=>rows[j][i%32];
 for(let j=0;j<3;j++)for(let i=0;i<32;i++){
  const a=ring(i,j),b=ring(i+1,j),c=ring(i+1,j+1),d=ring(i,j+1);
  const k=(i%2)+(j%2),v=threadTone.setHex(k===2?0xdef0e8:k===1?0x758797:0x192a44);
  position.push(...a,...b,...d,...b,...c,...d);for(let u=0;u<6;u++)colors.push(v.r,v.g,v.b);
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(position,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();return geo;
}
const scarf=gingham(),scarfMat=new T.MeshStandardMaterial({roughness:.88,side:T.DoubleSide,vertexColors:true});
const goldCollar=new T.TubeGeometry(new T.CatmullRomCurve3([[-.57,.79,.264],[-.42,.69,.385],[0,.644,.471],[.42,.69,.385],[.57,.79,.264]].map(p=>new T.Vector3(...p))),22,.034,6,false);
const eyes=(p,x,y,z,s=1,c=darkEye)=>{
 for(const i of [-1,1])mesh(p,eyeGeo,c,x+i*.22*s,y,z,s,s,s);
};
export function fieldActor(parent,kind){
 const g=new T.Group(),body=new T.Group(),complements=new T.Group();g.add(body,complements);parent.add(g);
 let hand=null,cloth=[],feet=[],glow=null;
 const f=(mm,x=.35,y=.152,z=.14)=>{for(const i of [-1,1])feet.push(mesh(g,footGeo,mm,i*x,y,z))};
 if(kind==='non'){
  const husk=std(0x93a460,.60),rice=std(0xcaa260,.77,.02),lip=std(0x895330,.7,.15),plait=std(0xe2bf77,.67);
  mesh(body,ball,husk,0,.805,0,.73,.615,.655);f(lead);eyes(body,0,.918,.597,1.07);
  mesh(body,new T.ConeGeometry(1.145,1.035,28),rice,0,1.84,-.035,1,1,1);
  mesh(body,bent,lip,0,1.329,-.035,2.28,.09,2.28);
  for(let j=0;j<7;j++){
   const u=(j+1)/8,o=mesh(body,new T.TorusGeometry(1.145*(1-u),.015,4,32),j%2?lip:plait,0,1.333+u*1.033,-.035);
   o.rotation.x=Math.PI/2;
  }
  mesh(body,gem,gold,0,2.38,-.035,.14,.25,.14);
  hand=new T.Group();g.add(hand);
  let d=mesh(hand,new T.CylinderGeometry(.69,.69,.145,9),lip,0,.875,0);d.rotation.x=Math.PI/2;
  for(let j=0;j<3;j++){let o=mesh(hand,new T.TorusGeometry(.56-j*.15,.026,5,20),j===0?gold:plait,0,.875,.092);o.rotation.z=j*.4}
  mesh(hand,gem,leafMetal(),0,.875,.135,.30,.40,.13);
  mesh(complements,tube,bronze,.81,.81,.17,.13,1.26,.15).rotation.z=.51;
  mesh(complements,blade,bladeDark,1.02,1.06,.17,.31,.55,.78).rotation.z=.51;
 }else if(kind==='ran'){
  mesh(body,ranBody,cobalt,0,1.01,0,1,1,1);eyes(body,0,1.025,.489,1.02);f(cobalt);mesh(body,scarf,scarfMat);
  let root=new T.Group();root.position.set(.64,.67,-.15);body.add(root);
  for(let j=0;j<8;j++){
   const unit=new T.Group();root.add(unit);if(j)unit.position.z=-.235;
   for(let k=0;k<4;k++){
    const m=(k+j)%2===0?scarfB:scarfA;
    mesh(unit,cube,m,(k%2-.5)*.16,-.04,(-.5-Math.floor(k/2))*.12,.168,.048,.126);
   }
   cloth.push(unit);root=unit;
  }
  mesh(body,gem,gold,.42,.72,.454,.15,.175,.075);
  hand=new T.Group();g.add(hand);
  mesh(hand,tube,ink,0,0,0,.075,2.31,.081);
  mesh(hand,spear,bladeDark,0,.87,0,.43,.69,.97);
  mesh(hand,spearGlow,rune,0,.87,0,.43,.69,2.8);
 }else if(kind==='ao'){
  mesh(body,aoBody,robe,0,1.03,0,1,1,1);
  eyes(body,0,.947,.451,.91);f(robe,.28);
  const brocade=std(0xe2b32e,.55,.29),silk=std(0x9e4856,.65);
  mesh(body,goldCollar,brocade);
  mesh(body,gem,brocade,0,.639,.502,.192,.16,.117);
  for(const i of [-1,1]){
   mesh(body,gem,brocade,i*.86*.14,.643,.472,.242,.156,.048).rotation.z=i*.125;
   mesh(body,cube,silk,i*.49,.53,-.27,.147,.62,.194).rotation.z=-i*.16;
  }
  for(const [x,y] of [[.16,.49],[.22,.34]])mesh(body,gem,brocade,x,y,.432,.061,.064,.033);
 }else if(kind==='lost'){
  const m=std(0x786a94,.57),shade=std(0x222a45,.5);
  mesh(body,ball,m,0,.75,0,.59,.54,.58);eyes(body,0,.80,.55,.87);f(shade,.27);
  mesh(body,ball,shade,0,1.08,-.07,.65,.35,.61);
  hand=new T.Group();g.add(hand);
  mesh(hand,tube,bronze,-.72,.69,.08,.081,1.44,.081);
  glow=mesh(hand,gem,fire,-.72,1.45,.088,.22,.43,.22);
 }else{
  const m=std(0x202c4c,.53,.19),hint=std(0x527d94,.41,.16);
  mesh(body,ball,m,0,.68,0,.64,.61,.55);eyes(body,0,.764,.498,.87,rune);
  mesh(body,gem,hint,0,1.19,-.13,.41,.85,.61);
  for(const i of [-1,1]){const k=mesh(body,gem,hint,i*.494,.64,-.19,.36,.94,.51);k.rotation.z=i*.46}
  const band=mesh(body,new T.TorusGeometry(.59,.021,4,22),rune,0,.39,0);band.rotation.x=Math.PI/2;
  glow=mesh(body,gem,rune,0,.36,.545,.12,.17,.085);
 }
 return {g,body,complements,hand,cloth,feet,glow};
}
function leafMetal(){return std(0x688b68,.32,.55)}
