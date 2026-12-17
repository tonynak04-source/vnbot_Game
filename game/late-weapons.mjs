import * as T from './three.mjs';
const {PI,sin,cos}=Math;
const metal=(c,r=.42)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:.47});
const hot=(c)=>new T.MeshBasicMaterial({color:c,toneMapped:false});
const steel=metal(0x91aebe),iron=metal(0x1c252b),brass=metal(0xca9b5e),chalk=metal(0xccc9af),
 ember=hot(0xffca98),jade=hot(0xa4f1d5),ash=metal(0x7d6254),abyss=metal(0x444666),lilac=hot(0xd4b3fc);
const cylinder=new T.CylinderGeometry(.50,.57,1,9),box=new T.BoxGeometry(),gem=new T.OctahedronGeometry(.5);
const ring=new T.TorusGeometry(.46,.071,5,12);
const mesh=(p,g,m,x,y,z,sx=1,sy=sx,sz=sx)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);p.add(o);return o;};
function shape(path){return new T.ExtrudeGeometry(path,{depth:.075,bevelEnabled:true,bevelThickness:.043,bevelSize:.037,bevelSegments:2,curveSegments:9})}
function handle(p,n=.5){mesh(p,cylinder,iron,0,-.14,0,.125,n,.125);mesh(p,cylinder,brass,0,-.27-n*.42,0,.17,.13,.17);mesh(p,box,brass,0,.085,0,.55,.095,.18)}
export function addLateWeapons(host,map){
 const add=id=>{const o=new T.Group();o.name=id;o.visible=false;host.add(o);map.set(id,o);return o;};
 let a=add('ash-spear');
 mesh(a,cylinder,ash,0,.33,0,.115,2.93,.115);mesh(a,cylinder,brass,0,1.33,0,.13,.43,.133);
 for(const sign of [-1,1]){const h=mesh(a,gem,steel,.16*sign,1.77,0,.32,1.12,.12);h.rotation.z=sign*.17;}
 mesh(a,gem,ember,0,1.82,.072,.143,.77,.067);mesh(a,box,brass,0,1.52,0,.49,.085,.17);
 a=add('lime-fan');handle(a,.48);
 const s=new T.Shape();s.moveTo(0,.12);
 for(let i=0;i<=14;i++){const q=(i-7)*.156,r=1.53+(i%2?.015:.078);s.lineTo(sin(q)*r,.15+cos(q)*r);}
 s.closePath();
 mesh(a,shape(s),chalk,0,0,-.058);
 for(let i=-6;i<=6;i++){
  const t=i*.159;mesh(a,box,i%3===0?jade:brass,sin(t)*.72,.15+cos(t)*.72,.08,.045,1.35,.042).rotation.z=-t;
 }
 a=add('dragon');handle(a,.83);
 for(let i=0;i<7;i++){const o=mesh(a,ring,i%2?iron:brass,.042*sin(i*.71),.16+i*.195,0,.21);o.rotation.y=i%2?PI*.43:0;}
 const h=new T.Shape();h.moveTo(.02,0);h.quadraticCurveTo(.47,.97,1.45,.31);h.quadraticCurveTo(1.03,.39,.60,-.12);h.quadraticCurveTo(.16,-.28,.02,0);
 mesh(a,shape(h),steel,-.18,1.43,-.025);
 mesh(a,gem,jade,.27,1.52,.063,.22,.48,.115);
 a=add('nameless');handle(a,.67);
 const k=new T.Shape();[[0,0],[-.24,.35],[-.19,.69],[-.26,1.49],[-.12,2.07],[.18,1.82],[.25,1.42],[.19,.24]].forEach(([x,y],i)=>i?k.lineTo(x,y):k.moveTo(x,y));k.closePath();
 mesh(a,shape(k),abyss,0,0,-.03);
 for(let i=0;i<4;i++){const q=mesh(a,gem,lilac,-.04,.48+i*.38,.095,.11,.46,.047);q.rotation.z=.21*(i%2?1:-1);}
 a=add('eclipsed');handle(a,.38);
 const d=new T.Shape();d.moveTo(-.1,.0);d.quadraticCurveTo(-.42,.74,.08,1.47);d.quadraticCurveTo(.34,.62,.14,.0);d.closePath();
 mesh(a,shape(d),iron,0,0,-.032);
 mesh(a,gem,ember,.021,.83,.08,.112,1.052,.064);
 return map;
}
