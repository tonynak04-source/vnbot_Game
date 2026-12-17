// One authored, continuous zone. The renderer, movement and navigator all use
// the same footprints. Houses and scenery cannot invent invisible routes.
export const mapBounds={minX:-48,maxX:48,minZ:-20,maxZ:84};
export const sites={
 hub:{x:0,z:67,r:9.8,name:'Bến Đèn'},
 crossroads:{x:0,z:53,r:6.25,name:'Ngã Ba Vọng'},
 forest:{x:-24,z:37,r:10.65,name:'Rừng Nón'},
 field:{x:25.5,z:41,r:11.1,name:'Ruộng Gương'},
 north:{x:0,z:23,r:7.05,name:'Lăng Hồi Nguyệt'},
 arena:{x:0,z:0,r:8.85,name:'Điện Hoa'},
};
const road=(points,w,style,unlock=false)=>({points,w,style,unlock});
export const roads=[
 road([[0,67],[.4,60],[0,53],[.7,46],[-1.15,39],[-.55,32],[0,24]],2.8,'stone'),
 road([[-3,55],[-8,50],[-13,51],[-17,46],[-22,41],[-24,37]],2.48,'forest'),
 road([[3,55],[7.8,50],[13,50],[19.4,45],[25.5,41]],2.48,'field'),
 road([[-25,37],[-23,31],[-18.2,28],[-15,23.5],[-9,23],[0,23]],1.94,'forest'),
 road([[25.5,40],[22.4,35.3],[15.3,31.4],[10.9,27.8],[5.9,25.3],[0,24]],1.84,'shortcut',true),
 road([[0,24],[0,18],[0,12],[0,7.9]],2.16,'bridge'),
];
export const spawn={x:0,z:71.2};
export const berms=[{x:-12.08,z:48.54,r:.66}];
const terrainPieces=[...Object.values(sites),...berms];
export const actors=[
 {id:'ao',kind:'ao',x:-4.4,z:65.4,dir:.67,name:'Áo Dài'},
 {id:'lost',kind:'lost',x:4.6,z:64.5,dir:-.8,name:'Đốm, kẻ lạc đường'},
];
export const findings=[
 {id:'lamp1',kind:'lantern',x:-10.1,z:49.55,name:'Đèn Gió'},
 {id:'lamp2',kind:'lantern',x:-28.9,z:32.6,name:'Đèn Lá'},
 {id:'lamp3',kind:'lantern',x:30.2,z:45.6,name:'Đèn Nước'},
 {id:'jar',kind:'jar',x:30.1,z:35.0,name:'Vò men của Đốm'},
 {id:'rest',kind:'rest',x:0,z:68.45,name:'Nghỉ ở đèn Bến'},
 {id:'altar',kind:'altar',x:-3,z:22.95,name:'Đèn chân lăng'},
 {id:'gate',kind:'gate',x:0,z:16.7,name:'Cổng Hồi Nguyệt'},
 {id:'shortcut',kind:'shortcut',x:19.24,z:33.65,name:'Cầu Sậy'},
];
export const fighters=[
 {id:'willow',kind:'spirit',x:-15.4,z:48.35,hp:48,name:'Bóng rễ',k:0},
 {id:'bramble',kind:'spirit',x:-30,z:40.75,hp:54,name:'Bóng rễ già',k:1},
 {id:'non',kind:'non',x:-23.3,z:36.9,hp:150,name:'Nón, Vệ Rừng',k:2},
 {id:'reed',kind:'spirit',x:15.8,z:47.5,hp:46,name:'Bóng lau',k:3},
 {id:'pool',kind:'spirit',x:30.4,z:35.7,hp:50,name:'Bóng gương',k:4},
 {id:'ran',kind:'ran',x:25.6,z:40.3,hp:153,name:'Rằn, Kẻ Rẽ Nước',k:5},
];
export const boulders=[[-5.2,72.1,1.02],[6.6,69.6,.91],[-30.3,42.3,.93],[-22.5,44.75,.9],[29.3,39.4,.63],[20.9,48.1,.51],[-2.9,38.1,.7],[3.45,32.5,.66],[-6,23.1,.55],[-30,35.7,1.94],[30.3,42.4,2.52],[-1.96,57.9,.52],[1.96,57.9,.52],[-1.96,15.96,.52],[1.96,15.96,.52]];
export const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
export const dxy=(x,z,xx,zz)=>Math.hypot(x-xx,z-zz);
function lineDist(x,z,a,b){
 const dx=b[0]-a[0],dz=b[1]-a[1],u=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz));
 return dxy(x,z,a[0]+u*dx,a[1]+u*dz);
}
export function routeDistance(x,z,route){
 let d=Infinity;
 for(let i=1;i<route.points.length;i++)d=Math.min(d,lineDist(x,z,route.points[i-1],route.points[i]));
 return d;
}
export const routeBetween=(route)=>{const a=route.points;return a.reduce((d,p,i)=>i?d+dxy(...p,...a[i-1]):d,0)};
export function land(x,z,open=true){
 let d=Infinity;
 for(const sq of terrainPieces)d=Math.min(d,dxy(x,z,sq.x,sq.z)-sq.r);
 for(const r of roads)if(!r.unlock||open)d=Math.min(d,routeDistance(x,z,r)-r.w);
 return d;
}
export function canWalk(x,z,state={}){
 if(land(x,z,Boolean(state.shortcut))<-.22){
  if(z<17.25&&z>6&&Math.abs(x)<2.8&&!state.gate)return false;
  if(z<9.18&&!state.arena)return false;
  for(const [xx,zz,r] of boulders)if(dxy(x,z,xx,zz)<r+.35)return false;
  return true;
 }
 return false;
}
export function siteAt(x,z){
 if(z<15)return sites.arena;
 if(z<32)return sites.north;
 if(z>59&&Math.abs(x)<13)return sites.hub;
 if(x< -7.8)return sites.forest;
 if(x>9.5)return sites.field;
 return sites.crossroads;
}
export function moveOn(p,dx,dz,state){
 let x=p.x+dx,z=p.z+dz;
 if(canWalk(x,z,state)){p.x=x;p.z=z;return}
 if(canWalk(x,p.z,state))p.x=x;
 if(canWalk(p.x,z,state))p.z=z;
}
export const landmarks={
 dock:{x:0,z:57.9},
 forest:{x:-30,z:35.7},
 mirror:{x:30.3,z:42.4},
 tomb:{x:0,z:15.96},
};
