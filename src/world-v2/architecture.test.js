import test from 'node:test';
import assert from 'node:assert/strict';
import {HOUSE_SPECS,roofProfile} from './architecture-layout.js';
import {architectureTexels} from './architecture-texture-data.js';
test('each of the eight house roles retains its original collision envelope and doorway',()=>{
 assert.equal(Object.keys(HOUSE_SPECS).length,8);
 for(const [role,s] of Object.entries(HOUSE_SPECS)){
   assert.equal(s.half,role==='story'?2.7:3.4);assert.equal(s.depth,role==='story'?2.5:3);
   assert.equal(2*s.opening,role==='story'?1.3:3);
   assert.ok(2*s.opening>=1.10755);
   assert.ok(s.windowX-s.windowW/2>s.opening);
   const p=roofProfile(s.half,s.height,s.pitch);assert.ok(p.ridge>s.height&&p.length>s.half);
 }
});
test('all PBR surfaces include varied albedo, correlated normal and roughness, deterministic tiling',()=>{
 for(const kind of ['timber','boards','stone','roof','steel','concrete','plaster','moss','canvas','floor']){
  const a=architectureTexels(kind,64),b=architectureTexels(kind,64);
  assert.deepEqual(a,b);assert.equal(a.size,64);
  for(const name of ['albedo','normal','roughness']){
   assert.equal(a[name].length,64*64*4);
   assert.ok(new Set(a[name].filter((_,i)=>i%4===0)).size>3,kind+' '+name);
   assert.ok(a[name].every((v,i)=>i%4!==3||v===255));
  }
  for(let i=2;i<a.normal.length;i+=4)assert.ok(a.normal[i]>=128);
 }
});
