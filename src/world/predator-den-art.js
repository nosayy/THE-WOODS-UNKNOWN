import * as T from 'three';
import {scannedRockGeometries,scannedRockMaterial} from './rock-scan.js';
// The predator's recognizable shallow root-bed. Low, non-solid details live
// off the existing route and do not claim new collision or traversable space.
export function createPredatorDenArt(anchors,floorAt){
 const root=new T.Group();root.name='predator-nests';
 let keys=new Map();const tmp=new T.Object3D(),color=new T.Color();
 const shapes={root:new T.CylinderGeometry(.41,.6,1,6),stone:scannedRockGeometries('stone4')[2].clone().scale(.5,.5,.5)};
 const mat=new T.MeshStandardMaterial({roughness:.96,color:0xffffff,flatShading:true}),stoneMat=scannedRockMaterial({color:0xd9dcd2});
 function push(type,x,y,z,w,h,d,c,yaw=0,tilt=0){
  if(!keys.has(type))keys.set(type,[]);
  tmp.position.set(x,y,z);tmp.rotation.set(0,yaw,tilt,'YXZ');tmp.scale.set(w,h,d);tmp.updateMatrix();
  keys.get(type).push([tmp.matrix.clone(),c]);
 }
 for(const a of anchors){
  if(a.z>400)continue;keys=new Map();
  const y=floorAt(a.x,a.z);
  // A subtle oval of disrupted roots and exposed slate with a clear entrance,
  // part of the terrain rather than a new collision obstacle.
  for(let i=0;i<18;i++){
   const angle=Math.PI*.22+i/(18-1)*Math.PI*1.56;
   const x=a.x+Math.sin(angle)*1.8,z=a.z+Math.cos(angle)*1.25,b=floorAt(x,z);
   push('root',x,b+.11,z,.13,.8+.32*Math.sin(i*3),.15,i%3?0x43372b:0x544235,-angle,Math.PI*.43);
   if(i%2===0)push('stone',x,b+.07,z,.55,.16,.38,0x535748,angle,.1);
  }
  for(let i=0;i<13;i++){
   const angle=i*2.39,r=.4+((i*7)%11)*.10,x=a.x+Math.sin(angle)*r,z=a.z+Math.cos(angle)*r*.58;
   push('root',x,floorAt(x,z)+.035,z,.055,.65,.065,i%2?0x30271f:0x4f4531,angle,Math.PI/2);
  }
  // Old scraped slivers signal the animal's habitat without graphic gore.
  for(let i=0;i<3;i++)push('root',a.x-.9+i*.16,y+.075,a.z-.64,.028,.48,.03,0x93806a,.4,Math.PI/2);
  for(const [kind,rows] of keys){
  const m=new T.InstancedMesh(shapes[kind],kind==='stone'?stoneMat:mat,rows.length);
  rows.forEach(([mx,c],i)=>{m.setMatrixAt(i,mx);color.set(c);if(kind==='stone'){color.r=.74+.26*color.r;color.g=.74+.26*color.g;color.b=.74+.26*color.b;}m.setColorAt(i,color);});
  m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();m.receiveShadow=true;root.add(m);
  }
 }
 return root;
}
