import {chuongScene,chuongBounds} from './chuong-world.mjs';
import {lateLowerScene} from './late-world.mjs';
export const layerLabel=Object.freeze({forest:'Rừng Chuông Mù',canopy:'Tán tre · trên cao',well:'Dưới Giếng Không Dây'});
const palettes={
 forest:{bg:'#192e2a',pane:'#233a33',mark:'#68886a',road:'#82614b',light:'#bcdc9c'},
 canopy:{bg:'#2a2c2c',pane:'#353736',mark:'#877d53',road:'#8e6949',light:'#efd09a'},
 well:{bg:'#192733',pane:'#273c4b',mark:'#54717b',road:'#4e6778',light:'#acd6ed'},
};
const color={rest:'#8ddcbf',merchant:'#d0adff',forge:'#eab092',memory:'#f6b98b',
 ascend:'#a6e9de',descend:'#a6e9de',shrine:'#fee8a5',enemy:'#f39d8d',portal:'#ade4d9',sub:'#ffdcaa'};
function dot(g,x,z,r,fill,shape='diamond'){
 g.beginPath();
 if(shape==='circle')g.arc(x,z,r,0,Math.PI*2);
 else if(shape==='square')g.rect(x-r,z-r,2*r,2*r);
 else {g.moveTo(x,z-r);g.lineTo(x+r,z);g.lineTo(x,z+r);g.lineTo(x-r,z);g.closePath();}
 g.strokeStyle='#182129';g.lineWidth=1.4;g.fillStyle=fill;g.fill();g.stroke();
}
export function drawForestMap(canvas,run,full=false,yaw=0){
 const q=run.chuong,v=chuongScene(q),p=run.player,w=canvas.width,h=canvas.height,g=canvas.getContext('2d');
 if(!g||!w||!h)return;
 const layer=q.layer,pal=palettes[layer];
 const b=layer==='forest'?chuongBounds:layer==='canopy'?{minX:-51,maxX:4,minZ:-1,maxZ:50}:{minX:-21,maxX:37,minZ:-7,maxZ:56};
 const dx=full?b.maxX-b.minX:39,dz=full?b.maxZ-b.minZ:29;
 const sx=w/dx,sz=h/dz,x0=full?b.minX:p.x-dx*.5,z0=full?b.minZ:p.z-dz*.52;
 const tx=x=>(x-x0)*sx,tz=z=>(z-z0)*sz;
 g.fillStyle=pal.bg;g.fillRect(0,0,w,h);
 g.strokeStyle='#a6cdba19';g.lineWidth=1;g.lineCap='butt';g.beginPath();
 for(let x=Math.ceil(x0/5)*5;x<x0+dx;x+=5){g.moveTo(tx(x),0);g.lineTo(tx(x),h);}
 for(let z=Math.ceil(z0/5)*5;z<z0+dz;z+=5){g.moveTo(0,tz(z));g.lineTo(w,tz(z));}g.stroke();
 for(const a of Object.values(v.rooms)){
  g.beginPath();g.ellipse(tx(a.x),tz(a.z),a.r*sx,a.r*sz,0,0,Math.PI*2);
  g.lineWidth=1.1;g.strokeStyle=pal.mark;g.fillStyle=pal.pane;g.fill();g.stroke();
 }
 for(const r of v.routes){
  g.beginPath();r.points.forEach(([x,z],i)=>i?g.lineTo(tx(x),tz(z)):g.moveTo(tx(x),tz(z)));
  const k=r.w;
  g.lineWidth=Math.max(1.4,1.25*k*sx);g.lineJoin='round';g.lineCap='round';
  g.strokeStyle=r.needs==='north'?'#bf785b':r.needs==='rope'?'#cfaa67':pal.road;g.stroke();
  g.lineWidth=.7;g.strokeStyle='#ffe6a95e';g.stroke();
 }
 if(full){
  g.font='600 14px system-ui';g.textAlign='center';g.lineWidth=3.6;g.strokeStyle='#192323';g.fillStyle='#f5f0da';
  for(const a of Object.values(v.rooms)){
   const x=tx(a.x),z=tz(a.z-a.r*.59);
   g.strokeText(a.name,x,z);g.fillText(a.name,x,z);
  }
 }
 for(const a of v.markers){
  if(!full&&!['rest','bell','ascend','descend','epilogue','shrine'].includes(a.kind))continue;
  const c=color[a.kind==='back'?'portal':a.kind]??color.sub;
  dot(g,tx(a.x),tz(a.z),a.kind==='bell'?6.0:4.4,c,
   ['memory','lantern'].includes(a.kind)?'circle':['ascend','descend','back'].includes(a.kind)?'square':'diamond');
 }
 for(const a of v.fighters){
  const e=run.enemies.find(x=>x.id===a.id);
  if((a.role==='mob'&&(!e?.inRange||!full))||a.role==='secret'&&!q.vault)continue;
  dot(g,tx(e?.x??a.x),tz(e?.z??a.z),a.role==='lord'?6.7:4.65,color.enemy,'circle');
 }
 if(q.layer==='forest')for(const a of lateLowerScene(run.late)?.portals??[])if(!a.hiddenOnMap)dot(g,tx(a.x),tz(a.z),6.2,a.open?'#ffcba5':'#66557e','square');
 const [x,z]=[tx(p.x),tz(p.z)];g.save();g.translate(x,z);g.rotate(yaw);
 g.beginPath();g.moveTo(0,-8.6);g.lineTo(5.8,5.6);g.lineTo(0,2.8);g.lineTo(-5.8,5.6);g.closePath();
 g.fillStyle='#fff9d5';g.strokeStyle='#141d21';g.lineWidth=1.7;g.fill();g.stroke();g.restore();
 g.textAlign=full?'left':'right';g.font='650 '+(full?13:11)+'px system-ui';g.fillStyle=pal.light;
 g.fillText((full?layerLabel[layer].toUpperCase()+' · ':'')+(q.night?'ĐÊM':'BẮC ↑'),full?12:w-10,full?21:14);
}
