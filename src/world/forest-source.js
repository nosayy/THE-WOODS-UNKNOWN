import * as T from 'three';
import {parseForestSource} from './forest-source-data.js';

// Optional High-only asset, local to the package. Low/Balanced do not load or
// allocate these meshes. If load fails the equivalent old LOD remains usable.
export async function loadSourceForest(){
 const urls={mesh:new URL('../../assets/models/forest-source/forest-meshes.bin',import.meta.url),
  atlas:new URL('../../assets/models/forest-source/foliage-atlas.webp',import.meta.url)};
 const response=await fetch(urls.mesh);
 if(!response.ok)throw Error('Source forest unavailable');
 const source=parseForestSource(await response.arrayBuffer());
 const atlas=await new T.TextureLoader().loadAsync(urls.atlas.href);
 atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=8;atlas.magFilter=T.LinearFilter;
 atlas.minFilter=T.LinearMipmapLinearFilter;atlas.generateMipmaps=true;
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
