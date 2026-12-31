import * as T from 'three';
import {viewmodelUV,patchViewmodelLight} from './viewmodel-layout.js';
let material;
export function getViewmodelMaterial(){
 if(material)return material;
 const loader=new T.TextureLoader();
 const load=(name,srgb=false)=>{const m=loader.load(new URL('../../assets/textures/viewmodel/'+name+'.png',import.meta.url).href);
  m.name='SR-04 / '+name;m.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;m.anisotropy=4;return m;};
 const map=load('albedo',true),normalMap=load('normal'),orm=load('orm');
 material=new T.MeshStandardMaterial({map,normalMap,roughnessMap:orm,metalnessMap:orm,aoMap:orm,normalScale:new T.Vector2(.95,.95),
  roughness:1,metalness:1,aoMapIntensity:.8,vertexColors:true,
  // Small matching albedo floor, not another light, bloom or emissive white.
  emissive:0xffffff,emissiveMap:map,emissiveIntensity:.09});
 material.onBeforeCompile=shader=>{shader.fragmentShader=patchViewmodelLight(shader.fragmentShader);};
 material.customProgramCacheKey=()=>'sr04-close-pbr-v2';
 return material;
}
export function remapViewmodelUV(g,surface){
 const attr=g.getAttribute('uv');
 if(!attr)throw Error('Missing UV '+surface);
 for(let i=0;i<attr.count;i++){const [u,v]=viewmodelUV(surface,attr.getX(i),attr.getY(i));attr.setXY(i,u,v*.5+.5);}
 attr.needsUpdate=true;return g;
}
