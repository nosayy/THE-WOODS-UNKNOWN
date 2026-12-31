import * as T from 'three';
import {ambientTraceLayout,mudTracePixel,traceSurfaceHeight} from './mud-trace-layout.js';
import {campColliders} from './intro-camp-layout.js';
function texture(kind){
 const w=48,h=80,rgba=new Uint8Array(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)rgba.set(mudTracePixel(x/(w-1),y/(h-1),kind),(y*w+x)*4);
 const t=new T.DataTexture(rgba,w,h,T.RGBAFormat);t.colorSpace=T.SRGBColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
}
// Dry subtle marks become legible in wet weather; small batches stay above
// rendered terrain at every tessellated vertex, no new geometry colliders.
export function createMudTraces(scene,opts){
 const camp=campColliders(.28);
 const rows=ambientTraceLayout({...opts,allowed:(x,z)=>opts.allowed(x,z)&&!camp.some(c=>x>c.minX&&x<c.maxX&&z>c.minZ&&z<c.maxZ)});
 const materials=new Map(['boot','scrape'].map(kind=>[kind,new T.MeshStandardMaterial({map:texture(kind),color:0xffffff,roughness:.96,transparent:true,opacity:.66,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,vertexColors:true})]));
 const cells=new Map();
 for(const row of rows){
  const key=[Math.floor(row.x/24),Math.floor(row.z/24),row.kind].join('/');if(!cells.has(key))cells.set(key,[]);
  cells.get(key).push(row);
 }
 const meshes=[];
 for(const items of cells.values()){
  const p=[],uv=[],col=[],idx=[],anchor=items[0],nx=4,nz=8,dx=anchor.kind==='boot'?.21:.28,dz=anchor.kind==='boot'?.36:.50;
  for(const item of items){
   const start=p.length/3,si=Math.sin(item.angle),co=Math.cos(item.angle);
   for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
    const u=i/nx,v=j/nz,a=(u-.5)*dx,b=(v-.5)*dz,x=item.x+a*co+b*si,z=item.z-a*si+b*co;
    const h=traceSurfaceHeight(x,z,opts.vertexHeight);
    p.push(x-anchor.x,h+.019,z-anchor.z);uv.push(item.side>0?u:1-u,v);const tone=.84+.16*item.strength;col.push(tone,tone,tone);
    if(i&&j){const k=start+j*(nx+1)+i,prev=k-nx-1;idx.push(prev-1,k-1,k,prev-1,k,prev);}
   }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingSphere();
  const mesh=new T.Mesh(geo,materials.get(anchor.kind));mesh.name='ambient-disturbed-mud';mesh.position.set(anchor.x,0,anchor.z);mesh.renderOrder=1;mesh.visible=false;mesh.receiveShadow=true;scene.add(mesh);meshes.push(mesh);
 }
 return (x,z,wet)=>{
  for(const material of materials.values()){material.opacity=.48+.42*Math.max(0,Math.min(1,wet??0));material.roughness=.96-.19*Math.max(0,Math.min(1,wet??0));}
  for(const m of meshes)m.visible=z<400&&Math.hypot(m.position.x-x,m.position.z-z)<18;
 };
}
