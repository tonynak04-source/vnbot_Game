// Original architectural silhouettes for Đầm Vọng. Facets are baked once:
// one draw for the sculpture and one for light sources, also on the CPU path.
import * as T from './three.mjs';

const TAU = Math.PI * 2, {cos, sin, abs} = Math;
const gold = 0xd89951, brass = 0x9c6537, glint = 0xf0c383;
const jade = 0x437271, wood = 0x702e2d, red = 0xbf483b, slate = 0x233d4c;
const stone = 0x586b70, blue = 0x344b59, ink = 0x192f3f;
const palettes = new Map();

function batch(group) {
  const buckets = [{p: [], c: []}, {p: [], c: []}];
  function triangle(a, b, c, color, lit = false) {
    const target = buckets[lit ? 1 : 0];
    if (!palettes.has(color)) palettes.set(color, new T.Color(color).toArray());
    const shade = palettes.get(color);
    target.p.push(...a, ...b, ...c);
    target.c.push(...shade, ...shade, ...shade);
  }
  function quad(a,b,c,d,col,lit) {
    triangle(a,b,c,col,lit); triangle(a,c,d,col,lit);
  }
  function finish() {
    for (const [index, data] of buckets.entries()) {
      if (!data.p.length) continue;
      const shape = new T.BufferGeometry();
      shape.setAttribute('position',new T.Float32BufferAttribute(data.p,3));
      shape.setAttribute('color',new T.Float32BufferAttribute(data.c,3));
      shape.computeVertexNormals();
      shape.computeBoundingSphere();
      const props = {vertexColors:true,side:T.DoubleSide};
      const mat = index
        ? new T.MeshBasicMaterial({...props,toneMapped:false})
        : new T.MeshStandardMaterial({...props,roughness:.76,metalness:.12});
      const mesh = new T.Mesh(shape,mat);
      mesh.name = index ? 'Lanterns & inlays' : 'Architecture';
      mesh.matrixAutoUpdate = false;
      group.add(mesh);
    }
  }
  // Two rings, with the upper centre free to lean in X and Z.
  function column(x,y,z,lo,hi,h,col,n=6,dx=0,dz=0,caps=false,lit=false) {
    const pt=(k,top)=> {
      const a=TAU*(k+.5)/n, r=top ? hi : lo;
      return [x+(top?dx:0)+r*cos(a), y+(top?h:0), z+(top?dz:0)+r*sin(a)];
    };
    for (let i=0;i<n;i++) {
      const a=pt(i,false),b=pt(i+1,false),c=pt(i+1,true),d=pt(i,true);
      if (hi===0) triangle(a,d,b,col,lit);
      else quad(a,d,c,b,col,lit);
      if (caps) {
        triangle(a,b,[x,y,z],col,lit);
        if(hi) triangle(c,d,[x+dx,y+h,z+dz],col,lit);
      }
    }
  }
  function box(x,y,z,w,h,d,col,lit=false) {
    const ends=[-1,1].map(sign=>[[x-w/2,y-h/2,z+sign*d/2],[x+w/2,y-h/2,z+sign*d/2],
      [x+w/2,y+h/2,z+sign*d/2],[x-w/2,y+h/2,z+sign*d/2]]);
    quad(...ends[0].slice().reverse(),col,lit); quad(...ends[1],col,lit);
    for(let i=0;i<4;i++) {
      const j=(i+1)%4;
      quad(ends[0][i],ends[0][j],ends[1][j],ends[1][i],col,lit);
    }
  }
  function arch(cx,cy,z,r,w,depth,col,n=16,begin=0,end=TAU,lit=false) {
    function vertex(k,inset,back) {
      const angle=begin+(end-begin)*k/n,rad=inset?r-w:r;
      return [cx+rad*cos(angle),cy+rad*sin(angle),back?z-depth:z];
    }
    for(let i=0;i<n;i++) {
      const a=vertex(i,0,0),b=vertex(i+1,0,0),c=vertex(i+1,1,0),d=vertex(i,1,0);
      quad(a,b,c,d,col,lit);
      if(!depth) continue;
      const e=vertex(i,0,1),f=vertex(i+1,0,1),g=vertex(i+1,1,1),h=vertex(i,1,1);
      quad(e,h,g,f,col,lit); quad(a,e,f,b,col,lit); quad(c,g,h,d,col,lit);
      if(i===0&&end-begin<TAU) quad(a,d,h,e,col,lit);
      if(i===n-1&&end-begin<TAU) quad(b,f,g,c,col,lit);
    }
  }
  function diamond(x,y,z,w,h,col,lit=false) {
    quad([x,y-h,z],[x+w,y,z],[x,y+h,z],[x-w,y,z],col,lit);
  }
  return {triangle,quad,column,box,arch,diamond,finish};
}

function roof(g,y,scale,lite,tomb) {
  const edge=tomb ? 0x669ba1 : red;
  const p=(t,s,f,offset=0)=> {
    const ridge=1-f, w=2.08+.86*f, curl=Math.pow(abs(t),4);
    return [scale*t*w, y+scale*(1.05*ridge*ridge+.53*curl*(.62+.38*f)+offset),scale*s*1.19*f];
  };
  const divisions=lite?6:12, rows=lite?[0,.49,1]:[0,.28,.59,1];
  const base=(t,s,f)=>[t*(2.08+.86*f)*scale,
    y+scale*(-.12+f*(-.04+.53*Math.pow(abs(t),4))),scale*s*1.19*f];
  for(const s of [-1,1]) {
    for(let i=0;i<divisions;i++) {
      const a=i*2/divisions-1,b=(i+1)*2/divisions-1;
      for(let j=1;j<rows.length;j++) {
        const from=rows[j-1],to=rows[j];
        g.quad(p(a,s,from),p(b,s,from),p(b,s,to),p(a,s,to),
          (i+j)%2 ? slate : tomb?0x2f545f:0x304856);
      }
      for (const [high,low,c] of [[0,-.068,glint],[-.068,-.16,edge]])
        g.quad(p(a,s,1,high),p(b,s,1,high),p(b,s,1,low),p(a,s,1,low),c);
      g.quad(base(a,s,1),base(b,s,1),base(b,s,0),base(a,s,0),ink);
      if(!lite&&i%2) {
        for(const f of [.28,.59]) {
          const end=f===.28?.59:1;
          g.quad(p(a,s,f,.01),p(a+.013,s,f,.01),p(a+.013,s,end,.01),p(a,s,end,.01),0x517080);
        }
      }
    }
    // Hooked ridge ends and upturned eaves, cut from gilded timber.
    for(const sign of [-1,1]) {
      const corner=p(sign,s,1);
      const v=(x,dy,dz)=>[corner[0]+sign*x*scale,corner[1]+dy*scale,corner[2]+s*dz*scale];
      g.quad(v(-.3,-.29,-.015),v(.1,-.06,0),v(.19,.46,0),v(.012,.13,0),gold);
      g.triangle(v(-.25,-.16,-.015),v(.012,.13,0),v(-.29,.02,-.045),glint);
      const u=p(sign,s,0);
      if(s>0)g.triangle(u,[u[0]-.4*sign*scale,u[1]-.21*scale,0],
        [u[0]+.18*sign*scale,u[1]+.35*scale,0],gold);
      // Seal the underside against the same stations as the curved gable.
      for(let j=1;j<rows.length;j++) {
        const a=rows[j-1],b=rows[j];
        g.quad(p(sign,s,a),p(sign,s,b),base(sign,s,b),base(sign,s,a),j%2?slate:blue);
        g.quad(p(sign,s,a),p(sign*1.002,s,a,-.068),
          p(sign*1.002,s,b,-.068),p(sign,s,b),brass);
      }
    }
  }
  g.box(0,y+1.055*scale,0,3.6*scale,.115*scale,.16*scale,gold);
}

function gate(g,lite,tomb) {
  const post=tomb?blue:wood;
  for(const s of [-1,1]) {
    const x=s*1.96, height=tomb?4.53:3.72;
    g.box(x,.215,0,.96,.43,1.00,stone);
    g.box(x,.49,0,.77,.15,.81,brass);
    g.box(x,height/2+.2,0,.54,height-.3,.63,post);
    g.box(x,height-.14,0,.84,.24,.84,tomb?jade:red);
    if(!lite) {
      for(const h of [.71,height-.48])g.box(x,h,0,.60,.116,.69,gold);
      for(const z of [-.323,.323])g.diamond(x,1.65,z,.116,.53,tomb?0x75ded4:glint,true);
    }
  }
  if(!tomb) {
    g.box(0,3.47,0,5.17,.31,.62,red);
    g.box(0,3.76,0,4.53,.33,.79,wood);
    g.box(0,3.275,0,4.57,.09,.51,glint);
    roof(g,3.96,1,lite,false);
    g.box(0,3.58,.36,1.41,.67,.18,brass);
    g.box(0,3.58,.47,1.29,.57,.08,ink);
    for(const p of [-1,0,1])g.diamond(.34*p,3.58,.52,.118,.18,p?gold:0xffedb7,true);
    for(const s of [-1,1]) {
      // A lantern and an embroidered two-tailed pennant on either side.
      const x=s*2.33,z=.85;
      g.column(x,3.34,z,.025,.025,.90,brass,4);
      g.column(x,3.18,z,.33,.18,.21,0xf17146,6,0,0,true);
      g.column(x,2.77,z,.33,.33,.41,0xffc875,6,0,0,false,true);
      g.column(x,2.58,z,.18,.33,.19,0xf17146,6);
      g.column(x,2.53,z,.19,.19,.09,gold,6,0,0,true);
      g.column(x,2.17,z,.084,.037,.38,red,5);
      const v=(u,h,d)=>[s*(2.40+u),h,-.65+d];
      g.quad(v(-.29,4.19,0),v(.27,4.19,0),v(.22,2.39,-.14),v(-.34,2.39,-.14),red);
      g.quad(v(-.34,2.39,-.14),v(.22,2.39,-.14),v(.40,1.72,.11),v(-.16,1.58,.11),wood);
      g.triangle(v(-.16,1.58,.11),v(.10,1.64,.11),v(-.11,1.22,.22),red);
      g.triangle(v(.10,1.64,.11),v(.40,1.72,.11),v(.49,1.14,.24),red);
      if(!lite) {
        for(const side of [-1,1]){
          const stamp=(x,h)=>v(x-.02,3.05+h,(h-1.14)*.14/1.8+side*.006);
          g.quad(stamp(0,-.34),stamp(.16,0),stamp(0,.34),stamp(-.16,0),gold);
        }
      }
    }
  }else{
    g.box(0,4.32,0,5.12,.24,.72,stone);
    g.box(0,4.5,0,4.63,.20,.78,jade);
    g.arch(0,2.53,.42,2.09,.49,.84,blue,lite?8:16,0,Math.PI);
    // The arch reads in both travel directions, including on the way home.
    for(const s of [-1,1]){
      g.arch(0,2.53,s*.437,1.73,.069,0,0x85dfcf,lite?8:16,0,Math.PI,true);
      g.arch(0,2.53,s*.44,2.02,.078,0,gold,lite?8:16,0,Math.PI);
      for(let i=1;i<8;i++) {
        const a=i*Math.PI/8;
        g.diamond(1.84*cos(a),2.53+1.84*sin(a),s*.46,.085,.11,glint);
      }
    }
    roof(g,4.64,1,lite,true);
    g.box(0,5.79,0,2.78,1.02,1.1,blue);
    for(const s of [-1,1]){
      g.box(1.14*s,5.8,0,.21,1.14,1.3,jade);
      g.diamond(0,5.82,.605*s,.42,.66,ink);
      g.arch(0,5.81,.64*s,.327,.088,0,0xaffff2,lite?10:20,-.35,Math.PI*1.65,true);
      g.diamond(.1,5.85,.66*s,.063,.12,glint,true);
    }
    roof(g,6.22,.68,lite,true);
    g.column(0,6.98,0,.12,0,.79,glint,6);
  }
}

function grove(g,lite) {
  const bamboo=[[-1.44,-.32,-.97,5.88],[-.89,-1.05,-.1,7.17],[.68,-.94,.49,7.78],
    [1.43,-.33,1.08,5.93],[-1.88,.27,-.18,4.31],[1.84,.47,.35,4.52]];
  for(const [id,[x,z,lean,height]] of bamboo.entries()) {
    if(lite&&id>3)break;
    const count=lite?3:5;
    const base=0x67904d,light=0x9caa52;
    const r=id<4?.174:.137;
    for(let i=0;i<count;i++) {
      const t=i/count,xx=x+lean*t,zz=z-.32*t,d=1/count;
      g.column(xx,height*t,zz,r*(1-.39*t),r*(1-.39*(t+d)),height*d,i%2?base:0x65834b,5,lean*d,-.32*d);
      if(!lite&&i)g.column(xx,height*t,zz,r*1.14*(1-.39*t),r*1.14*(1-.39*t),.079,light,5);
    }
    // Narrow sprays bend outwards instead of making spherical tree crowns.
    const tips=lite?3:4;
    for(let j=0;j<tips;j++) {
      const t=1-j*.119, leafX=x+lean*t,leafZ=z-.32*t;
      const turn=id*1.73+j*2.42;
      for(let k=-2;k<=2;k++) {
        const a=turn+.49*k;
        const l=(abs(leafX)>1.9?.68:1.17)*(1-.09*abs(k));
        const p=(u,h,w)=>[leafX+l*(cos(a)*u-sin(a)*w),height*t+h,leafZ+l*(sin(a)*u+cos(a)*w)];
        const start=p(0,0,0),end=p(1,.24-k*.24,0);
        g.triangle(start,p(.47,.28-k*.08,.112),end,k%2?0x85ae50:0x99c172);
        g.triangle(start,end,p(.46,.39-k*.08,-.105),0x4e9368);
      }
    }
  }
  // The cracked bronze bell was once hung from the bamboo scaffold.
  const n=lite?8:12;
  g.column(0,0,.22,1.56,1.32,.38,stone,n,0,0,true);
  g.column(0,.38,.22,1.32,1.34,.13,0x73874c,n,0,0,true);
  const ring=(i,r,y)=>[r*sin(TAU*i/n),y,.27+r*cos(TAU*i/n)];
  for(let i=0;i<n;i++) {
    const lower=k=>k===0||k===n?1.63:k===1?1.06:.5;
    const cut=(k,width,h)=>ring(k,width,lower(k)+h);
    g.quad(cut(i,1.06,0),cut(i+1,1.06,0),cut(i+1,1.07,.12),cut(i,1.07,.12),gold);
    g.quad(cut(i,1.07,.12),cut(i+1,1.07,.12),ring(i+1,.87,1.95),ring(i,.87,1.95),i%3?jade:0x38605c);
  }
  for(const [y,lo,hi,h,col] of [[1.95,.91,.90,.15,brass],[2.10,.85,.83,.49,jade],
    [2.59,.89,.91,.12,gold],[2.71,.85,.51,.43,0x3f756c],[3.14,.51,.22,.14,brass]])
    g.column(0,y,.27,lo,hi,h,col,n,0,0,lo===.91||lo===.89||lo===.51);
  g.arch(0,3.59,.38,.416,.135,.22,gold,lite?8:12);
  g.column(0,.75,.37,.11,.08,1.5,brass,6);
  g.column(0,.72,.37,.25,.11,.26,0xffca79,6,0,0,false,true);
  if(!lite) {
    for(let i=0;i<8;i++) {
      const a=i*TAU/8;
      const pat=(u,v)=>[.85*sin(a)+u*cos(a),2.33+v,.27+.85*cos(a)-u*sin(a)];
      g.quad(pat(0,-.18),pat(.09,0),pat(0,.18),pat(-.09,0),glint);
      const b=.72*sin(a),d=.27+.72*cos(a);
      g.triangle([b,2.99,d],[b+.20,2.97,d],[1.25*b,2.14-.19*cos(i),.27+.95*cos(a)],0x7b993e);
    }
  }
}

function pool(g,lite) {
  const n=lite?12:20;
  for(const [y,lo,hi,h,c] of [[0,2.52,2.49,.26,blue],[.26,2.52,2.52,.10,gold],[.36,2.51,2.23,.28,jade]])
    g.column(0,y,0,lo,hi,h,c,n);
  g.column(0,.64,0,2.27,2.27,.07,0x469eaa,n,0,0,true);
  // Two stepped gimbals hold the polished disk clear of the water.
  for(const s of [-1,1]) {
    g.box(1.76*s,1.55,-.25,.36,1.89,.42,stone);
    g.box(1.76*s,2.32,-.25,.57,.21,.68,gold);
    g.column(s*1.76,2.39,-.25,.25,0,.81,jade,6);
  }
  const y=3.24, faces=lite?14:24;
  g.arch(0,y,-.11,2.12,.32,.48,brass,faces);
  for(const s of [-1,1]) {
    const z=-.35+s*.263;
    const rim=(r,a,d=0)=>[r*cos(a),y+r*sin(a),z+s*d];
    for(let i=0;i<faces;i++) {
      const a=TAU*i/faces,b=TAU*(i+1)/faces;
      g.triangle([0,y,z+s*.16],rim(1.83,a),rim(1.83,b),i%3?0x4aa3af:0x68c1be);
      if(!lite)g.diamond(...rim(1.964,a,.02),.046,.094,glint);
    }
    g.arch(0,y,z,2.11,.063,0,glint,faces);
    g.arch(0,y,z+s*.03,1.84,.048,0,0x91fff1,faces,0,TAU,true);
    const arms=lite?8:12;
    for(let i=0;i<arms;i++){
      const a=TAU*i/arms,half=TAU/arms*.27;
      const tip=i%2?1.1:1.54;
      g.triangle(rim(.32,a-half,.147),rim(.32,a+half,.147),rim(tip,a,.174-.087*tip),glint,true);
    }
    g.arch(0,y,z+s*.154,.47,.11,0,0xffedac,faces,0,TAU,true);
    g.diamond(0,y,z+s*.17,.20,.27,0xe0fff1,true);
  }
  // Lily pads with a small wedge cut out, visible above still water.
  for(const side of [-1,1]) {
    const x=side*1.14,z=-1.27, n=lite?6:10;
    const pad=k=>[x+.44*cos(TAU*k/n),.721,z+.39*sin(TAU*k/n)];
    for(let k=1;k<n;k++)g.triangle([x,.744,z],pad(k-1),pad(k),k%2?0x428271:0x58a17b);
  }
  // Pleated lotus petals unfold from the bronze basin.
  for(let j=0;j<(lite?1:2);j++) {
    const count=j?7:10;
    for(let i=0;i<count;i++) {
      const a=TAU*(i+.5*j)/count;
      const p=(r,h,w=0)=>[r*sin(a)+w*cos(a),h,.86+r*cos(a)-w*sin(a)];
      const root=p(.18,.63),tip=j?p(.83,1.98):p(1.41,1.37);
      const left=p(j?.68:.92,1.22,-.33),right=p(j?.68:.92,1.22,.33),crease=p(j?.81:1.13,1.15);
      g.triangle(root,left,crease,0xad3c61);g.triangle(root,crease,right,0xd45e78);
      g.triangle(crease,left,tip,0xf9adb1);g.triangle(crease,tip,right,0xe88aa2);
    }
  }
  g.column(0,.71,.85,.23,.10,lite?.74:.90,0xffcb72,6,0,0,true,true);
}

/** Static, self-contained landmark. Front is +Z. Terrain datum is y=0. */
export function decorateLandmark(kind, {quality='full'}={}) {
  const group = new T.Group(), lite = quality === 'lite';
  group.name = 'Đầm Vọng · '+kind;
  const g = batch(group);
  switch(kind) {
    case 'dock': gate(g,lite,false); break;
    case 'forest': grove(g,lite); break;
    case 'mirror': pool(g,lite); break;
    case 'tomb': gate(g,lite,true); break;
    default: throw new RangeError('Unknown landmark: '+kind);
  }
  g.finish();
  return group;
}
