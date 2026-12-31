// Offline-only derivative: Poly Haven CC0 scans; meshoptimizer 0.24.0 MIT.
// Usage: node tools/build-cc0-rocks.mjs SOURCE_FOLDER MESHOPT_MODULE
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const source=resolve(process.argv[2]),{MeshoptSimplifier:s}=await import(pathToFileURL(resolve(process.argv[3])));
await s.ready;
const encode=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64');
const entries=[];
function processSet(folder,file,prefix,face=false){
 const path=resolve(source,folder,file),doc=JSON.parse(readFileSync(path)),bin=readFileSync(resolve(source,folder,doc.buffers[0].uri));
 function data(i){
  const a=doc.accessors[i],v=doc.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3}[a.type],bytes={5121:1,5123:2,5125:4,5126:4}[a.componentType];
  const off=(v.byteOffset??0)+(a.byteOffset??0),out=new Float32Array(a.count*n);
  for(let k=0;k<out.length;k++){const ptr=off+Math.floor(k/n)*(v.byteStride??n*bytes)+(k%n)*bytes;out[k]=a.componentType===5121?bin.readUInt8(ptr):a.componentType===5123?bin.readUInt16LE(ptr):a.componentType===5125?bin.readUInt32LE(ptr):bin.readFloatLE(ptr);}
  return out;
 }
 doc.meshes.forEach((mesh,i)=>{
  const pr=mesh.primitives[0],sourcePos=data(pr.attributes.POSITION),sourceNorm=data(pr.attributes.NORMAL),sourceUV=data(pr.attributes.TEXCOORD_0),srcIndices=Uint32Array.from(data(pr.indices));
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(let k=0;k<sourcePos.length;k++){const axis=k%3;min[axis]=Math.min(min[axis],sourcePos[k]);max[axis]=Math.max(max[axis],sourcePos[k]);}
  const targetMin=face?[-.50,-.50,-.50]:[-.88,-.85,-.88],targetMax=face?[.50,.50,.50]:[.88,.96,.88];
  const scales=min.map((x,k)=>(targetMax[k]-targetMin[k])/(max[k]-x));
  const pos=sourcePos.map((x,k)=>(x-min[k%3])*scales[k%3]+targetMin[k%3]);
  const norm=new Float32Array(sourceNorm.length);
  for(let i=0;i<norm.length;i+=3){const v=[sourceNorm[i]/scales[0],sourceNorm[i+1]/scales[1],sourceNorm[i+2]/scales[2]],l=Math.hypot(...v)||1;for(let k=0;k<3;k++)norm[i+k]=v[k]/l;}
  const att=new Float32Array(pos.length/3*5);
  for(let i=0;i<pos.length/3;i++){att.set(norm.subarray(i*3,i*3+3),i*5);att.set(sourceUV.subarray(i*2,i*2+2),i*5+3);}
  const [hi,err0]=s.simplifyWithAttributes(srcIndices,pos,3,att,5,[.30,.30,.30,.15,.15],null,(face?3000:1600)*3,.045,['LockBorder']);
  // Compact to only high LOD vertices; lower levels reference same arrays.
  const map=new Map(),orig=[];
  for(const idx of hi)if(!map.has(idx)){map.set(idx,orig.length);orig.push(idx);}
  const p=new Float32Array(orig.length*3),n=new Float32Array(orig.length*3),uv=new Float32Array(orig.length*2),attrs=new Float32Array(orig.length*5);
  orig.forEach((v,i)=>{p.set(pos.subarray(v*3,v*3+3),i*3);n.set(norm.subarray(v*3,v*3+3),i*3);uv.set(sourceUV.subarray(v*2,v*2+2),i*2);attrs.set(att.subarray(v*5,v*5+5),i*5);});
  const high=Uint32Array.from(hi,v=>map.get(v));
  const [mid,err1]=s.simplifyWithAttributes(high,p,3,attrs,5,[.25,.25,.25,.12,.12],null,(face?1050:480)*3,.075,['LockBorder']);
  const [low,err2]=s.simplifyWithAttributes(high,p,3,attrs,5,[.18,.18,.18,.08,.08],null,(face?380:128)*3,.12,['LockBorder']);
  const chip=(!face&&i===5)?s.simplifyWithAttributes(high,p,3,attrs,5,[.08,.08,.08,.03,.03],null,48*3,.25,['LockBorder'])[0]:null;
  const naturalHeight=face?1:Math.max(.66,Math.min(1,(max[1]-min[1])/Math.max(max[0]-min[0],max[2]-min[2])*1.15));
  const entry={id:prefix+i,naturalHeight,positions:encode(p),normals:encode(n),uv:encode(uv),high:encode(Uint16Array.from(high)),mid:encode(Uint16Array.from(mid)),low:encode(Uint16Array.from(low)),...(chip?{chip:encode(Uint16Array.from(chip)),chipTriangles:chip.length/3}:{}),triangles:[high.length/3,mid.length/3,low.length/3],errors:[err0,err1,err2],originalTriangles:srcIndices.length/3,bounds:[targetMin,targetMax],sourceSha256:createHash('sha256').update(bin).digest('hex')};entries.push(entry);
  console.log(entry.id,entry.originalTriangles,'->',entry.triangles,entry.errors,'vertices',orig.length);
 });
}
processSet('rock-set','rock_moss_set_01_1k.gltf','stone');
processSet('rock-face','rock_face_02_1k.gltf','face',true);
writeFileSync(new URL('../src/world/rock-scan-data.js',import.meta.url),`// Generated derivative of Poly Haven Rock Moss Set 01 and Rock Face 02 (CC0 1.0).
// See tools/assets/polyhaven-rocks.md for exact source hashes. Meshoptimizer 0.24.0 MIT.
export const ROCK_SCAN_DATA=Object.freeze(${JSON.stringify(entries)});\n`);
