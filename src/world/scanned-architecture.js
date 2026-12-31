import * as T from 'three';
// Poly Haven CC0-1.0 scans: locally bundled derivatives; no runtime connection.
const names=['boards','timber','painted','roof','roofMetal','stone','concrete','canvas','floor','steel'];
const surfaces=new Map();
const loader=typeof document!=='undefined'?new T.TextureLoader():null;
async function read(name,key){
 const map=await loader.loadAsync(new URL(`../../assets/materials/architecture/${name}-${key}.jpg`,import.meta.url).href);
 map.colorSpace=key==='color'?T.SRGBColorSpace:T.NoColorSpace;
 map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.anisotropy=4;return map;
}
// All scan maps settle before the texture-sharing and door clones are created.
// A missing optional local file falls back to the existing deterministic family.
if(loader)await Promise.all(names.map(async name=>{
 try{
  const [map,normalMap,orm]=await Promise.all(['color','normal','orm'].map(key=>read(name,key)));
  surfaces.set(name,{map,normalMap,normalScale:new T.Vector2(.80,.80),roughnessMap:orm,aoMap:orm,aoMapIntensity:.85,...(['roofMetal','steel'].includes(name)?{metalnessMap:orm}:{} )});
 }catch{}
}));
const aliases={plaster:'concrete',linen:'canvas'};
export const scannedArchitectureSurface=name=>surfaces.get(aliases[name]??name);
export const scannedArchitectureCount=()=>surfaces.size;
