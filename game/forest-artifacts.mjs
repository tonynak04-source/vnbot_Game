// Extra in-engine equipment and soul. Shapes are original, volumetric and
// compatible with both WebGL and the bundled software renderer.
import * as T from './three.mjs';
import {fieldActor} from './mascots.mjs';
import {decorateUndercrypt} from './undercrypt-art.mjs';
import {chuongEntrance} from './chuong-world.mjs';
const metal=(color,roughness=.41)=>new T.MeshStandardMaterial({color,metalness:.51,roughness});
const gold=metal(0x917544),leaf=metal(0x455d48),rim=metal(0xc4ab62),dark=metal(0x1e272c,.77);
const cyan=new T.MeshBasicMaterial({color:0x85e5b4,toneMapped:false});
const mint=new T.MeshBasicMaterial({color:0xaff2ce,toneMapped:false,transparent:true,opacity:.74,depthWrite:false});
const tube=new T.CylinderGeometry(.5,.55,1,8),box=new T.BoxGeometry(),gem=new T.OctahedronGeometry(.5);
const ring=new T.TorusGeometry(.6,.042,5,22);
const part=(root,g,m,x,y,z,a=1,b=a,c=a)=>{
 const p=new T.Mesh(g,m);p.position.set(x,y,z);p.scale.set(a,b,c);root.add(p);return p;
};
export function deathBell(root){
 const g=new T.Group();root.add(g);g.visible=false;
 part(g,tube,dark,0,-.13,0,.113,1.34,.108);
 part(g,tube,rim,0,-.63,0,.18,.21,.18);
 part(g,tube,gold,0,.5,0,.24,.16,.24);
 const outline=[new T.Vector2(.48,.58),new T.Vector2(.54,.65),new T.Vector2(.51,.76),new T.Vector2(.36,.84),
  new T.Vector2(.26,1.17),new T.Vector2(.19,1.27),new T.Vector2(.095,1.36)];
 part(g,new T.LatheGeometry(outline,12),leaf,0,0,0);
 for(const h of [[.665,.88],[.83,.66],[1.19,.41]]){
  const o=part(g,ring,h[0]>.70?gold:cyan,0,h[0],0,h[1]);o.rotation.x=Math.PI/2;
 }
 part(g,gem,cyan,0,.57,0,.21,.35,.21);
 for(let i=0;i<4;i++){
  const a=(i+.5)*Math.PI/2;
  const runic=part(g,box,rim,.36*Math.sin(a),.83,.36*Math.cos(a),.074,.25,.033);
  runic.rotation.y=a;runic.rotation.z=(i%2?1:-1)*.32;
 }
 return g;
}
export function guardianSoul(scene){
 const o=fieldActor(scene,'non');o.g.visible=false;
 const map=new Map();
 o.g.traverse(m=>{
  if(!m.isMesh)return;
  const src=m.material;
  if(!map.has(src)){
   const copied=src.clone();
   copied.color?.lerp(new T.Color(0x76f1b5),.58);
   copied.transparent=true;copied.opacity=.78;copied.depthWrite=false;
   map.set(src,copied);
  }
  m.material=map.get(src);
 });
 const disk=new T.Mesh(new T.RingGeometry(.64,.71,29),mint);
 disk.rotation.x=-Math.PI/2;disk.position.y=.028;o.g.add(disk);
 return o;
}
export function trailGate(scene,soft){
 const a=decorateUndercrypt('entrance',{quality:soft?'lite':'full',open:true,rise:1});
 a.position.set(chuongEntrance.x+.30,0,chuongEntrance.z-.66);
 a.scale.setScalar(.68);a.rotation.y=-.19;
 a.visible=false;scene.add(a);
 return a;
}
