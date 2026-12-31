import * as T from 'three';
import {ROCK_SCAN_DATA} from './rock-scan-data.js';
import {applyMatteHighlights} from './matte-material.js';
const geometries=new Map(),textures=new Map();
export function scannedRockNaturalHeight(id){return ROCK_SCAN_DATA.find(e=>e.id===id)?.naturalHeight??1;}
export function patchRockSpotResponse(source,chunk){
 const anchor='getSpotLightInfo( spotLight, geometryPosition, directLight );',include='#include <lights_fragment_begin>';
 if(typeof source!=='string'||typeof chunk!=='string'||!source.includes(include)||chunk.split(anchor).length!==2||source.includes('woodsRockSpotResponse'))return source;
 return source.replace(include,chunk.replace(anchor,anchor+`
   // woodsRockSpotResponse
   directLight.color *= mix(.20,1.0,smoothstep(1.7,8.0,length(spotLight.position-geometryPosition)));`));
}
export function applyScannedRockHighlights(material){
 applyMatteHighlights(material);
 const old=material.onBeforeCompile,key=material.customProgramCacheKey;
 material.onBeforeCompile=function(shader,renderer){old?.call(this,shader,renderer);shader.fragmentShader=patchRockSpotResponse(shader.fragmentShader,T.ShaderChunk.lights_fragment_begin);};
 material.customProgramCacheKey=function(){return (key?.call(this)??'')+'|cc0-rock-spot-v1';};
 return material;
}
function decode(value,Type){
 const raw=atob(value),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 return new Type(bytes.buffer);
}
export function scannedRockGeometries(id){
 if(geometries.has(id))return geometries.get(id);
 const data=ROCK_SCAN_DATA.find(e=>e.id===id);if(!data)throw Error('Unknown scanned rock '+id);
 const position=new T.BufferAttribute(decode(data.positions,Float32Array),3),normal=new T.BufferAttribute(decode(data.normals,Float32Array),3),uv=new T.BufferAttribute(decode(data.uv,Float32Array),2);
 const levels=['high','mid','low'].map(level=>{
  const g=new T.BufferGeometry();g.setAttribute('position',position);g.setAttribute('normal',normal);g.setAttribute('uv',uv);
  g.setIndex(new T.BufferAttribute(decode(data[level],Uint16Array),1));g.computeBoundingBox();g.computeBoundingSphere();return g;
 });geometries.set(id,levels);return levels;
}
let chipGeometry;
export function scannedRockChipGeometry(){
 if(chipGeometry)return chipGeometry;
 const data=ROCK_SCAN_DATA.find(e=>e.id==='stone5'),base=scannedRockGeometries('stone5')[2];
 if(!data.chip)return base;
 chipGeometry=new T.BufferGeometry();
 for(const [name,attribute] of Object.entries(base.attributes))chipGeometry.setAttribute(name,attribute);
 chipGeometry.setIndex(new T.BufferAttribute(decode(data.chip,Uint16Array),1));
 chipGeometry.boundingBox=base.boundingBox;chipGeometry.boundingSphere=base.boundingSphere;
 return chipGeometry;
}
function map(name,{color=false,repeat=false,flipY=false}={}){
 const key=name+':'+repeat+':'+flipY;
 if(textures.has(key))return textures.get(key);
 const t=new T.TextureLoader().load(new URL('../../assets/nature/rocks/'+name+'.jpg',import.meta.url).href);
 t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.flipY=flipY;
 if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;
 t.anisotropy=4;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;textures.set(key,t);return t;
}
export function scannedRockMaterial(options={}){
 return applyScannedRockHighlights(new T.MeshStandardMaterial({map:map('moss-albedo',{color:true}),normalMap:map('moss-normal'),roughnessMap:map('moss-rough'),roughness:1,metalness:0,normalScale:new T.Vector2(.80,.80),...options}));
}
export function scannedCliffMaterial(options={}){
 const arm=map('cliff-arm');
 return applyScannedRockHighlights(new T.MeshStandardMaterial({map:map('cliff-albedo',{color:true}),normalMap:map('cliff-normal'),roughnessMap:arm,roughness:1,metalness:0,side:T.DoubleSide,normalScale:new T.Vector2(.85,.85),...options}));
}
export function scannedStrataTextures(){
 return {map:map('strata-albedo',{color:true,repeat:true,flipY:true}),normalMap:map('strata-normal',{repeat:true,flipY:true}),roughnessMap:map('strata-rough',{repeat:true,flipY:true})};
}
