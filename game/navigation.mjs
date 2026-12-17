import {sites,roads,actors,findings} from './region.mjs';
const {sin,cos,PI}=Math;
const tau=PI*2;
function marker(g,x,y,r,color,shape){
 g.fillStyle=color;g.strokeStyle='#101919';g.lineWidth=1.7;g.beginPath();
 if(shape==='round')g.arc(x,y,r,0,tau);
 else {g.moveTo(x,y-r);g.lineTo(x+r,y);g.lineTo(x,y+r);g.lineTo(x-r,y);g.closePath()}
 g.fill();g.stroke()
}
export function drawMap(canvas,run,full=false,yaw=0){
 const p=run.player,q=run.profile,w=canvas.width,h=canvas.height,g=canvas.getContext('2d');
 if(!g)return;
 let sx=full?w/105:w/49,sz=full?h/93:h/38;
 const minX=full?-52.5:p.x-24.5,minZ=full?-11:p.z-21;
 const tx=x=>(x-minX)*sx,tz=z=>(z-minZ)*sz;
 const loc=(x,z)=>[tx(x),tz(z)];
 const shade=g.createLinearGradient(0,0,0,h);shade.addColorStop(0,'#253334');shade.addColorStop(1,'#101b22');
 g.fillStyle=shade;g.fillRect(0,0,w,h);
 for(let x=-50;x<60;x+=5){g.beginPath();g.moveTo(tx(x),0);g.lineTo(tx(x),h);g.strokeStyle='#adc7bc14';g.lineWidth=1;g.stroke()}
 for(let z=-20;z<100;z+=5){g.beginPath();g.moveTo(0,tz(z));g.lineTo(w,tz(z));g.strokeStyle='#adc7bc14';g.stroke()}
 for(const {x,z,r,name} of Object.values(sites)){
  g.beginPath();g.ellipse(tx(x),tz(z),sx*r,sz*r,0,0,tau);g.fillStyle=name==='Rừng Nón'?'#5b7455':name==='Ruộng Gương'?'#587879':'#46565a';g.fill();g.strokeStyle='#a1b6a879';g.lineWidth=1.7;g.stroke();
 }
 for(const path of roads){
  if(path.unlock&&!q.shortcut&&!full)continue;
  const visible=!path.unlock||q.shortcut;
  g.beginPath();for(const [x,z] of path.points)g.lineTo(tx(x),tz(z));g.lineCap='round';g.lineJoin='round';
  g.lineWidth=visible?path.w*sx*1.31:2;g.strokeStyle=visible?'#718877': '#9b807c';g.setLineDash(visible?[]:[4,4]);g.stroke();
  g.lineWidth=1.3;g.strokeStyle=visible?'#fff2c05c':'#9e888077';g.stroke();g.setLineDash([]);
 }
 if(full){
  for(const d of Object.values(sites)){
   if(d===sites.crossroads)continue;
   g.fillStyle='#f6ecd7';g.strokeStyle='#131a21';g.lineWidth=4;
   g.font='600 15px system-ui';g.textAlign='center';
   const [x,y]=loc(d.x,d.z-(d===sites.arena?5.4:6.8));
   g.strokeText(d.name,x,y);g.fillText(d.name,x,y);
  }
 }
 for(const [id,x,z,color] of [['non',-23.3,36.9,'#b9db90'],['ran',25.6,40.3,'#87d5ef']]){
  marker(g,...loc(x,z),q.seals.includes(id)?3:full?6.5:5,q.seals.includes(id)?'#123831':color,'diamond')
 }
 marker(g,...loc(0,16.7),full?5.2:4,q.gate?'#6ee891':'#e7ce8d','diamond');
 for(const e of findings){
  if(e.kind==='lantern'&&q.ao&&!q.lanterns.includes(e.id))marker(g,...loc(e.x,e.z),4.3,'#ffd99c','round');
  if(e.kind==='jar'&&q.lost&&!q.jar)marker(g,...loc(e.x,e.z),4.3,'#73efde','round');
  if(e.kind==='rest'||e.kind==='altar'&&q.lit)marker(g,...loc(e.x,e.z),5.2,'#73efad','diamond');
 }
 if(!q.ao||q.lanterns.length===3&&!q.lit)marker(g,...loc(actors[0].x,actors[0].z),4.3,'#e5c59c','round');
 if(!q.lost||q.jar&&!q.shortcut)marker(g,...loc(actors[1].x,actors[1].z),4.3,'#c8d0ff','round');
 if(full){
  g.font='600 13px system-ui';g.textAlign='left';g.fillStyle='#d8eecc';g.fillText('BẮC ↑',12,22);
 }
 const [x,z]=loc(p.x,p.z);
 g.save();g.translate(x,z);g.rotate(yaw);g.beginPath();g.moveTo(0,-8);g.lineTo(5.5,5);g.lineTo(0,2.5);g.lineTo(-5.5,5);g.closePath();
 g.fillStyle='#f9ffcd';g.strokeStyle='#1b2918';g.lineWidth=2;g.stroke();g.fill();g.restore();
 if(!full){
  g.font='600 13px system-ui';g.textAlign='right';g.fillStyle='#f0f9db';g.fillText('BẮC ↑',w-10,18);
 }
}
