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

test("every facade has its own cantilevered hood footprint and above-door clearance",async()=>{
 const {FACADE_RECIPES,houseSpec}=await import("./architecture-layout.js");
 assert.equal(new Set(Object.values(FACADE_RECIPES).map(r=>r.hoodWidth)).size,8);
 for(const [role,r] of Object.entries(FACADE_RECIPES)){
  const s=houseSpec(role);
  assert.ok(r.hoodWidth>=s.opening*2&&r.hoodWidth<s.half*2);
  assert.ok(r.hood>.8&&r.hood<1.5);
 }
});

test("damp splash has varying mottled lower coverage and transparent upper edge",async()=>{
 const {wallDampTexels}=await import("./architecture-layout.js"),n=128,a=wallDampTexels(n);
 assert.equal(a.length,n*n*4);
 assert.ok(new Set(Array.from({length:n},(_,i)=>a[4*i+3])).size>20);
 assert.ok(Array.from({length:n},(_,i)=>a[4*(n*(n-1)+i)+3]).every(v=>v===0));
 assert.ok(Array.from({length:n},(_,i)=>a[4*i+3]).every(v=>v>0));
});

test("weathered glass is always transparent and mostly clear around readable center",async()=>{
 const {glassWearTexels}=await import("./architecture-layout.js"),n=128,a=glassWearTexels(n);
 assert.equal(a.length,n*n*4);
 const alpha=(x,y)=>a[(y*n+x)*4+3];
 for(let y=32;y<n-32;y++)for(let x=32;x<n-32;x++)assert.ok(alpha(x,y)<34);
 assert.ok(alpha(0,0)>alpha(64,64));
 assert.ok(Math.max(...a.filter((_,i)=>i%4===3))<=90);
});
