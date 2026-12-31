import * as T from 'three';
import {cushionRings,metricSurfaceUV,STRUCTURAL_MATERIALS} from './structural-art-data.js';

// CPU-authored metric UVs for non-instanced moving furniture. The orientation
// is baked before applying each piece's transform/merge, so door grain follows
// the slat instead of stretching across the complete assembly.
export function metricBoxGeometry(w,h,d,kind='timber'){
 const g=new T.BoxGeometry(w,h,d),p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;
 const {directional,repeat}=STRUCTURAL_MATERIALS[kind]??STRUCTURAL_MATERIALS.timber;
 for(let i=0;i<p.count;i++){
  const a=metricSurfaceUV([p.getX(i)/w,p.getY(i)/h,p.getZ(i)/d],[n.getX(i),n.getY(i),n.getZ(i)],[w,h,d],directional);
  uv.setXY(i,a[0]*repeat[0],a[1]*repeat[1]);
 }
 return g;
}
function geometry(positions,uv,indices){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();return g;
}
// Soft rounded rectangular padded volume, with multiple irregular surface
// rings and a slightly bowed top/bottom. Fits the original ±.5 envelope.
export function fabricCushionGeometry(segments=16){
 const rings=cushionRings(segments),p=[],uv=[],idx=[];
 for(const row of rings)for(const v of row){p.push(...v);uv.push(v[0]+.5,v[2]+.5);}
 for(let j=0;j<rings.length-1;j++)for(let i=0;i<segments;i++){
  const a=j*segments+i,b=j*segments+(i+1)%segments,c=a+segments,d=b+segments;
  idx.push(a,c,b,b,c,d);
 }
 const bottom=p.length/3,top=bottom+1;p.push(0,-.46,0,.03,.485,-.02);uv.push(.5,.5,.53,.48);
 for(let i=0;i<segments;i++){
  const next=(i+1)%segments,a=(rings.length-1)*segments+i,b=(rings.length-1)*segments+next;
  idx.push(bottom,i,next,top,b,a);
 }
 return geometry(p,uv,idx);
}
export function hangingClothGeometry(){
 const g=new T.PlaneGeometry(1,1,10,5),p=g.attributes.position;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),v=y+.5;
  p.setXYZ(i,x*(.92+.08*v),y+.025*Math.sin(x*21)*(1-v),.34*Math.sin(x*16+v*.9)*(1-v*.65)+.08*Math.sin(y*7+x*5));
 }
 g.computeVertexNormals();return g;
}
// A real hollow half-round eaves channel with a visible rim, not a solid bar.
export function gutterGeometry(){
 const p=[],uv=[],idx=[],n=8;
 for(const r of [.49,.36])for(let i=0;i<=n;i++){
  const a=i/n*Math.PI;for(const z of [-.5,.5]){p.push(Math.cos(a)*r,-Math.sin(a)*r,z);uv.push(i/n,z+.5);}
 }
 const offset=(n+1)*2;
 for(const ring of [0,offset])for(let i=0;i<n;i++){
  const a=ring+i*2,b=a+1,c=a+2,d=a+3;idx.push(a,b,c,c,b,d);
 }
 for(const i of [0,n]){const a=i*2,b=a+1,c=a+offset,d=b+offset;idx.push(a,c,b,b,c,d);}
 return geometry(p,uv,idx);
}
// Extruded steel arch cross-section used as one contiguous structural support.
export function vaultRibGeometry(segments=12){
 const p=[],uv=[],idx=[];
 for(let i=0;i<=segments;i++){
  const a=i/segments*Math.PI;
  for(const [x,rad] of [[-.5,.974],[.5,.974],[.5,1.026],[-.5,1.026]]){
   p.push(x,Math.sin(a)*.65*rad,Math.cos(a)*rad);uv.push(i/segments,rad);
  }
 }
 for(let i=0;i<segments;i++)for(let j=0;j<4;j++){
  const a=i*4+j,b=i*4+(j+1)%4,c=a+4,d=b+4;idx.push(a,b,c,b,d,c);
 }
 idx.push(0,2,1,0,3,2,segments*4,segments*4+1,segments*4+2,segments*4,segments*4+2,segments*4+3);
 return geometry(p,uv,idx);
}

// Sagging woven cord set against a wall rack. Two crossed, narrow curved
// strips per strand provide a three-dimensional silhouette at phone scale.
export function fishingNetGeometry(){
 const p=[],uv=[],idx=[];
 const strand=(axis,level)=>{
  const first=p.length/3,steps=6;
  for(let i=0;i<=steps;i++){
   const t=i/steps,u=t-.5,v=level,bulge=.18*Math.sin(t*Math.PI)*Math.cos(level*Math.PI),weave=.045*Math.sin(t*Math.PI*10+level*14);
   const x=axis?u:v,y=axis?v-.055*Math.sin(t*Math.PI):u,z=bulge+weave;
   const w=.007;
   p.push(x+(axis?0:-w),y+(axis?-w:0),z,x+(axis?0:w),y+(axis?w:0),z,x,y,z-w,x,y,z+w);
   uv.push(t,0,t,1,t,0,t,1);
  }
  for(let i=0;i<steps;i++)for(const c of [0,2]){const a=first+i*4+c,b=a+1,d=a+4,e=b+4;idx.push(a,b,d,b,e,d);}
 };
 for(let i=0;i<9;i++){const f=i/8-.5;strand(true,f);strand(false,f);}
 return geometry(p,uv,idx);
}
