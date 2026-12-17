// Hậu Lăng is a second rendered region with its own walkable footprint.
// Every unlock is the same runtime flag for physics, decorations and map.
export const cryptBounds={minX:-74,maxX:-9,minZ:-59,maxZ:20};
export const cryptSpawn={x:-16.4,z:12.8};
export const cryptReturn={x:-6.25,z:-3.8};
export const cryptRooms={
 stairs:{x:-17,z:11,r:5.52,name:'Bậc Nước'},
 bell:{x:-25.8,z:-8.9,r:9.91,name:'Điện Chuông'},
 echo:{x:-43.2,z:-16.8,r:5.89,name:'Hành Lang Vọng'},
 oath:{x:-52.15,z:-27.2,r:8.34,name:'Trạm Gương'},
 tide:{x:-53.9,z:-46.7,r:10.19,name:'Giếng Triều'},
};
const path=(id,points,w,needs='')=>({id,points,w,needs});
export const cryptRoutes=[
 path('stairs',[[-16.4,13],[-18.4,7],[-18.7,1],[-22.4,-4.5],[-25.8,-8.9]],2.23),
 path('northern',[[-25.8,-8.9],[-30.8,-6],[-34.4,-4.2],[-39,-8.35],[-40.4,-13],[-43.2,-16.8]],2.3),
 path('mirror',[[-43.2,-16.8],[-46.2,-18.9],[-48.35,-23],[-51.3,-26.6]],2.45),
 path('statue',[[-30.3,-12],[-36.2,-14.6],[-42.1,-16.46]],1.78,'returned'),
 path('script',[[-25.6,-15],[-33.1,-20],[-39,-22.9],[-46.9,-23]],1.75,'chime'),
 path('tide',[[-52.15,-27.2],[-52.9,-33.1],[-53.1,-38.7],[-53.9,-46.7]],2.13,'oath'),
];
export const cryptActors=[
 {id:'keeper',kind:'keeper',name:'Người Giữ Ký',x:-29.75,z:-12.63,dir:1.25},
];
export const cryptFindings=[
 {id:'back',kind:'back',name:'Lên lại Điện Hoa',x:-16.25,z:14.15},
 {id:'verse1',kind:'verse',name:'Đọc bia I · Bậc Nước',x:-16.62,z:8.14},
 {id:'verse2',kind:'verse',name:'Đọc bia II · Điện Chuông',x:-32.16,z:-5.62},
 {id:'verse3',kind:'verse',name:'Đọc bia III · Hành Lang Vọng',x:-40.39,z:-15.36},
 {id:'bell-drop',kind:'bell-loot',name:'Nhặt Chuông Tưởng Niệm',x:-31.76,z:-9.92},
 {id:'memorial',kind:'memorial',name:'Nói với Người Giữ Ký',x:-29.75,z:-12.63},
 {id:'bell-rest',kind:'bell-rest',name:'Nghỉ ở đèn Điện Chuông',x:-32.52,z:-12.32},
 {id:'oath',kind:'oath',name:'Chạm Gương Lời Thề',x:-51.71,z:-30.15},
 {id:'moon-rise',kind:'epilogue',name:'Rước trăng về',x:-53.3,z:-50.14},
];
export const surface3=[
 {id:'forge',kind:'forge',name:'Lò Chênh · Rèn vũ khí',x:-24.45,z:43.94},
 {id:'ore-cache',kind:'ore',name:'Mở hòm quặng Hang Keng',x:-30.18,z:38.22},
 {id:'crypt-entry',kind:'descend',name:'Xuống Hậu Lăng',x:-6.47,z:-4.04},
];
export const caveVariant={
 non:{x:-28.78,z:40.14,home:{x:-28.78,z:40.14}}, entrance:{x:-28.70,z:42.45}, forge:{x:-24.45,z:43.94},
};
export const subFighters=[
 {id:'mire',kind:'spirit',x:-18.90,z:2.77,hp:74,name:'Bóng nước'},
 {id:'echo-guard',kind:'spirit',x:-37.05,z:-7.12,hp:87,name:'Dư âm mộ'},
 {id:'husk',kind:'husk',x:-26.42,z:-4.5,hp:251,name:'Hộ Chuông, Tàn Thân'},
 {id:'undertow',kind:'undertow',x:-54.42,z:-45.85,hp:431,name:'Triều Ngầm, Kẻ Nuốt Vọng'},
];
export const cryptSolids=[
 [-25.6,-10.2,3.15],[-53.7,-29.3,2.70],[-20.63,8.15,.69],[-20.43,-2.6,.99],[-34.9,-3.3,.96],
 [-39.7,-7.3,.74],[-44.18,-18.91,.96],[-48.60,-28.42,.91],[-50.75,-48.36,.66],
];
const circles=Object.values(cryptRooms),sat=x=>Math.min(1,Math.max(0,x));
export function activeRoute(r,q={}){
 return r.needs==='returned'?q.vow==='return':r.needs==='chime'?!!q.chime:r.needs==='oath'?!!q.oath:true;
}
function dSegment(x,z,p,q){
 const dx=q[0]-p[0],dz=q[1]-p[1],f=sat(((x-p[0])*dx+(z-p[1])*dz)/(dx*dx+dz*dz));
 return Math.hypot(x-p[0]-f*dx,z-p[1]-f*dz);
}
export function cryptLand(x,z,q){
 let d=Infinity;
 for(const a of circles)d=Math.min(d,Math.hypot(x-a.x,z-a.z)-a.r);
 for(const e of cryptRoutes)if(activeRoute(e,q)){
  for(let i=1;i<e.points.length;i++)d=Math.min(d,dSegment(x,z,e.points[i-1],e.points[i])-e.w)
 }
 return d;
}
export function cryptWalk(x,z,q={}){
 if(z<-36.7&&!q.oath)return false;
 if(cryptLand(x,z,q)>-.22)return false;
 return !cryptSolids.some(([u,v,r])=>Math.hypot(x-u,z-v)<r+.29);
}
export const moveCrypt=(p,dx,dz,q)=>{
 if(cryptWalk(p.x+dx,p.z+dz,q)){p.x+=dx;p.z+=dz;return}
 if(cryptWalk(p.x+dx,p.z,q))p.x+=dx;
 if(cryptWalk(p.x,p.z+dz,q))p.z+=dz;
};
export function cryptRoomAt(p){
 if(p.z<-37.2)return cryptRooms.tide;
 if(p.x<-46.2)return cryptRooms.oath;
 if(p.x<-37.1)return cryptRooms.echo;
 if(p.z>3.86)return cryptRooms.stairs;
 return cryptRooms.bell;
}
