import {createPropContactShadow} from "./contact-shadows.js";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import {applyMatteHighlights} from "./matte-material.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const ids=new Set(["field-table-a","field-table-b","crate-a","crate-b","folding-stool","hurricane-lantern","open-toolbox","enamel-pot","field-thermos"]);
const assets=new Map(),loader=new GLTFLoader();
const materialPlaceholder=new T.MeshStandardMaterial({color:0x39362f,roughness:1});

function load(id){
  if(assets.has(id))return assets.get(id);
  const entry={state:"pending"};
  entry.promise=loader.loadAsync(new URL("../../assets/environment/cc0-camp/"+id+".glb",import.meta.url).href).then(({scene})=>{
    scene.updateMatrixWorld(true);
    const groups=new Map();
    scene.traverse(o=>{
      if(!o.isMesh)return;
      const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
      geo.applyMatrix4(o.matrixWorld);
      const mats=Array.isArray(o.material)?o.material:[o.material];
      const ranges=geo.groups.length?geo.groups:[{start:0,count:geo.getAttribute("position").count,materialIndex:0}];
      for(const range of ranges){
        const mat=mats[range.materialIndex]??mats[0],slice=new T.BufferGeometry();
        for(const name of ["position","normal","uv"]){
          const a=geo.getAttribute(name);
          if(a)slice.setAttribute(name,new T.BufferAttribute(a.array.slice(range.start*a.itemSize,(range.start+range.count)*a.itemSize),a.itemSize,a.normalized));
        }
        if(!groups.has(mat))groups.set(mat,[]);
        groups.get(mat).push(slice);
      }
      geo.dispose();
    });
    const materials=[],geometries=[];
    for(const [mat,slices] of groups){
      const combined=mergeGeometries(slices);
      slices.forEach(g=>g.dispose());
      // Poly Haven lantern has a physical transmission extension on its
      // brass material. That would render a second complete scene per frame
      // on mobile. Glass retains its original transparent alpha texture.
      if(mat.isMeshPhysicalMaterial)mat.transmission=0;
      if(!mat.transparent){
        mat.roughness=Math.max(mat.roughness,.83);
        applyMatteHighlights(mat);
        if(id.startsWith("field-table"))mat.color.multiplyScalar(.63);
        else if(id==="folding-stool")mat.color.multiplyScalar(.78);
      }else if(id==="hurricane-lantern"){
        mat.forceSinglePass=true;mat.depthWrite=false;
      }
      materials.push(mat);geometries.push(combined);
    }
    const geometry=mergeGeometries(geometries,true);
    geometries.forEach(g=>g.dispose());
    geometry.computeBoundingBox();
    const b=geometry.boundingBox,center=b.getCenter(new T.Vector3()),size=b.getSize(new T.Vector3());
    if(!size.toArray().every(n=>Number.isFinite(n)&&n>0))throw Error("Invalid prop dimensions");
    geometry.translate(-center.x,-b.min.y,-center.z);
    entry.state="loaded";return {geometry,materials,size};
  }).catch(()=>{entry.state="failed";return null;});
  assets.set(id,entry);return entry;
}

/** Preserve existing physical bounds. The legacy mesh stays available offline. */
export function createEnvironmentalProp(id,{width,height,depth},fallback=new T.Group()){
  if(!ids.has(id)||![width,height,depth].every(n=>Number.isFinite(n)&&n>0))throw new Error("Invalid camp prop");
  const root=new T.Group(),mesh=new T.Mesh(new T.BoxGeometry(.001,.001,.001),materialPlaceholder);
  mesh.userData.environmentalProp=id;mesh.userData.environmentalLoaded=false;
  mesh.visible=false;mesh.receiveShadow=true;root.add(fallback,mesh,createPropContactShadow(width*1.22,depth*1.22,.012));
  load(id).promise.then(asset=>{
    if(!asset)return;
    mesh.geometry.dispose();mesh.geometry=asset.geometry;mesh.material=asset.materials;
    mesh.scale.set(width/asset.size.x,height/asset.size.y,depth/asset.size.z);
    mesh.userData.environmentalLoaded=true;mesh.visible=true;fallback.visible=false;
  });
  return root;
}
export function environmentalPropStatus(){
  const result={pending:0,loaded:0,failed:0};
  for(const entry of assets.values())result[entry.state]++;
  return result;
}
