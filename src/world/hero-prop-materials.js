import * as T from 'three';
import {heroUV,patchHeroIrradiance} from './hero-prop-layout.js';



function localHeroResponse(material,viewmodel=false){
 material.onBeforeCompile=shader=>{shader.fragmentShader=patchHeroIrradiance(shader.fragmentShader,viewmodel);};
 material.customProgramCacheKey=()=>viewmodel?'hero-kit-light-v1':'hero-prop-light-v1';
 return material;
}

let maps,world,hand;
function textures(){
 if(maps)return maps;
 const loader=new T.TextureLoader();
 const load=(name,color)=>{const m=loader.load(new URL('../../assets/textures/field-kit/'+name+'.png',import.meta.url).href);
  m.name='Field kit / '+name;m.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;m.anisotropy=2;return m;};
 maps={map:load('albedo',true),normalMap:load('normal',false),orm:load('orm',false)};
 return maps;
}
export function heroAtlasMaterial({viewmodel=false}={}){
 const m=textures();
 const config={map:m.map,normalMap:m.normalMap,roughnessMap:m.orm,metalnessMap:m.orm,aoMap:m.orm,
  roughness:1,metalness:1,aoMapIntensity:.7,normalScale:new T.Vector2(.80,.80)};
 if(viewmodel){
  // No added light or pass. A very restrained matching diffuse floor keeps
  // dark gear legible with the torch off; local PBR lights still shape it.
  if(!hand)hand=localHeroResponse(new T.MeshStandardMaterial({...config,vertexColors:true,
   emissive:0xffffff,emissiveMap:m.map,emissiveIntensity:.065,normalScale:new T.Vector2(.92,.92)}),true);
  return hand;
 }
 if(!world)world=localHeroResponse(new T.MeshStandardMaterial(config));
 return world;
}
export function remapHeroUV(geometry,kind){
 const attr=geometry.getAttribute('uv');
 if(!attr)throw Error('Missing authored hero geometry UV');
 for(let i=0;i<attr.count;i++){
  const [u,v]=heroUV(kind,attr.getX(i),attr.getY(i));attr.setXY(i,u,v);
 }
 attr.needsUpdate=true;
 return geometry;
}
