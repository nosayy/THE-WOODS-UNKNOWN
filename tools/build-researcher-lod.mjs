// Offline-only meshoptimizer 0.24.0 (MIT), same strategy as predator LOD.
// node tools/build-researcher-lod.mjs /path/to/meshopt_simplifier.module.js
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
if(!process.argv[2])throw Error('Provide meshoptimizer@0.24.0 meshopt_simplifier.module.js');
const {MeshoptSimplifier:s}=await import(pathToFileURL(resolve(process.argv[2])));
await s.ready;
const file=readFileSync(new URL('../assets/characters/researcher.glb',import.meta.url));
const jsonLength=file.readUInt32LE(12),j=JSON.parse(file.toString('utf8',20,20+jsonLength)),b=file.subarray(28+jsonLength);
function data(i){
 const a=j.accessors[i],v=j.bufferViews[a.bufferView];
 const n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],bytes={5121:1,5123:2,5125:4,5126:4}[a.componentType];
 const off=(v.byteOffset??0)+(a.byteOffset??0),out=new Float32Array(a.count*n);
 for(let k=0;k<out.length;k++){
  const ptr=off+Math.floor(k/n)*(v.byteStride??n*bytes)+(k%n)*bytes;
  const x=a.componentType===5121?b.readUInt8(ptr):a.componentType===5123?b.readUInt16LE(ptr):a.componentType===5125?b.readUInt32LE(ptr):b.readFloatLE(ptr);
  out[k]=x/(a.normalized?(a.componentType===5121?255:65535):1);
 }
 return out;
}
const entries=[],enc={};
for(const pr of j.meshes[0].primitives){
 const name=j.materials[pr.material].name,indices=Uint32Array.from(data(pr.indices));
 const pos=data(pr.attributes.POSITION),normal=data(pr.attributes.NORMAL),uv=data(pr.attributes.TEXCOORD_0),joints=data(pr.attributes.JOINTS_0),weights=data(pr.attributes.WEIGHTS_0),color=data(pr.attributes.COLOR_0);
 const count=pos.length/3,att=new Float32Array(count*17);
 for(let i=0;i<count;i++){
  att.set(normal.subarray(i*3,i*3+3),i*17);att.set(uv.subarray(i*2,i*2+2),i*17+3);
  for(let k=0;k<4;k++){att[i*17+5+k]=joints[i*4+k]/16;att[i*17+9+k]=weights[i*4+k];}
  att.set(color.subarray(i*4,i*4+4),i*17+13);
 }
 // Lens and the hand-mounted torch hardware are always original.
 // Rigid upper-face skin holds one Head bone, so it can simplify further.
 const keep=name==='Torch lens'||name==='Buckles and torch';
 const ratio=name==='Skin'?.18:name==='Muted sclera'||name==='Iris and pupil'?.28:.43;
 const target=Math.max(12,Math.floor(indices.length/3*ratio)*3);
 let out=indices,error=0;
 if(!keep){
  [out,error]=s.simplifyWithAttributes(indices,pos,3,att,17,
   [.35,.35,.35,.15,.15,1.3,1.3,1.3,1.3,1.3,1.3,1.3,1.3,.15,.15,.15,.10],
   null,target,.035,['LockBorder']);
 }
 const changed=out.length<indices.length;
 const binary=Buffer.alloc(out.length*2);
 for(let i=0;i<out.length;i++)binary.writeUInt16LE(out[i],i*2);
 if(changed)enc[name]=binary.toString('base64');
 entries.push({name,vertexCount:count,fullTriangles:indices.length/3,farTriangles:out.length/3,error,changed});
}
const checksum=createHash('sha256').update(file).digest('hex');
const total=entries.reduce((a,e)=>{a.fullTriangles+=e.fullTriangles;a.farTriangles+=e.farTriangles;return a;},{fullTriangles:0,farTriangles:0});
const source=`// Generated from researcher.glb by tools/build-researcher-lod.mjs.
// meshoptimizer 0.24.0 MIT, position/normal/UV/color/skin influences; index-only.
// Original V3 full geometry, clips, skin, textures, and torch are unchanged.
export const RESEARCHER_LOD=Object.freeze(${JSON.stringify({sourceSha256:checksum,...total,entries})});
const encoded=${JSON.stringify(enc)};
export function decodeResearcherFarIndices(name){
 const value=encoded[name];if(typeof value!=='string')return null;
 const raw=atob(value),out=new Uint16Array(raw.length/2);
 for(let i=0;i<out.length;i++)out[i]=raw.charCodeAt(i*2)|(raw.charCodeAt(i*2+1)<<8);
 return out;
}
`;
writeFileSync(new URL('../src/player/researcher-lod-indices.js',import.meta.url),source);
console.log(total,entries,checksum);
