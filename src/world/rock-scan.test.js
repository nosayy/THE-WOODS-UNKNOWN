import test from 'node:test';
import assert from 'node:assert/strict';
import {ROCK_SCAN_DATA} from './rock-scan-data.js';
import {scanRockVariant,scanRockLevel,scanRockRelief} from './rock-scan-layout.js';
const decode=(b,Type)=>new Type(Uint8Array.from(atob(b),c=>c.charCodeAt(0)).buffer);
test('all six CC0 stones and the cliff retain scan UV/normal geometry within the normalized envelope at three LODs',()=>{
 assert.equal(ROCK_SCAN_DATA.length,7);
 for(const d of ROCK_SCAN_DATA){
  const pos=decode(d.positions,Float32Array),normal=decode(d.normals,Float32Array),uv=decode(d.uv,Float32Array);
  assert.equal(pos.length,normal.length);assert.equal(uv.length,pos.length/3*2);
  for(let i=0;i<pos.length;i++){
   const k=i%3;assert.ok(pos[i]>=d.bounds[0][k]-.001&&pos[i]<=d.bounds[1][k]+.001);
   if(k===0)assert.ok(Math.abs(Math.hypot(normal[i],normal[i+1],normal[i+2])-1)<.001);
  }
  assert.ok(uv.every(v=>Number.isFinite(v)&&v>=-.002&&v<=1.002));
  for(const [i,l] of ['high','mid','low'].entries()){
    const ind=decode(d[l],Uint16Array);assert.equal(ind.length/3,d.triangles[i]);assert.ok(ind.every(v=>v<pos.length/3));
  }
  assert.ok(d.triangles[0]>d.triangles[1]&&d.triangles[1]>d.triangles[2]);
  assert.ok(d.triangles[0]<d.originalTriangles*.35);
  if(d.chip){assert.ok(d.chipTriangles<d.triangles[2]);assert.ok(decode(d.chip,Uint16Array).every(v=>v<pos.length/3));}
 }
});
test('rock variant stable without placement RNG and LOD hysteresis/low detail bounds',()=>{
 assert.deepEqual(new Set(Array.from({length:50},(_,i)=>scanRockVariant(i,i*.77,i*.12))),new Set([0,1,2,3,4,5]));
 assert.equal(scanRockVariant(44.2,-11.2,.3),scanRockVariant(44.2,-11.2,.3));
 assert.equal(scanRockLevel(4,1,false,2),0);
 assert.equal(scanRockLevel(18,1,false,0),0);
 assert.equal(scanRockLevel(20,1,false,0),1);
 assert.equal(scanRockLevel(31,1,false,1),1);
 assert.equal(scanRockLevel(34,1,false,1),2);
 assert.equal(scanRockLevel(5,0,true,2),2);
 assert.equal(scanRockLevel(30,0,true,1),2);
});
test('source-derived height field is deterministic, seamless and bounded (never pushes into cave)',()=>{
 for(let n=0;n<100;n++){let u=n*.037,v=n*.119;
 const r=scanRockRelief(u,v);assert.ok(r>=0&&r<=1);
 assert.ok(Math.abs(r-scanRockRelief(u+1,v+1))<1e-8);
 assert.ok(.025+.17*r>=0);
 }
});
