import * as T from 'three';
import {understoryCell,UNDERSTORY_STEP,UNDERSTORY_RANGE,UNDERSTORY_GUARD} from './understory-data.js';

function plantGeometry(fern){
 const p=[],uv=[];
 const n=fern?7:10;
 for(let i=0;i<n;i++){
  const a=i*2.399963,dx=Math.sin(a),dz=Math.cos(a),tx=Math.cos(a),tz=-Math.sin(a);
  const height=fern?.31+.17*Math.sin(i*3.1)**2:.32+.25*Math.sin(i*3.2)**2;
  const reach=fern?.38+.15*Math.sin(i*4.4)**2:.08+.10*Math.cos(i*2.8)**2;
  const width=fern?.105+.035*Math.cos(i*4.5)**2:.035+.026*Math.sin(i*5)**2;
  const tile=(fern?0:3)+i%3;
  const point=(t,s)=>{
   // Three connected curved segments; genuine source texture along each
   // radially oriented frond, never an upright square billboard.
   const y=fern?height*Math.sin(t*2.04):height*t;
   const r=reach*t*t;
   const w=width*(.83+.17*Math.sin(Math.PI*t));
   return [dx*r+tx*w*s,y-.012,dz*r+tz*w*s];
  };
  const rect=(t,s)=>[(tile*170+(s===-1?5:165))/1024,1-(506-500*t)/512];
  const steps=fern?3:2;
  for(let k=0;k<steps;k++){
   const t=k/steps,u=(k+1)/steps;
   for(const [tt,ss] of [[t,-1],[t,1],[u,1],[t,-1],[u,1],[u,-1]]){
    p.push(...point(tt,ss));uv.push(...rect(tt,ss));
   }
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g;
}
export function createUnderstory(scene,env){
 let meshes=null,loading=false,lastX=Infinity,lastZ=Infinity,wasHigh=false;
 const dummy=new T.Object3D(),tint=new T.Color(),cap=320,cells=new Map();
 function cell(i,j){
  const key=i+':'+j;
  if(cells.has(key))return cells.get(key);
  const items=understoryCell(i,j,env);cells.set(key,items);
  // Fixed small neighborhood cache, no world-wide plant object allocation.
  if(cells.size>1024)cells.delete(cells.keys().next().value);
  return items;
 }
 function prepare(){
  loading=true;
  new T.TextureLoader().loadAsync(new URL('../../assets/models/understory/understory.webp',import.meta.url).href).then(map=>{
   map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   const mat=new T.MeshStandardMaterial({map,alphaTest:.28,alphaToCoverage:true,side:T.DoubleSide,roughness:.96});
   mat.customProgramCacheKey=()=> 'woods-authored-understory-v1';
   mat.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying float vUnderDistance;').replace('#include <begin_vertex>',`#include <begin_vertex>
     vec3 underCenter=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
     vUnderDistance=length(underCenter.xz-cameraPosition.xz);`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying float vUnderDistance;')
     .replace('#include <alphatest_fragment>',`diffuseColor.a*=1.-smoothstep(18.,23.,vUnderDistance);\n#include <alphatest_fragment>`);
   };
   meshes=[true,false].map(fern=>{
    const mesh=new T.InstancedMesh(plantGeometry(fern),mat,cap);mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.name='woods-authored-understory';mesh.receiveShadow=true;mesh.visible=false;mesh.count=0;scene.add(mesh);return mesh;
   });
   lastX=Infinity;
  }).catch(()=>{});
 }
 return (x,z,detail,deck=false)=>{
  const high=detail===2&&!deck&&z<400;
  if(!high){if(meshes)for(const m of meshes)m.visible=false;wasHigh=false;return;}
  if(!loading)prepare();if(!meshes)return;
  if(wasHigh&&Math.hypot(lastX-x,lastZ-z)<1.9)return;
  lastX=x;lastZ=z;wasHigh=true;
  const radius=UNDERSTORY_RANGE+UNDERSTORY_GUARD,groups=[[],[]],step=UNDERSTORY_STEP;
  for(let i=Math.floor((x-radius)/step);i<=Math.floor((x+radius)/step);i++)
   for(let j=Math.floor((z-radius)/step);j<=Math.floor((z+radius)/step);j++)
    for(const plant of cell(i,j)){
     const d=Math.hypot(plant.x-x,plant.z-z);if(d<=radius)groups[plant.fern?0:1].push({...plant,d});
    }
  for(let k=0;k<2;k++){
   const m=meshes[k],items=groups[k].sort((a,b)=>a.d-b.d).slice(0,cap);
   m.count=items.length;m.visible=!!items.length;
   items.forEach((v,i)=>{
    dummy.position.set(v.x,v.y-.012,v.z);dummy.rotation.set(0,v.yaw,0);dummy.scale.set(v.scale,v.scale,v.scale);dummy.updateMatrix();
    m.setMatrixAt(i,dummy.matrix);tint.setRGB(v.tint,v.tint*.98,v.tint*.91);m.setColorAt(i,tint);
   });
   for(const attr of [m.instanceMatrix,m.instanceColor])if(attr){attr.clearUpdateRanges();attr.addUpdateRange(0,m.count*attr.itemSize);attr.needsUpdate=true;}
   if(m.count)m.computeBoundingSphere();
  }
 };
}
