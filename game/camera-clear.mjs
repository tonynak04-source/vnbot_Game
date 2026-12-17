// Small chase-camera visibility volume, used by both renderers. It trims
// near-side art only: physics, landmarks in front, and distant forms stay put.
export function obscuresPlayer(camera,p,x,y,z,rx,ry,rz=rx){
 const dx=camera.position.x-p.x,dz=camera.position.z-p.z,s=dx*dx+dz*dz;
 if(s<.01)return false;
 const cx=x-p.x,cz=z-p.z,raw=(cx*dx+cz*dz)/s;
 if(raw<-.21||raw>1.34)return false;
 const t=Math.max(.02,Math.min(1.015,raw));
 const a=cx-t*dx,b=cz-t*dz,ey=.86+t*(camera.position.y-.86);
 const side=Math.max(rx,rz)*.89+.34+(1-t)*.31,vertical=ry*.92+.30;
 return (a*a+b*b)/(side*side)+(y-ey)*(y-ey)/(vertical*vertical)<1;
}
