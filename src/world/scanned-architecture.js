import * as T from 'three';
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js';
import {architectureCompressedName,shouldUseArchitectureCompression,architectureTransfer} from './architecture-compressed-policy.js';
// Poly Haven CC0-1.0 scans: locally bundled derivatives; no runtime connection
// to the source site. Prepare after renderer capability discovery, before any
// geometry makes cached/shared copies of the scan materials.
const names=['boards','timber','painted','roof','roofMetal','stone','concrete','canvas','floor','steel'];
const surfaces=new Map();
const loader=typeof document!=='undefined'?new T.TextureLoader():null;
let preparation=null;
const diagnostics={attempted:false,compressed:0,original:0,failed:0,levels:0,sourceBytes:0,decodedEstimateBytes:0};
function configure(map,key,compressed){
 map.colorSpace=architectureTransfer(key)==='srgb'?T.SRGBColorSpace:T.NoColorSpace;
 map.wrapS=map.wrapT=T.RepeatWrapping;
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
 if(compressed){map.generateMipmaps=false;map.flipY=false;}
 map.anisotropy=4;return map;
}
async function readOriginal(name,key){
 const map=await loader.loadAsync(new URL(`../../assets/materials/architecture/${name}-${key}.jpg`,import.meta.url).href);
 diagnostics.original++;
 diagnostics.decodedEstimateBytes+=Math.round((map.image?.width??0)*(map.image?.height??0)*4*4/3);
 return configure(map,key,false);
}
async function read(name,key,ktx){
 if(ktx){
  let map=null;
  try {
   // Local KTX only; on any unavailable or undecodable derivative use the
   // original JPG rather than leave a wall untextured or block boot.
   map=await ktx.loadAsync(new URL('../../assets/materials/architecture/ktx2/'+architectureCompressedName(name,key),import.meta.url).href);
   if(!map.isCompressedTexture||map.format===T.RGBAFormat||!map.mipmaps?.length){map.dispose();map=null;throw Error('KTX target not block compressed');}
   diagnostics.compressed++;
   diagnostics.levels+=map.mipmaps.length;
   diagnostics.sourceBytes+=map.mipmaps.reduce((n,m)=>n+(m.data?.byteLength??0),0);
   return configure(map,key,true);
  } catch {diagnostics.failed++;}
 }
 return readOriginal(name,key);
}
export function prepareScannedArchitecture(renderer,{allowCompressed=true}={}){
 if(preparation)return preparation;
 if(!loader)return Promise.resolve();
 preparation=(async()=>{
  let ktx=null;
  const supports=allowCompressed&&shouldUseArchitectureCompression(ext=>renderer?.extensions?.has(ext));
  if(supports){
   try {
    ktx=new KTX2Loader().setTranscoderPath(new URL('../../assets/runtime/basis/',import.meta.url).href).setWorkerLimit(2);
    ktx.detectSupport(renderer);diagnostics.attempted=true;
   }catch{ktx?.dispose();ktx=null;}
  }
  try{
   await Promise.all(names.map(async name=>{
    try{
     const [map,normalMap,orm]=await Promise.all(['color','normal','orm'].map(key=>read(name,key,ktx)));
     surfaces.set(name,{map,normalMap,normalScale:new T.Vector2(.80,.80),roughnessMap:orm,aoMap:orm,aoMapIntensity:.85,...(['roofMetal','steel'].includes(name)?{metalnessMap:orm}:{} )});
    }catch{diagnostics.failed++;}
   }));
  } finally {ktx?.dispose();}
 })();
 return preparation;
}
const aliases={plaster:'concrete',linen:'canvas'};
export const scannedArchitectureSurface=name=>surfaces.get(aliases[name]??name);
export const scannedArchitectureCount=()=>surfaces.size;
export const scannedArchitectureStats=()=>({...diagnostics,surfaces:surfaces.size});
