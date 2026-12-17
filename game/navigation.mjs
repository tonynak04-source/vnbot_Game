import {drawLateMap} from './late-navigation.mjs';
import {lateLowerScene} from './late-world.mjs';
import {drawForestMap} from './forest-navigation.mjs';
import {chuongEntrance} from './chuong-world.mjs';
import {sites,roads,actors,findings} from './region.mjs';
import {cryptBounds,cryptRooms,cryptRoutes,activeRoute,cryptFindings,surface3,caveVariant,subFighters} from './undercrypt.mjs';
const {PI}=Math;
const tau=PI*2;
function marker(g,x,y,r,color,shape){
 g.fillStyle=color;g.strokeStyle='#101919';g.lineWidth=1.7;g.beginPath();
 if(shape==='round')g.arc(x,y,r,0,tau);
 else {g.moveTo(x,y-r);g.lineTo(x+r,y);g.lineTo(x,y+r);g.lineTo(x-r,y);g.closePath()}
 g.fill();g.stroke()
}
export function drawMap(canvas,run,full=false,yaw=0){
 if(run.realm==='late')return drawLateMap(canvas,run,full,yaw);
 if(run.realm==='chuong')return drawForestMap(canvas,run,full,yaw);
 const p=run.player,q=run.profile,w=canvas.width,h=canvas.height,g=canvas.getContext('2d'),crypt=run.realm==='crypt';
 if(!g)return;
 const d=crypt?cryptBounds:{minX:-52.5,maxX:52.5,minZ:-11,maxZ:82};
 let sx=full?w/(d.maxX-d.minX):w/47,sz=full?h/(d.maxZ-d.minZ):h/35;
 const minX=full?d.minX:p.x-23.5,minZ=full?d.minZ:p.z-20;
 const tx=x=>(x-minX)*sx,tz=z=>(z-minZ)*sz;
 const loc=(x,z)=>[tx(x),tz(z)];
 const shade=g.createLinearGradient(0,0,0,h);shade.addColorStop(0,crypt?'#342942':'#253334');shade.addColorStop(1,'#101b22');
 g.fillStyle=shade;g.fillRect(0,0,w,h);
 for(let x=-75;x<60;x+=5){g.beginPath();g.moveTo(tx(x),0);g.lineTo(tx(x),h);g.strokeStyle='#adc7bc14';g.lineWidth=1;g.stroke()}
 for(let z=-65;z<100;z+=5){g.beginPath();g.moveTo(0,tz(z));g.lineTo(w,tz(z));g.strokeStyle='#adc7bc14';g.stroke()}
 for(const {x,z,r,name} of Object.values(crypt?cryptRooms:sites)){
  g.beginPath();g.ellipse(tx(x),tz(z),sx*r,sz*r,0,0,tau);
  g.fillStyle=crypt?(name==='Giếng Triều'&&!q.oath?'#1f2639':'#4c526b'):name==='Rừng Nón'?'#5b7455':name==='Ruộng Gương'?'#587879':'#46565a';
  g.fill();g.strokeStyle='#a1b6a879';g.lineWidth=1.7;g.stroke();
 }
 for(const path of crypt?cryptRoutes:roads){
  const visible=crypt?activeRoute(path,q):!path.unlock||q.shortcut;
  if(!visible&&!full)continue;
  g.beginPath();for(const [x,z] of path.points)g.lineTo(tx(x),tz(z));g.lineCap='round';g.lineJoin='round';
  g.lineWidth=visible?path.w*sx*1.31:2;g.strokeStyle=visible?(crypt?(path.needs?'#a9948a':'#70748a'):'#718877'): '#8d737b';
  g.setLineDash(visible?[]:[4,4]);g.stroke();
  g.lineWidth=1.3;g.strokeStyle=visible?'#fff2c05c':'#9e888077';g.stroke();g.setLineDash([]);
 }
 if(full){
  for(const room of Object.values(crypt?cryptRooms:sites)){
   if(room===sites.crossroads)continue;
   g.fillStyle='#f6ecd7';g.strokeStyle='#131a21';g.lineWidth=4;
   g.font='600 15px system-ui';g.textAlign='center';
   const [x,y]=loc(room.x,room.z-room.r*.64);
   g.strokeText(room.name,x,y);g.fillText(room.name,x,y);
  }
  if(!crypt){
   g.fillStyle='#e3ead1';g.font='500 11px system-ui';g.textAlign='right';
   const [x,y]=loc(-28.5,43.0);g.strokeText('Hang Keng',x,y);g.fillText('Hang Keng',x,y);
  }
 }
 if(crypt){
  if(run.chuong?.available)marker(g,...loc(chuongEntrance.x,chuongEntrance.z),full?7.2:5.3,'#a8efc7','diamond');
  for(const e of subFighters)if(['husk','undertow'].includes(e.id)&&!q.bosses.includes(e.id)&&(e.id!=='undertow'||q.oath))marker(g,...loc(e.x,e.z),full?7:5,e.id==='undertow'?'#f6a5b0':'#f6d595','diamond');
  for(const e of cryptFindings){
   if(e.kind==='verse'&&!q.echoes.includes(e.id))marker(g,...loc(e.x,e.z),4.1,'#d1c3f3','round');
   if(e.kind==='bell-loot'&&q.bosses.includes('husk')&&!q.bellOwned)marker(g,...loc(e.x,e.z),5.3,'#f6c884','diamond');
   if(e.kind==='memorial'&&q.bellOwned&&!q.vow)marker(g,...loc(e.x,e.z),5.3,'#e9f4c7','round');
   if(e.kind==='bell-rest'&&q.vow==='return')marker(g,...loc(e.x,e.z),5.2,'#9cf7b8','diamond');
   if(e.kind==='oath'&&q.vow&&!q.oath)marker(g,...loc(e.x,e.z),6.1,'#f4d2bf','diamond');
   if(e.kind==='epilogue'&&q.cryptCleared&&!q.win)marker(g,...loc(e.x,e.z),7.5,'#fff0ab','diamond');
   if(e.kind==='back')marker(g,...loc(e.x,e.z),5,'#92dec5','diamond');
  }
 }else{
  const a=run.realm?caveVariant.non:{x:-23.3,z:36.9};
  for(const [id,x,z,color] of [['non',a.x,a.z,'#b9db90'],['ran',25.6,40.3,'#87d5ef']]){
   marker(g,...loc(x,z),q.seals.includes(id)?3:full?6.5:5,q.seals.includes(id)?'#123831':color,'diamond');
  }
  marker(g,...loc(0,16.7),full?5.2:4,q.gate?'#6ee891':'#e7ce8d','diamond');
  for(const e of findings){
   if(e.kind==='lantern'&&q.ao&&!q.lanterns.includes(e.id))marker(g,...loc(e.x,e.z),4.3,'#ffd99c','round');
   if(e.kind==='jar'&&q.lost&&!q.jar)marker(g,...loc(e.x,e.z),4.3,'#73efde','round');
   if(e.kind==='rest'||e.kind==='altar'&&q.lit)marker(g,...loc(e.x,e.z),5.2,'#73efad','diamond');
  }
  if(!q.ao||q.lanterns.length===3&&!q.lit)marker(g,...loc(actors[0].x,actors[0].z),4.3,'#e5c59c','round');
  if(!q.lost||q.jar&&!q.shortcut)marker(g,...loc(actors[1].x,actors[1].z),4.3,'#c8d0ff','round');
  if(run.realm)for(const e of surface3){
   if(e.kind==='forge')marker(g,...loc(e.x,e.z),4.2,'#e5a67d','round');
   if(e.kind==='ore'&&q.seals.includes('non')&&!q.oreTaken)marker(g,...loc(e.x,e.z),4.3,'#aacb9b','round');
   if(e.kind==='descend'&&q.drained)marker(g,...loc(e.x,e.z),7.3,'#d2bbfd','diamond');
  }
 }
 if(full){
  g.font='600 13px system-ui';g.textAlign='left';g.fillStyle='#d8eecc';g.fillText((crypt?'HẬU LĂNG':'ĐẦM VỌNG')+' · BẮC ↑',12,22);
 }
 if(run.realm==='surface')for(const a of lateLowerScene(run.late)?.markers??[]){
  if(a.hiddenOnMap)continue;marker(g,...loc(a.x,a.z),full?6.2:5.1,a.open===false?'#7c6e91':'#e4a9ff',a.kind==='portal'?'diamond':'round');
 }
 const [x,z]=loc(p.x,p.z);
 g.save();g.translate(x,z);g.rotate(yaw);g.beginPath();g.moveTo(0,-8);g.lineTo(5.5,5);g.lineTo(0,2.5);g.lineTo(-5.5,5);g.closePath();
 g.fillStyle='#f9ffcd';g.strokeStyle='#1b2918';g.lineWidth=2;g.stroke();g.fill();g.restore();
 if(!full){
  g.font='600 13px system-ui';g.textAlign='right';g.fillStyle='#f0f9db';g.fillText(crypt?'HẬU LĂNG ↑':'BẮC ↑',w-10,18);
 }
}
