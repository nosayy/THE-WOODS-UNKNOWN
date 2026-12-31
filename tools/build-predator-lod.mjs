// Offline-only meshoptimizer simplifier; runtime has no third-party dependency.
// Usage: node tools/build-predator-lod.mjs /path/to/meshopt_simplifier.module.js
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
if(!process.argv[2])throw Error('Provide meshoptimizer@0.24.0 meshopt_simplifier.module.js');
const {MeshoptSimplifier:s}=await import(pathToFileURL(resolve(process.argv[2])));
await s.ready;
const file=readFileSync(new URL('../assets/entities/forest-predator-v4.glb',import.meta.url));
const jsonLength=file.readUInt32LE(12),j=JSON.parse(file.toString('utf8',20,20+jsonLength)),b=file.subarray(28+jsonLength),pr=j.meshes[0].primitives[0];
function data(i){
 const a=j.accessors[i],v=j.bufferViews[a.bufferView];
 const n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],bytes={5121:1,5123:2,5126:4}[a.componentType];
 const off=(v.byteOffset??0)+(a.byteOffset??0),out=new Float32Array(a.count*n);
 for(let k=0;k<out.length;k++){
  const ptr=off+Math.floor(k/n)*(v.byteStride??n*bytes)+(k%n)*bytes;
  out[k]=(a.componentType===5121?b.readUInt8(ptr):a.componentType===5123?b.readUInt16LE(ptr):b.readFloatLE(ptr))/(a.normalized?65535:1);
 }
 return out;
}
const pos=data(pr.attributes.POSITION),normal=data(pr.attributes.NORMAL),uv=data(pr.attributes.TEXCOORD_0),joints=data(pr.attributes.JOINTS_0),weights=data(pr.attributes.WEIGHTS_0),indices=Uint32Array.from(data(pr.indices));
const count=pos.length/3,att=new Float32Array(count*13);
for(let i=0;i<count;i++){
 att.set(normal.subarray(i*3,i*3+3),i*13);att.set(uv.subarray(i*2,i*2+2),i*13+3);
 for(let k=0;k<4;k++){att[i*13+5+k]=joints[i*4+k]/51;att[i*13+9+k]=weights[i*4+k];}
}
const [out,error]=s.simplifyWithAttributes(indices,pos,3,att,13,[.4,.4,.4,.25,.25,1.5,1.5,1.5,1.5,1.5,1.5,1.5,1.5],null,30000,.02);
const binary=Buffer.alloc(out.length*2);
for(let i=0;i<out.length;i++)binary.writeUInt16LE(out[i],i*2);
const checksum=createHash('sha256').update(file).digest('hex');
const source=`// Generated from our original forest-predator-v4.glb by tools/build-predator-lod.mjs.
// meshoptimizer 0.24.0, position/normal/UV/skin influence weighted simplification.
// Only triangle indices differ; original vertex, joint, skin and material buffers are shared.
export const PREDATOR_LOD=Object.freeze({sourceSha256:"${checksum}",vertexCount:${count},fullTriangles:${indices.length/3},farTriangles:${out.length/3},error:${error}});
const encoded=${JSON.stringify(binary.toString('base64'))};
export function decodePredatorFarIndices(){
 const raw=atob(encoded),out=new Uint16Array(raw.length/2);
 for(let i=0;i<out.length;i++)out[i]=raw.charCodeAt(i*2)|(raw.charCodeAt(i*2+1)<<8);
 return out;
}
`;
writeFileSync(new URL('../src/entities/predator-lod-indices.js',import.meta.url),source);
console.log({full:indices.length/3,far:out.length/3,error,bytes:binary.length,checksum});
