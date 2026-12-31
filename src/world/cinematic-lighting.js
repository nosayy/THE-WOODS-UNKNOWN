import * as T from 'three';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import {cinematicLightingPolicy} from './cinematic-lighting-policy.js';
// Fixed source environment (CC0) used only for indirect material response,
// never as a photograph behind the real game geometry.
const ENV_URL=new URL('../../assets/textures/environment/dark_autumn_forest_1k.hdr',import.meta.url).href;
function isSurface(material){
 return material?.isMeshStandardMaterial||material?.isMeshPhysicalMaterial;
}
export function createCinematicLighting({scene,renderer,flashlight,moonLight}){
 let environment=null,environmentRequest=false,lastChildren=-1,wasHigh=false,generation=0;
 const shadow=flashlight.shadow;
 shadow.mapSize.set(1024,1024);shadow.camera.near=.20;
 shadow.bias=-.00015;shadow.normalBias=.018;shadow.intensity=.70;shadow.radius=1.2;
 moonLight.shadow.mapSize.set(1024,1024);
 moonLight.shadow.camera.left=-24;moonLight.shadow.camera.right=24;
 moonLight.shadow.camera.top=24;moonLight.shadow.camera.bottom=-24;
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
   if(g.type==='PlaneGeometry'&&(params.width>24||params.height>24))return;
   if(mats.every(m=>!m.transparent||m.alphaTest>0))node.castShadow=true;
  });
 }
 function preloadEnvironment(){
  if(environmentRequest)return;environmentRequest=true;
  if(!renderer.extensions.has('EXT_color_buffer_float'))return;
  const attempt=generation;
  new HDRLoader().loadAsync(ENV_URL).then(source=>{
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
 }
 function update({profile,outside,torch,menu=false}){
  const high=profile.cinematicLighting===true;
  const policy=cinematicLightingPolicy({high:high&&!menu,torch,outside});
  if(high&&!environmentRequest)preloadEnvironment();
  if(high&&(!wasHigh||lastChildren!==scene.children.length)){
    markRoot(scene);lastChildren=scene.children.length;
  }
  wasHigh=high;
  flashlight.castShadow=policy.torchShadow;
  moonLight.castShadow=policy.moonShadow;
  // Do not request a shadow pass in lower profiles or title presentation.
  renderer.shadowMap.enabled=policy.torchShadow||policy.moonShadow;
  if(high&&!menu&&environment){
    if(scene.environment!==environment.texture)scene.environment=environment.texture;
    scene.environmentIntensity=policy.environment;
  }else if(scene.environment===environment?.texture){
    scene.environment=null;scene.environmentIntensity=0;
  }
  return {...policy,hdrReady:Boolean(environment)};
 }
 function resetEnvironment(){
  generation++;environmentRequest=false;
  if(scene.environment===environment?.texture)scene.environment=null;
  environment?.dispose();environment=null;
  // Three recreates the shadow-map target after context restoration.
  lastChildren=-1;wasHigh=false;
 }
 return {markRoot,preloadEnvironment,update,resetEnvironment};
}
