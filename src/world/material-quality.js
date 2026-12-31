import {textureFilterBudget} from '../ui/graphics-settings.js';
const MAPS=['map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap','bumpMap','lightMap','alphaMap'];
// Called once per art tier and for asynchronously loaded actor assets. Avoid
// touching non-mipmapped UI/data textures and never re-upload per frame.
export function applyMaterialQuality(root,renderer,profile){
 const target=textureFilterBudget(profile,renderer.capabilities.getMaxAnisotropy());
 const visited=new Set();
 root.traverse(node=>{
  if(!node.isMesh||!node.material)return;
  for(const material of Array.isArray(node.material)?node.material:[node.material]){
   for(const name of MAPS){
    const map=material[name];
    if(!map?.isTexture||visited.has(map)||!map.generateMipmaps)continue;
    visited.add(map);
    if(map.anisotropy!==target){map.anisotropy=target;if(map.image)map.needsUpdate=true;}
   }
  }
 });
 return {target,textures:visited.size};
}
