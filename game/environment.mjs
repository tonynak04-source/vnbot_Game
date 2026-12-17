// Hand-authored scenery in world units. The etched stone floor is painted once;
// the same canvas feeds the Three.js material and the fallback texture sampler.
import * as T from './three.mjs';
import {TAU,clamp} from './combat.mjs';
const sin=Math.sin, cos=Math.cos;
function rng(seed){return ()=>{seed=Math.imul(1664525,seed)+1013904223|0;return (seed>>>0)/4294967296}}
const circle=(g,x,y,r,fill)=>{g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=fill;g.fill()};
const rect=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
function polygon(g,pts,fill){g.beginPath();for(const [x,y] of pts)g.lineTo(x,y);g.closePath();g.fillStyle=fill;g.fill()}
function line(g,pts,color,width=1){g.beginPath();for(const [x,y] of pts)g.lineTo(x,y);g.strokeStyle=color;g.lineWidth=width;g.stroke()}
export function glow(g,x,y,r,color){
 if(!(r>0)||!isFinite(x+y+r))return;
 let a=g.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,color);a.addColorStop(1,color.slice(0,7)+'00');rect(g,x-r,y-r,r*2,r*2,a);
}
export function floorArt(){
 const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=2304;
 const g=canvas.getContext('2d',{willReadFrequently:true}),random=rng(14514);
 const R=606;g.translate(768,768);
 const gold='#bd9152',brass='#866842',bright='#e1b878';
 function belt(r,col,w=1){g.beginPath();g.arc(0,0,r,0,TAU);g.strokeStyle=col;g.lineWidth=w;g.stroke()}
 function orn(n,r,callback){
  g.save();for(let i=0;i<n;i++){g.rotate(TAU/n);g.save();g.translate(0,r);callback(i);g.restore()}g.restore()
 }
 // Mortise-and-tenon bridge.
 rect(g,-179,506,358,940,'#162431');
 for(let i=0;i<17;i++){
  const z=510+55*i;
  for(const x of [-168,-55,58]){
   const block=g.createLinearGradient(x,z,x+109,z+53);
   block.addColorStop(0,['#405457','#30444b','#3b4c50'][Math.floor(3*random())]);block.addColorStop(1,'#263641');
   rect(g,x,z,110,53,block);rect(g,x,z,110,1.8,'#799790');
  }
 }
 for(const x of [-1,1]){
  rect(g,x*151-8,515,16,899,brass);rect(g,x*151-3,515,6,899,'#242321');
  rect(g,x*128,550,2,856,gold);
  for(let i=0;i<9;i++){const y=603+i*98;glow(g,x*152,y,99,'#ffc2765c');polygon(g,[[x*151,y-9],[x*159,y],[x*151,y+9],[x*143,y]],bright)}
  glow(g,x*87,786,111,x<0?'#64ffcd8b':'#ff724177');
  for(const r of [35,30,20]){g.beginPath();g.arc(x*87,786,r,0,TAU);g.lineWidth=1.5;g.strokeStyle=x<0?'#9df7cf':'#ffe3ae';g.stroke()}
  g.save();g.translate(x*87,786);g.rotate(.21);polygon(g,[[-10,8],[0,-19],[10,8],[0,16]],x<0?'#caffdd':'#ffcca1');g.restore();
 }
 circle(g,0,0,R,'#081622');
 const shades=['#25353e','#293d43','#283944','#203440','#35484a','#24373c'];
 for(let j=0;j<8;j++){
  let r=70+j*66,n=(j+2)*5;
  for(let i=0;i<n;i++){
   const a=TAU*(i+.5*(j%2))/n,b=a+TAU/n;
   const l=g.createLinearGradient(cos(a)*r,sin(a)*r,cos(b)*(r+60),sin(b)*(r+60));
   l.addColorStop(0,shades[Math.floor(random()*6)]);l.addColorStop(1,'#182a35');
   g.beginPath();g.arc(0,0,r,a,b);g.arc(0,0,r+64,b,a,true);g.closePath();g.fillStyle=l;g.fill();g.lineWidth=1.9;g.strokeStyle='#0c1b25';g.stroke();
   g.beginPath();g.arc(0,0,r+1,a,b-.006);g.lineWidth=1;g.strokeStyle='#527079';g.stroke();
  }
 }
 // Weathered gilding around a Đông Sơn-inspired sun.
 [80,86,143,152,162,282,294,299,410,419,512,521,532,570,586,598,603].forEach((r,i)=>belt(r,i%2?brass:gold,i%3===0?4:1.7));
 circle(g,0,0,74,'#413c34');circle(g,0,0,58,'#48605b');
 let star=[];for(let i=0;i<28;i++){let r=i%2?19:69;star.push([sin(i*Math.PI/14)*r,cos(i*Math.PI/14)*r])}polygon(g,star,bright);circle(g,0,0,16,'#49422a');circle(g,0,0,9,gold);
 orn(28,110,()=>{
  polygon(g,[[0,-21],[11,-2],[0,28],[-11,-2]],brass);polygon(g,[[0,-14],[6,-2],[0,19],[-6,-2]],'#1a3236');
  line(g,[[-4,-1],[0,-8],[4,-1]],bright,2);
 });
 orn(16,221,(i)=>{
  // Geometric wings, neck and beak of a crane.
  const c=i%2?'#af8952':'#8d734b';
  polygon(g,[[-37,18],[-14,3],[-39,-18],[-19,-14],[3,-1],[17,-17],[45,-14],[24,-11],[12,12],[-7,16]],c);
  polygon(g,[[-22,13],[-9,9],[-17,23],[0,17],[17,24],[8,12]],c);
  line(g,[[-37,26],[-3,26],[10,32],[31,27]],brass,2);
  line(g,[[-38,-24],[-20,-19],[-5,-8]],gold,1.5);
 });
 orn(32,355,()=>{line(g,[[-25,-48],[0,-16],[24,-48]],'#576259',1.8);line(g,[[-25,48],[0,16],[24,48]],'#657366',2.4);circle(g,0,0,5,brass)});
 orn(24,465,(i)=>{
  let c=i%3?'#69583c':'#927348';
  line(g,[[-52,30],[-36,-8],[-4,-14],[0,-36],[4,-14],[36,-8],[52,30]],c,2);
  polygon(g,[[-12,4],[0,-12],[12,4],[0,32]],c);line(g,[[-48,18],[-28,10],[-12,26]],c,2);
 });
 orn(112,551,i=>{polygon(g,[[-13,14],[0,-15],[13,14]],i%2?gold:brass);polygon(g,[[-5,9],[0,-4],[5,9]],'#2b3435')});
 orn(16,559,()=>{glow(g,0,0,129,'#ffb64850');circle(g,0,0,16,'#241c22');circle(g,0,0,12,'#bc9357');circle(g,0,0,8,'#ffdb8b')});
 g.globalCompositeOperation='source-atop';
 for(let j=0;j<130;j++){
  let x=random()*1160-580,z=random()*1980-580;
  glow(g,x,z,33+random()*105,j%3?'#0720284d':'#83c9b51e');
  if(j%3===0){
   let pts=[[x,z]];for(let k=0;k<10;k++){x+=(random()-.4)*26;z+=(random()-.35)*24;pts.push([x,z])}line(g,pts,'#060c1580',1+random()*2);
  }
 }
 for(let j=0;j<27000;j++){
  const x=random()*1260-630,y=random()*2050-610;
  rect(g,x,y,random()*5,random()*1.8,random()>.6?'#ffeeb225':'#0408103a');
 }
 for(let j=0;j<475;j++){
  const a=random()*TAU,r=505*Math.sqrt(random())+37;
  const x=sin(a)*r,z=cos(a)*r;polygon(g,[[x-4,z-2],[x+6,z],[x+3,z+2],[x,z+2]],random()>.5?'#bb7480':'#8e5148');
 }
 glow(g,100,-325,454,'#aeeaf322');g.globalCompositeOperation='source-over';
 return canvas;
}
export function worldFloor(scene,software){
 const canvas=floorArt();
 if(software){
  const pixels=canvas.getContext('2d').getImageData(0,0,1536,2304);
  scene.userData.floor=new Uint32Array(pixels.data.buffer);return;
 }
 const map=new T.CanvasTexture(canvas);map.anisotropy=4;map.colorSpace=T.SRGBColorSpace;
 const floor=new T.Mesh(new T.PlaneGeometry(24,36),new T.MeshBasicMaterial({map,alphaTest:.45,toneMapped:false,fog:false}));
 floor.rotation.x=-Math.PI/2;floor.position.z=6;scene.add(floor);
}
export function paintSky(canvas,red=false){
 const g=canvas.getContext('2d'),random=rng(5010601),w=canvas.width,h=canvas.height;
 const map=g.createLinearGradient(0,0,0,h);
 map.addColorStop(0,red?'#1d0d28':'#061326');map.addColorStop(.32,red?'#9f4259':'#386976');
 map.addColorStop(.48,red?'#ee8860':'#af9984');map.addColorStop(.61,red?'#55293e':'#294b58');map.addColorStop(1,'#0c1720');
 rect(g,0,0,w,h,map);
 for(let i=0;i<430;i++)circle(g,random()*w,h*random()*.39,random()**5*1.3+.3,i%2?'#ffe5a986':'#edf6fe50');
 const x=w*.564,y=h*.265,r=h*.164;
 glow(g,x,y,r*2.45,red?'#fd697fa3':'#ffd38585');
 const gold=red?'#fc8b63':'#f3d39d';
 const sun=g.createLinearGradient(x,y-r,x,y+r);sun.addColorStop(0,red?'#ffe29e':'#fff4ca');sun.addColorStop(1,red?'#ed5346':'#e79c69');
 circle(g,x,y,r,sun);
 g.save();g.clip();
 for(let i=0;i<440;i++){
  const xx=x+(random()*2-1)*r,yy=y+(random()*2-1)*r;
  glow(g,xx,yy,random()*r*.26,red?'#9e243f24':'#843e3421');
 }
 for(let i=0;i<165;i++)rect(g,x+(random()*2-1)*r,y+(random()*2-1)*r,random()*r*.64,random()*2,'#fffae133');
 if(red)circle(g,x+r*.24,y-r*.38,r*.88,'#4d1b30');
 g.restore();
 for(let i=0;i<3;i++){g.strokeStyle=i===0?gold+'88':gold+'44';g.lineWidth=.75;g.beginPath();g.arc(x,y,r*(1.04+i*.09),i*.8,5.2+i*.8);g.stroke()}
 for(let i=0;i<96;i++){
  const a=i*TAU/96,t=r*1.15,d=i%4===0?7:2;
  line(g,[[x+cos(a)*t,y+sin(a)*t],[x+cos(a)*(t+d),y+sin(a)*(t+d)]],gold+'82');
 }
 for(let i=0;i<75;i++){
  const xx=random()*w,yy=(.11+random()*.37)*h,s=h*(.026+random()*.125);
  g.fillStyle=red?'#be73631b':'#a9d2d520';g.beginPath();g.ellipse(xx,yy,s*2,s*.04,-.044,0,TAU);g.fill();
 }
 function temple(x,y,s,c){
  rect(g,x-s*.031,y-s*1.33,s*.062,s*.58,c);
  for(let j=0;j<5;j++){
   const yy=y-j*.195*s,b=s*(.53-j*.064);
   rect(g,x-.48*b,yy-.25*s,.96*b,.265*s,c);
   polygon(g,[[x-b,yy-.29*s],[x-b*.88,yy-.19*s],[x+b*.88,yy-.19*s],[x+b,yy-.29*s],[x+b*.48,yy-.235*s],[x,yy-.40*s],[x-b*.48,yy-.235*s]],c);
   for(let k=-1;k<=1;k++)if(random()<.57)rect(g,x+k*b*.30,yy-s*.15,.027*s,.063*s,'#ffe4a38f');
  }
 }
 const hills=red?['#7d4251','#663749','#50273a','#311d31','#171625']:['#45636a','#355566','#284858','#1a3546','#112535'];
 for(let k=0;k<5;k++){
  const ly=h*(.365+.047*k),cols=hills[k];
  let path=[[0,h]];
  const base=[];
  let fall=0;
  for(let j=0;j<17;j++){let x=(j+random()*.34)/16;let high=(.021+random()*.109)*(1-Math.exp(-((x-.56)**2)/.026)*.70);base.push([x,high,random()*.021+.017])}
  for(let i=0;i<=w;i+=2){
   const u=i/w;
   let y=ly;
   for(let n=0;n<base.length;n++){const [p,high,scale]=base[n];y-=h*high*Math.exp(-(((u-p)/scale)**4))}
   fall=fall*.91+(random()-.51)*1.74;
   y+=fall+1.6*sin(i*.066)+.47*sin(i*.12);
   path.push([i,y]);
   if((i+k*10)%254===0&&k!==4)temple(i,y,h*(.046+.042*random()),cols);
   if(k>1&&random()>.68){
    const d=(random()**2)*12+2;
    polygon(g,[[i-3,y+3],[i,y-d],[i+3,y+4]],cols);
   }
  }
  path.push([w,h]);polygon(g,path,cols);
  for(let i=0;i<32;i++){
   let x=w*random(),z=ly+(.021*random()-.036)*h;
   g.beginPath();g.ellipse(x,z,w*(.024+.11*random()),h*(.0015+.002*random()),.02,0,TAU);g.fillStyle=red?'#ed989420':'#add1c825';g.fill();
  }
 }
 // Lake and distant lamps.
 const lake=g.createLinearGradient(0,.52*h,0,h);lake.addColorStop(0,red?'#3e2433':'#1c3947');lake.addColorStop(1,'#070e19');
 rect(g,0,.54*h,w,h*.46,lake);
 for(let i=0;i<1800;i++){
  let xx=w*random(),yy=h*(.54+random()*.46);
  const glint=Math.abs(xx-x)<(.014+random()*.112)*w;
  rect(g,xx,yy,2+random()*w*.048,.41+random()*.91,glint?(red?'#f982714d':'#fece8d41'):'#83b4b221');
 }
 for(let i=0;i<125;i++){
  let xx=random()*w,yy=h*(.47+random()*.075);circle(g,xx,yy,random()+.4,'#e4c685ad');
  if(i%4===0)glow(g,xx,yy,9,'#ffc1656d');
 }
}
const slab=new T.BoxGeometry(),disc=new T.CylinderGeometry(.5,.55,1,8),sapphire=new T.OctahedronGeometry(.5);
function mesh(group,geo,m,x,y,z,l,h,w){
 const p=new T.Mesh(geo,m);p.position.set(x,y,z);p.scale.set(l,h,w);group.add(p);return p;
}
function block(group,m,...xyz){return mesh(group,slab,m,...xyz)}
const material=(color,metalness=.08,roughness=.66)=>new T.MeshStandardMaterial({color,metalness,roughness});
const brass=material(0xb68b55,.42),stone=material(0x202c38),ink=material(0x132033),wood=material(0x702c2f),light=new T.MeshBasicMaterial({color:0xffdd93});
function lantern(group,x,y,z,s=1){
 const lamp=new T.Group();group.add(lamp);lamp.position.set(x,y,z);lamp.scale.setScalar(s);
 mesh(lamp,disc,ink,0,.10,0,.59,.20,.59);mesh(lamp,disc,brass,0,.22,0,.44,.08,.44);
 mesh(lamp,disc,stone,0,.51,0,.26,.53,.26);mesh(lamp,disc,brass,0,.79,0,.55,.1,.55);
 mesh(lamp,disc,light,0,1.05,0,.389,.44,.389);
 mesh(lamp,new T.CylinderGeometry(.1,.39,.22,6),ink,0,1.38,0,1,1,1);
 mesh(lamp,sapphire,brass,0,1.55,0,.12,.22,.12);
 for(let i=0;i<4;i++)block(lamp,wood,.2*sin(i*TAU/4),1.05,.2*cos(i*TAU/4),.025,.46,.025);
 return lamp;
}
function ancestralGate(){
 const group=new T.Group();
 for(const i of [-1,1]){
  const x=i*3.05;
  mesh(group,disc,wood,x,2.19,0,.63,4.38,.63);
  for(const [y,r,h,m] of [[.22,1.01,.53,stone],[.56,.86,.18,brass],[.82,.74,.42,ink],[1.04,.73,.10,brass],[3.57,.77,.17,brass],[3.84,.92,.32,wood],[4.08,1.16,.15,ink]])mesh(group,disc,m,x,y,0,r,h,r);
  block(group,wood,x,4.51,0,.34,.85,1.6);block(group,brass,x,4.75,0,.43,.107,1.66);
  let bar=block(group,wood,x-i*.46,3.71,0,.12,1.28,.29);bar.rotation.z=-i*.76;
  const k=i*2.59;
  block(group,brass,k,3.33,0,.038,1.69,.038);
  mesh(group,disc,light,k,2.41,.01,.35,.59,.35);
  for(const y of [2.09,2.71])mesh(group,disc,wood,k,y,.01,.34,.079,.34);
  block(group,wood,k,1.94,0,.06,.26,.06);
 }
 block(group,wood,0,4.04,0,8.35,.32,.55);block(group,brass,0,3.91,.3,8.5,.075,.08);
 for(let s=0;s<2;s++){
  const n=20;let wide=4.45-s*.74;
  for(let i=0;i<n;i++){
   const x=-wide+i*2*wide/n,f=x=>4.44+s*.58+.785*(x/wide)**6;
   const dx=wide*2/n,dy=f(x+dx)-f(x),y=f(x)+dy/2;
   for(const [off,z,m,h,b] of [[0,0,ink,.34,1.88-s*.45],[-.113,.93-s*.225,brass,.066,.1]]){
    let o=block(group,m,x+dx*.5,y+off,z,Math.hypot(dx,dy)+.05,h,b);o.rotation.z=Math.atan2(dy,dx);
   }
  }
 }
 block(group,ink,0,4.68,0,5.5,.57,.8);
 mesh(group,sapphire,brass,0,5.27,.06,.48,.80,.38);
 block(group,brass,0,4.04,.39,1.91,.66,.16);block(group,ink,0,4.04,.49,1.79,.55,.08);
 for(let i=-1;i<2;i++)block(group,light,i*.42,4.04,.54,.17,.17,.02).rotation.z=Math.PI/4;
 return group;
}
export function structures(scene){
 let all=[];
 const add=(obj,x,z,r,gate=false)=>{scene.add(obj);obj.position.set(x,0,z);all.push({obj,x,z,r,gate});return obj};
 for(let i=0;i<16;i++){
  const t=TAU*i/16;if(i===0||i===8)continue;
  const x=8.73*sin(t),z=8.73*cos(t);add(lantern(new T.Group(),0,0,0,i%2?.84:1.18),x,z,.72);
  if(i%2===0){
   let p=new T.Group();add(p,x*1.14,z*1.14,1.6);const h=3.2+.6*(i%3);
   mesh(p,disc,stone,0,h*.5-.47,0,.57,h+1,.57);
   mesh(p,disc,brass,0,h-.22,0,.66,.10,.66);
   mesh(p,sapphire,brass,0,h+.13,0,.31,.51,.31);
   const flag=block(p,wood,0,h-.97,0,.102,1.39,.96);flag.rotation.y=t;
   const seal=block(p,brass,0,h-.92,0,.118,.37,.37);seal.rotation.y=t;seal.rotation.x=.77;
  }
 }
 for(let i=0;i<5;i++)for(const s of [-1,1]){
  let z=9.66+i*2.72;
  add(lantern(new T.Group(),0,0,0,.87),s*2.55,z,.72);
  block(scene,stone,s*2.69,.107,z,.13,.24,2.71);
 }
 for(const z of [8.74,-9.65]){
  const gate=add(ancestralGate(),0,z,4.4,true);
  if(z<0)gate.scale.setScalar(1.41);
 }
 return all;
}
