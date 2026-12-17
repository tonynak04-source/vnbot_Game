import {lateScene,lateHeightAt} from './late-world.mjs';
const T={rest:'#a7eac6',portal:'#f3d080',merchant:'#d6a9ea',smith:'#ffc597',choice:'#ffffb4',loot:'#acc8ff',boss:'#ffad91'};
const palettes={
 'kinh-thanh-tro':['#32262a','#654748','#563b43','#a0877b'],
 'thien-son-vo':['#1d333c','#4a6b70','#37555d','#82b1ad'],
 'bien-guong':['#1b2944','#405b81','#345879','#8d9fd6'],
 'dia-cung-vo-danh':['#29243b','#55486d','#3d3956','#a58db4'],
 'nguyet-dai':['#2c2434','#635272','#524660','#be9cab']
};
const marker=(g,x,z,r,color,kind)=>{
 g.lineWidth=1.65;g.strokeStyle='#172027';g.fillStyle=color;g.beginPath();
 if(kind==='rest'||kind==='boss')g.arc(x,z,r,0,Math.PI*2);
 else if(kind==='portal')g.rect(x-r,z-r,r*2,r*2);
 else{g.moveTo(x,z-r);g.lineTo(x+r,z);g.lineTo(x,z+r);g.lineTo(x-r,z);g.closePath()}
 g.fill();g.stroke();
};
export function drawLateMap(canvas,run,full=false,yaw=0){
 const v=lateScene(run.late),p=run.player;
 if(!v)return;
 const {width:w,height:h}=canvas,g=canvas.getContext('2d');
 const [base,room,road,line]=palettes[v.id];
 const b=v.bounds,dx=full?b.maxX-b.minX:51,dz=full?b.maxZ-b.minZ:39;
 const ux=full?b.minX:p.x-dx*.5,uz=full?b.minZ:p.z-dz*.52,sx=w/dx,sz=h/dz;
 const x=u=>(u-ux)*sx,z=u=>(u-uz)*sz;
 g.fillStyle=base;g.fillRect(0,0,w,h);
 g.beginPath();g.strokeStyle='#c6c8e21b';g.lineWidth=1;
 for(let k=Math.ceil(ux/5)*5;k<ux+dx;k+=5){g.moveTo(x(k),0);g.lineTo(x(k),h)}
 for(let k=Math.ceil(uz/5)*5;k<uz+dz;k+=5){g.moveTo(0,z(k));g.lineTo(w,z(k))}
 g.stroke();
 for(const a of v.rooms){
  g.beginPath();g.ellipse(x(a.x),z(a.z),a.r*sx,a.r*sz,0,0,2*Math.PI);
  g.fillStyle=room;g.fill();g.strokeStyle=line;g.lineWidth=1.1;g.stroke();
 }
 for(const a of v.routes){
  g.beginPath();a.points.forEach(([j,k],i)=>i?g.lineTo(x(j),z(k)):g.moveTo(x(j),z(k)));
  g.lineCap='round';g.lineJoin='round';g.strokeStyle=road;g.lineWidth=a.w*sx*1.41;g.stroke();
  g.strokeStyle=line+'a3';g.lineWidth=.95;g.stroke();
 }
 if(full){
  g.font='600 13px system-ui';g.textAlign='center';g.fillStyle='#f8efdb';g.strokeStyle=base;g.lineWidth=3;
  for(const a of v.rooms){
   const X=x(a.x),Z=z(a.z-a.r*.63);g.strokeText(a.name,X,Z);g.fillText(a.name,X,Z);
  }
 }
 for(const a of v.markers){
  if(a.hiddenOnMap||!full&&!['rest','portal','loot','choice'].includes(a.kind))continue;
  marker(g,x(a.x),z(a.z),a.kind==='portal'?5.4:4.1,a.open===false?'#827783':T[a.kind]??'#d1ddc5',a.kind);
 }
 for(const a of v.fighters)if(a.event){
  const f=run.enemies.find(e=>e.id===a.id)??a;marker(g,x(f.x),z(f.z),6.1,T.boss,'boss');
 }
 g.save();g.translate(x(p.x),z(p.z));g.rotate(yaw);
 g.beginPath();g.moveTo(0,-8.8);g.lineTo(5.7,5.8);g.lineTo(0,2.9);g.lineTo(-5.7,5.8);g.closePath();
 g.fillStyle='#ffffce';g.strokeStyle='#212a27';g.lineWidth=1.7;g.fill();g.stroke();g.restore();
 g.textAlign=full?'left':'right';g.font='700 '+(full?13:11)+'px system-ui';g.fillStyle='#e4deee';
 const rise=Math.round(lateHeightAt(p.x,p.z,run.late));
 g.fillText((full?v.name.toUpperCase()+' · ':'')+(rise>0?'+':'')+rise+' m',full?12:w-8,full?21:14);
}
