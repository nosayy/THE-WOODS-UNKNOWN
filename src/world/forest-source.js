import * as T from 'three';
import {parseForestSource} from './forest-source-data.js';

// One shared texture across the canopy, saplings and ground-cover. All quality
// presets use the same local CC0 source silhouette; fallback is only for failure.
let sourceAtlas=null;
export function loadSourceForestAtlas(){
 if(!sourceAtlas)sourceAtlas=new T.TextureLoader().loadAsync(new URL('../../assets/models/forest-source/foliage-atlas.webp',import.meta.url).href).then(atlas=>{
  atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4;atlas.magFilter=T.LinearFilter;
  atlas.minFilter=T.LinearMipmapLinearFilter;atlas.generateMipmaps=true;return atlas;
 }).catch(error=>{sourceAtlas=null;throw error;});
 return sourceAtlas;
}
export async function loadSourceForest(){
 const urls={mesh:new URL('../../assets/models/forest-source/forest-meshes.bin',import.meta.url)};
 const response=await fetch(urls.mesh);
 if(!response.ok)throw Error('Source forest unavailable');
 const source=parseForestSource(await response.arrayBuffer());
 const atlas=await loadSourceForestAtlas();
 const geometries=source.map(record=>{
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(record.positions,3));
  g.setAttribute('normal',new T.BufferAttribute(record.normals,3));
  g.setAttribute('uv',new T.BufferAttribute(record.uv,2));
  g.setAttribute('color',new T.Uint8BufferAttribute(new Uint8Array(record.positions.length).fill(255),3,true));
  g.computeBoundingSphere();return g;
 });
 return {atlas,geometries};
}
