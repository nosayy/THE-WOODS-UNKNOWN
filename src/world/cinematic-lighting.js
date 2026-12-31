import * as T from 'three';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import {cinematicLightingPolicy} from './cinematic-lighting-policy.js';
import {shadowRelevance,selectShadowCasters} from './scene-illumination.js';
// Fixed source environment (CC0) used only for indirect material response,
// never as a photograph behind the real game geometry.
const ENV_URL=new URL('../../assets/textures/environment/dark_autumn_forest_1k.hdr',import.meta.url).href;
function isSurface(material){
 return material?.isMeshStandardMaterial||material?.isMeshPhysicalMaterial;
}
export function createCinematicLighting({scene,renderer,flashlight,moonLight}){
 let environment=null,environmentRequest=false,lastChildren=-1,wasHigh=false,generation=0,environmentPreparation=Promise.resolve();
 const candidates=new Map(), active=new Set(), near=[];
 const center=new T.Vector3(), offset=new T.Vector3(), direction=new T.Vector3(), lastPosition=new T.Vector3(Infinity,Infinity,Infinity),lastDirection=new T.Vector3();
 let budgetClock=0,lastTorch=null;
 const shadow=flashlight.shadow;
 shadow.mapSize.set(1024,1024);shadow.camera.near=.20;
 shadow.bias=-.00015;shadow.normalBias=.018;shadow.intensity=.70;shadow.radius=1.2;
 moonLight.shadow.mapSize.set(1024,1024);
 moonLight.shadow.camera.left=-20;moonLight.shadow.camera.right=20;
 moonLight.shadow.camera.top=20;moonLight.shadow.camera.bottom=-20;
 moonLight.shadow.bias=-.0002;moonLight.shadow.normalBias=.055;
 moonLight.shadow.intensity=.66;
 // Only lit surfaces that correspond to real world solids cast shadows; the
 // camera-mounted hand/torch is intentionally excluded so it cannot occlude
 // its own light. Terrain receives without duplicating an entire ground pass.
 function markRoot(root){
  root.traverse(node=>{
   if(!node.isMesh||!node.material||!node.geometry)return;
   // Forest pools own the LOD-specific caster policy; the far silhouette
   // and medium impostors must not expand the shadow pass.
   if(node.name==='forest-authored-source'||node.name==='forest-fallback'||node.name==='woods-authored-understory')return;
   for(let p=node;p;p=p.parent)if(p.isCamera||p.name==='field-kit-viewmodel'||p.name==='woods-night-sky')return;
   const mats=Array.isArray(node.material)?node.material:[node.material];
   if(!mats.some(isSurface))return;
   if(mats.some(m=>m.name?.includes('woods-watershed')||m.name?.includes('water-contour')))return;
   if(mats.some(m=>m.name==='woods-ground-photogrammetry')){node.receiveShadow=true;node.castShadow=false;return;}
   node.receiveShadow=true;
   const g=node.geometry,params=g.parameters??{};
   if(g.type==='PlaneGeometry'&&(params.width>24||params.height>24)){node.castShadow=false;return;}
   if(!mats.every(m=>!m.transparent||m.alphaTest>0)){node.castShadow=false;return;}
   if(!candidates.has(node)){
    // Actual mesh/instance bounds and budgeted draw cost, not arbitrary name
    // blacklists. Instanced geometry costs its submitted instances.
    if(!g.boundingSphere)g.computeBoundingSphere();
    if(node.isInstancedMesh&&!node.boundingSphere)node.computeBoundingSphere();
    const sphere=node.isInstancedMesh?node.boundingSphere:g.boundingSphere;
    if(!sphere||!Number.isFinite(sphere.radius)){node.castShadow=false;return;}
    const tris=Math.ceil((g.index?.count??g.attributes.position?.count??0)/3)*(node.isInstancedMesh?node.count:1);
    node.updateWorldMatrix(true,false);
    candidates.set(node,{node,sphere,tris,draws:Math.max(1,mats.length>1?g.groups.length:1),score:0});
   }
   node.castShadow=active.has(node);
  });
 }
 function updateCasters(camera,torch,outside){
  if(!camera)return;
  camera.getWorldDirection(direction);
  const position=camera.position;
  // A pose change can never wait for the cadence. The small stationary
  // refresh also handles moving doors/actors and a late loaded asset.
  if(lastTorch===torch&&position.distanceToSquared(lastPosition)<.36&&direction.dot(lastDirection)>.985&&++budgetClock<6)return;
  budgetClock=0;lastTorch=torch;lastPosition.copy(position);lastDirection.copy(direction);
  near.length=0;
  for(const entry of candidates.values()){
   const {node,sphere}=entry;
   if(!node.parent){candidates.delete(node);active.delete(node);continue;}
   center.copy(sphere.center).applyMatrix4(node.matrixWorld);
   offset.subVectors(center,position);
   const radius=sphere.radius*node.matrixWorld.getMaxScaleOnAxis();
   let score=shadowRelevance({distance:offset.length(),radius,forward:offset.dot(direction),torch});
   if(!torch&&!outside)score=0;
   if(!score)continue;
   let p=node;while(p&&p.visible)p=p.parent;
   if(p)continue;
   // Large walls and close silhouettes win; stable prior membership
   // breaks ties and avoids visible shadow toggling during small motions.
   entry.score=score*(active.has(node)?1.16:1);
   entry.tris=Math.ceil((node.geometry.index?.count??node.geometry.attributes.position?.count??0)/3)*(node.isInstancedMesh?node.count:1);
   near.push(entry);
  }
  const picked=selectShadowCasters(near,{maxDraws:torch?36:32,maxTriangles:torch?26000:22000});
  const next=new Set(picked.map(e=>e.node));
  for(const n of active)if(!next.has(n))n.castShadow=false;
  for(const n of next)n.castShadow=true;
  active.clear();for(const n of next)active.add(n);
 }
 function preloadEnvironment(){
  if(environmentRequest)return environmentPreparation;environmentRequest=true;
  if(!renderer.extensions.has('EXT_color_buffer_float'))return environmentPreparation;
  const attempt=generation;
  environmentPreparation=new HDRLoader().loadAsync(ENV_URL).then(source=>{
   if(attempt!==generation||renderer.getContext().isContextLost()){source.dispose();return;}
   let generator;
   try{
    source.mapping=T.EquirectangularReflectionMapping;
    generator=new T.PMREMGenerator(renderer);
    // One prefiltered environment. This is not a per-frame cubemap pass.
    environment=generator.fromEquirectangular(source);
   }catch(error){console.warn('Optional HDR reflection environment unavailable',error);}
   finally{generator?.dispose();source.dispose();}
  }).catch(error=>console.warn('Optional HDR reflection environment unavailable',error));
  return environmentPreparation;
 }
 function update({profile,outside,torch,menu=false,camera=null}){
  const high=profile.cinematicLighting===true;
  const policy=cinematicLightingPolicy({high:high&&!menu,torch,outside});
  if(!menu&&!environmentRequest)preloadEnvironment();
  if(high&&(!wasHigh||lastChildren!==scene.children.length)){
    markRoot(scene);lastChildren=scene.children.length;lastTorch=null;
  }
  wasHigh=high;
  if(high&&!menu){updateCasters(camera,torch,outside);}
  flashlight.castShadow=policy.torchShadow;
  moonLight.castShadow=policy.moonShadow;
  // Do not request a shadow pass in lower profiles or title presentation.
  renderer.shadowMap.enabled=policy.torchShadow||policy.moonShadow;
  if(!menu&&environment){
    if(scene.environment!==environment.texture)scene.environment=environment.texture;
    scene.environmentIntensity=policy.environment;
  }else if(scene.environment===environment?.texture){
    scene.environment=null;scene.environmentIntensity=0;
  }
  return {...policy,hdrReady:Boolean(environment),localCasters:active.size};
 }
 function resetEnvironment(){
  generation++;environmentRequest=false;environmentPreparation=Promise.resolve();
  if(scene.environment===environment?.texture)scene.environment=null;
  environment?.dispose();environment=null;
  // Three recreates the shadow-map target after context restoration.
  lastChildren=-1;wasHigh=false;lastTorch=null;
 }
 return {markRoot,preloadEnvironment,update,resetEnvironment};
}
