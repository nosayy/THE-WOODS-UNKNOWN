import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import test from 'node:test';
import {createBloodDistance} from './blood-distance.js';
const bytes=await readFile(new URL('../../experiments/blood-terrain/terrain.wasm',import.meta.url));
test('compiled Blood ABI reproduces segment projection and handles invalid sets',async()=>{
 const {instance}=await WebAssembly.instantiate(bytes,{});
 const kernel=createBloodDistance(instance),lines=[{a:{x:0,z:0},dx:4,dz:0,length2:16}];
 assert.equal(kernel.distance(lines,2,3),3);
 assert.equal(kernel.distance(lines,5,2),Math.sqrt(5));
 assert.equal(kernel.distance(lines,-1,2),Math.sqrt(5));
 assert.equal(kernel.calls,3);
 assert.equal(kernel.distance([],0,0),null);
 assert.equal(kernel.distance(lines,NaN,0),null);
 assert.equal(kernel.distance([{...lines[0],length2:0}],0,0),null);
});
test('actual map, terrain, collision and shore match JS; missing WASM falls back',async()=>{
 const original=globalThis.fetch;
 const base=await import('./valley.js?base');
 globalThis.location={search:'?blood=1'};
 try{
  globalThis.fetch=async()=>new Response(bytes);
  const blood=await import('./valley.js?blood');
  assert.equal(globalThis.woodsBloodTerrain().backend,'blood-wasm');
  const funcs=['terrain','wet','blocked','floorAt','trailDistance','shoreDistance'];
  for(let z=-384;z<=384;z+=2)for(let x=-576;x<=576;x+=2){
   for(const func of funcs)assert.equal(blood[func](x,z),base[func](x,z),`${func}: ${x},${z}`);
  }
  assert.ok(globalThis.woodsBloodTerrain().calls>1e6);
  globalThis.fetch=async()=>new Response(null,{status:404});
  const fallback=await import('./valley.js?fallback');
  assert.equal(globalThis.woodsBloodTerrain().backend,'js');
  assert.equal(fallback.terrain(2,4),base.terrain(2,4));
 } finally {delete globalThis.location;delete globalThis.woodsBloodTerrain;globalThis.fetch=original;}
});
