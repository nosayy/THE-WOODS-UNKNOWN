import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {parseForestSource} from './forest-source-data.js';
test('authored source trees have nine bounded LOD meshes inside render-culling envelope',()=>{
 const bytes=fs.readFileSync(new URL('../../assets/models/forest-source/forest-meshes.bin',import.meta.url));
 const result=parseForestSource(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
 assert.equal(result.length,11);
 for(let v=0;v<3;v++){
  const [near,mid,far]=result.slice(v*3,v*3+3);
  assert.ok(near.positions.length>mid.positions.length&&mid.positions.length>far.positions.length);
  assert.ok(near.positions.length/9<=5000&&mid.positions.length/9<=1300&&far.positions.length/9===4);
  for(const g of [near,mid,far])for(let i=0;i<g.positions.length;i+=3){
   assert.ok(Math.hypot(g.positions[i],g.positions[i+2])<=.40);
   assert.ok(g.positions[i+1]>=-.05&&g.positions[i+1]<=1.09);
  }
 }
 assert.throws(()=>parseForestSource(new ArrayBuffer(16)));
 assert.throws(()=>parseForestSource(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength-4)));
});

test("source hero LOD is close-range only; all blends remain guarded when moving",async()=>{
 const {forestLodBands,forestLodWeights,forestLodLevels}=await import("./forest-art.js");
 const b=forestLodBands(true,2,true);assert.deepEqual(b.near,[5,8]);assert.deepEqual(b.far,[23,27]);
 for(let d=0;d<72;d+=.25)for(const off of [-1.99,0,1.99]){
  const w=forestLodWeights(d,true,72,2,true),l=forestLodLevels(Math.max(0,d+off),true,72,2,true);
  w.forEach((v,i)=>{if(v>0)assert.ok(l.includes(i));});
 }
});
