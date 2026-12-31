import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";

// Only explicitly selected, opaque static siblings may be batched. The
// caller owns their gameplay identity: never pass interactive/moving leaves.
// Preserve material, UVs, per-vertex normals, parent/pivot, and render flags.
export function mergeStaticProps(parent,meshes,name){
 const unique=[...new Set(meshes)];
 if(unique.length<2)return 0;
 const first=unique[0],material=first.material;
 if(!material||Array.isArray(material)||material.transparent||material.userData?.metricTrim)return 0;
 const valid=mesh=>mesh.parent===parent&&mesh.isMesh&&!mesh.isInstancedMesh&&!mesh.isSkinnedMesh&&mesh.visible&&
   mesh.children.length===0&&mesh.material===material&&mesh.layers.mask===first.layers.mask&&
   mesh.castShadow===first.castShadow&&mesh.receiveShadow===first.receiveShadow&&mesh.renderOrder===first.renderOrder&&
   mesh.frustumCulled===first.frustumCulled&&mesh.geometry&&mesh.geometry.drawRange.start===0&&
   mesh.geometry.drawRange.count===Infinity&&!Object.keys(mesh.geometry.morphAttributes).length&&
   !Object.keys(mesh.userData).length&&mesh.onBeforeRender===T.Object3D.prototype.onBeforeRender&&mesh.onAfterRender===T.Object3D.prototype.onAfterRender;
 if(!unique.every(valid))return 0;
 const copies=[];let merged;
 try{
  for(const mesh of unique){
   if(mesh.matrixAutoUpdate)mesh.updateMatrix();
   copies.push(mesh.geometry.clone().applyMatrix4(mesh.matrix));
  }
  merged=mergeGeometries(copies,false);
 }catch{return 0;}
 finally{for(const geo of copies)geo.dispose();}
 if(!merged)return 0;
 const result=new T.Mesh(merged,material);
 result.name=name;result.castShadow=first.castShadow;result.receiveShadow=first.receiveShadow;
 result.renderOrder=first.renderOrder;result.layers.mask=first.layers.mask;result.frustumCulled=first.frustumCulled;
 merged.computeBoundingBox();merged.computeBoundingSphere();
 // These are startup meshes; originals may share geometry elsewhere so
 // leave source resources alone and let unreachable objects be collected.
 for(const mesh of unique)parent.remove(mesh);
 parent.add(result);
 return unique.length-1;
}
