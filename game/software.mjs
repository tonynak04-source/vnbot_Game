// Compact z-buffer fallback for computers without a usable WebGL context.
// Perspective-correct depth, two lights, fog and depth-tested translucent overlays.
import * as T from './three.mjs';
const v1=new T.Vector3(),v2=new T.Vector3(),v3=new T.Vector3(),aux=new T.Vector3();
const sun=new T.Vector3(-.70,.72,.42).normalize(),edge=new T.Vector3(.21,.42,-.9).normalize();
const mv=new T.Matrix4(),vp=new T.Matrix4(),mx=new T.Matrix4();
const counter={render:{calls:0,triangles:0}};
const gamma=Array.from({length:4096},(_,i)=>Math.round(255*new T.Color(i/4095,0,0).convertLinearToSRGB().r));
function tone(r,g,b,d){
 const fog=Math.min(.88,Math.max(0,(d-9)/39));
 return gamma[Math.min(4095,(r*(1-fog)+.045*fog)*4095|0)]<<16|
        gamma[Math.min(4095,(g*(1-fog)+.10*fog)*4095|0)]<<8|
        gamma[Math.min(4095,(b*(1-fog)+.15*fog)*4095|0)];
}
export class Canvas3D{
 constructor(){this.domElement=document.createElement('canvas');this.ctx=this.domElement.getContext('2d',{alpha:true});if(!this.ctx)throw Error('Cannot open Canvas');this.info=counter;this.w=1;this.h=1;this.rank=0;this.faces=[];}
 setClearColor(){} setPixelRatio(){}
 setSize(w,h){let sm=Math.min(1,(this.limitW||1050)/w,(this.limitH||720)/h);this.domElement.width=this.w=Math.ceil(w*sm);this.domElement.height=this.h=Math.ceil(h*sm);this.buf=this.ctx.createImageData(this.w,this.h);this.pixels=new Uint32Array(this.buf.data.buffer);this.zbuf=new Float32Array(this.w*this.h);}
 render(scene,camera){
  const ctx=this.ctx,W=this.w,H=this.h,far=46;scene.updateMatrixWorld();camera.updateMatrixWorld();vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);

  const faces=this.faces;let fi=0,calls=0;const vs=this.cache??=new WeakMap();const cp=camera.position;
  function add(obj,mtx,shade,dist,loose){
   const g=obj.geometry,mat=obj.material;if(!g||!mat||!g.attributes.position||mat.type==='ShaderMaterial'||mat.map||obj.isPoints)return;
   const at=g.attributes.position,vc=g.attributes.color,index=g.index?.array;
   const len=g.userData.used??at.count, P=at.array; let pkg=vs.get(g);if(!pkg||pkg.pos.length<len*4){pkg={pos:new Float32Array(len*4),world:new Float32Array(len*3)};vs.set(g,pkg);}const s=pkg.pos,wr=pkg.world;
   mv.multiplyMatrices(vp,mtx);const m=mv.elements,u=mtx.elements;
   for(let j=0,i=0;j<len;j++,i+=3){let x=P[i],y=P[i+1],z=P[i+2], k=j*4;let w=m[3]*x+m[7]*y+m[11]*z+m[15];if(w<.2){s[k+3]=0;continue;}
    s[k]=((m[0]*x+m[4]*y+m[8]*z+m[12])/w*.5+.5)*W;s[k+1]=(.5-(m[1]*x+m[5]*y+m[9]*z+m[13])/w*.5)*H;s[k+2]=w;s[k+3]=1;wr[i]=u[0]*x+u[4]*y+u[8]*z+u[12];wr[i+1]=u[1]*x+u[5]*y+u[9]*z+u[13];wr[i+2]=u[2]*x+u[6]*y+u[10]*z+u[14];}
   const mcol=mat.color,n=index?.length??len;calls++;
   for(let j=0;j<n;j+=3){let a=index?index[j]:j,b=index?index[j+1]:j+1,d=index?index[j+2]:j+2;let A=a*4,B=b*4,D=d*4;
    if(!s[A+3]||!s[B+3]||!s[D+3])continue;
    let ax=s[A],ay=s[A+1],bx=s[B],by=s[B+1],dx=s[D],dy=s[D+1];
    if(Math.max(ax,bx,dx)<-3||Math.min(ax,bx,dx)>W+3||Math.max(ay,by,dy)<-3||Math.min(ay,by,dy)>H+3)continue;
    let cross=(bx-ax)*(dy-ay)-(by-ay)*(dx-ax);
    if((cross>=-.10&&mat.side===T.FrontSide)||Math.abs(cross)<.18)continue;
    let z=(s[A+2]+s[B+2]+s[D+2])/3; if(z>108)continue;
    let ia=a*3,ib=b*3,ic=d*3;
    let nr=mcol?.r??1,ng=mcol?.g??1,nb=mcol?.b??1;
    if(vc){nr*= (vc.array[ia]+vc.array[ib]+vc.array[ic])/3;ng*= (vc.array[ia+1]+vc.array[ib+1]+vc.array[ic+1])/3;nb*= (vc.array[ia+2]+vc.array[ib+2]+vc.array[ic+2])/3;}
    if(shade){nr*=shade.r;ng*=shade.g;nb*=shade.b;}
    v1.fromArray(wr,ia);v2.fromArray(wr,ib).sub(v1);v3.fromArray(wr,ic).sub(v1);aux.crossVectors(v2,v3).normalize();
    if(cross>0)aux.negate();
    const flat=mat.isMeshBasicMaterial;
    const key=Math.max(0,aux.dot(sun)), rim=Math.max(0,aux.dot(edge)), up=Math.max(0,aux.y);
    let light=flat?1:.46+key*.74+rim*.41+up*.21;
    const frost=flat?0:Math.pow(rim,4)*.13, glow=flat?0:Math.pow(key,4)*.04;
    nr=nr*light+frost*.46+glow;ng=ng*(light*.98)+frost*.60+glow*.63;nb=nb*(light*1.02)+frost+glow*.25;
    let f=faces[fi]||(faces[fi]=[]);fi++;f[0]=z;f[1]=ax;f[2]=ay;f[3]=bx;f[4]=by;f[5]=dx;f[6]=dy;
    f[7]=tone(nr,ng,nb,z);f[8]=mat.opacity??1;f[9]=1/s[A+2];f[10]=1/s[B+2];f[11]=1/s[D+2];
   }
  }
  const p=new T.Vector3(), q=new T.Vector3(), col=new T.Color(),fm=new T.Matrix4();
  const hf=Math.tan(camera.fov*Math.PI/360),wf=hf*camera.aspect;
  scene.traverseVisible(obj=>{
   if(!obj.isMesh||obj.material?.type==='ShaderMaterial'||obj.material?.map)return;
   if(obj.isInstancedMesh){for(let i=0;i<obj.count;i++){obj.getMatrixAt(i,mx);fm.multiplyMatrices(obj.matrixWorld,mx);p.setFromMatrixPosition(fm);const d=p.distanceTo(cp);if(d>far&&obj.material.opacity>0.9&&p.y>-1.5)continue;
   q.copy(p).applyMatrix4(camera.matrixWorldInverse);
   const M=fm.elements, r=Math.max(Math.hypot(M[0],M[1],M[2]),Math.hypot(M[4],M[5],M[6]),Math.hypot(M[8],M[9],M[10]))*1.23;
   if((d<1.4&&q.z>-.4)||q.z>r||Math.abs(q.x)>r-q.z*wf||Math.abs(q.y)>r-q.z*hf)continue;if(obj.instanceColor)obj.getColorAt(i,col);add(obj,fm,obj.instanceColor?col:null,d,true);}}
   else{p.setFromMatrixPosition(obj.matrixWorld);add(obj,obj.matrixWorld,null,p.distanceTo(cp),obj.geometry.type!=='BufferGeometry');}
  });
  const pixels=this.pixels,Z=this.zbuf;pixels.fill(0);Z.fill(0);
  // Intersect the camera rays with the painted stone plane. The level
  // camera never rolls; the resulting depth is constant along a scanline.
  const maps=[];
  const crypt=scene.userData.realm==='crypt';
  const area=crypt?scene.userData.cryptFloor:scene.userData.regionFloor;
  const floor=crypt?null:scene.userData.floor;
  if(area)maps.push({...area,y:-.047});
  if(floor)maps.push({pixels:floor,w:1536,h:2304,minX:-12,maxX:12,minZ:-12,maxZ:24,y:0});
  if(maps.length){
   const me=camera.matrixWorld.elements,pr=camera.projectionMatrix.elements;
   const dx=me[0]*2/(W*pr[0]),dz=me[2]*2/(W*pr[0]);
   const left=(1/W-1)/pr[0];
   const baseX=me[0]*left-me[8],baseZ=me[2]*left-me[10];
   const sky=this.skyFog??=0xff4e5c44;
   for(let y=0;y<H;y++){
    const yv=(1-(y+.5)*2/H)/pr[5],dy=me[5]*yv-me[9];
    if(dy>=-.001)continue;
    const xx=baseX+me[4]*yv,zz=baseZ+me[6]*yv;
    for(const plane of maps){
     const {pixels:tex,w,h,minX,maxX,minZ,maxZ,y:baseY}=plane;
     const d=(baseY-cp.y)/dy,iz=1/d;if(d<.07||d>95||(plane.y===0&&d>67))continue;
     const sx=w/(maxX-minX),sz=h/(maxZ-minZ);
     let u=sx*(cp.x-minX+d*xx),v=sz*(cp.z-minZ+d*zz);
     const ux=sx*dx*d,vx=sz*dz*d;
     const fog=(plane.y<0?Math.min(.66,Math.max(0,(d-12)/83)):Math.min(.45,Math.max(0,(d-22)/100)));
     const left=1-fog,rr=(sky&255)*fog,gg=((sky>>8)&255)*fog,bb=((sky>>16)&255)*fog;
     for(let x=0,k=y*W;x<W;x++,k++,u+=ux,v+=vx){
      if(u<0||u>=w||v<0||v>=h)continue;
      const c=tex[(v|0)*w+(u|0)],alpha=c>>>24;if(alpha<4||plane.y===0&&alpha<128)continue;
      pixels[k]=fog?(alpha<<24)|((c&255)*left+rr)|((((c>>8)&255)*left+gg)|0)<<8|((((c>>16)&255)*left+bb)|0)<<16:c;
      Z[k]=iz;
     }
    }
   }
  }
  // Draw solid faces before alpha geometry. Unlike centroid sorting, a
  // per-pixel depth check keeps the warning glyphs below both actors.
  for(let pass=0;pass<2;pass++)for(let i=0;i<fi;i++){
   const f=faces[i],x=f[1],y=f[2],a=f[3],b=f[4],d=f[5],e=f[6],opacity=f[8];
   if((opacity<.97)!==!!pass)continue;
   const ux=a-x,uy=b-y,vx=d-x,vy=e-y,det=ux*vy-uy*vx;
   if(Math.abs(det)<.18)continue;
   const minx=Math.max(0,Math.ceil(Math.min(x,a,d)-.5)),maxx=Math.min(W-1,Math.floor(Math.max(x,a,d)-.5)),miny=Math.max(0,Math.ceil(Math.min(y,b,e)-.5)),maxy=Math.min(H-1,Math.floor(Math.max(y,b,e)-.5));if(minx>maxx||miny>maxy)continue;
   const rgb=f[7],color=0xff000000|((rgb&255)<<16)|(rgb&65280)|(rgb>>>16);
   const bu=vy/det,bv=-uy/det,cy=ux/det,cu=-vx/det,p0=f[9],p1=f[10]-p0,p2=f[11]-p0;
   for(let Y=miny;Y<=maxy;Y++){const dy=Y+.5-y,base=minx+.5-x;let u=base*bu+dy*cu,v=base*bv+dy*cy,k=Y*W+minx;
    for(let X=minx;X<=maxx;X++,u+=bu,v+=bv,k++){if(u<-.0001||v<-.0001||u+v>1.0001)continue;const inv=p0+u*p1+v*p2;if(inv>Z[k]){
      if(!pass){Z[k]=inv;pixels[k]=color}
      else{
       const orig=pixels[k],left=1-opacity;
       if(!orig)continue;
       const red=((orig&255)*left+(color&255)*opacity)|0;
       const green=(((orig>>8)&255)*left+((color>>8)&255)*opacity)|0;
       const blue=(((orig>>16)&255)*left+((color>>16)&255)*opacity)|0;
       pixels[k]=0xff000000|blue<<16|green<<8|red;
      }
     }}
   }
  }
  ctx.putImageData(this.buf,0,0);
  ctx.globalAlpha=1;this.info.render.calls=calls;this.info.render.triangles=fi;
 }
}
