import test from 'node:test';
import assert from 'node:assert/strict';
import {architectureTexels} from './architecture-texture-data.js';
import {metricSurfaceUV,patchMetricUvVertex,STRUCTURAL_MATERIALS,cushionRings,geologicalSection,portalApronPoint} from './structural-art-data.js';

test('world-scale trim follows the long axis of real timbers and never stretches a texture over a whole beam',()=>{
 const p=[.3,.5,.5],n=[0,0,1];
 const upright=metricSurfaceUV(p,n,[.18,2.4,.15],true);
 const beam=metricSurfaceUV(p,n,[2.4,.18,.15],true);
 assert.equal(upright[0],1.2);assert.equal(beam[0],.72);
 assert.deepEqual(metricSurfaceUV([.5,.5,.5],[1,0,0],[.2,3,.6],false),[.3,1.5]);
 const shader=patchMetricUvVertex('#include <uv_vertex>',{directional:true,repeat:[1.2,2.3]});
 for(const field of ['USE_INSTANCING','vMapUv','vNormalMapUv','vRoughnessMapUv','vAoMapUv','metricSizeTF'])assert.ok(shader.includes(field),field);
});
test('original architecture PBR families carry distinct albedo normal roughness and crevice AO',()=>{
 for(const kind of ['timber','boards','floor','painted','linen','canvas','roof','steel','stone','concrete','plaster']){
  const a=architectureTexels(kind,64),b=architectureTexels(kind,64);assert.deepEqual(a,b);
  for(const name of ['albedo','normal','roughness','ao']){
   assert.equal(a[name].length,64*64*4);assert.ok(new Set(a[name].filter((_,i)=>i%4===0)).size>3,`${kind} ${name}`);
  }
  assert.ok(a.normal.every((v,i)=>i%4!==2||v>=128));
 }
 assert.notDeepEqual(architectureTexels('linen',64).roughness,architectureTexels('steel',64).roughness);
 assert.ok(STRUCTURAL_MATERIALS.timber.directional&&!STRUCTURAL_MATERIALS.concrete.directional);
});
test('padded furniture is a genuine bounded rounded volume with irregular cloth folds, not a cuboid',()=>{
 const rings=cushionRings(12);assert.ok(rings.length>=4);assert.ok(rings.every(r=>r.length===12));
 for(const point of rings.flat())assert.ok(point.every(v=>Number.isFinite(v)&&Math.abs(v)<=.5001));
 assert.ok(new Set(rings.flat().map(p=>p[1].toFixed(3))).size>10);
 assert.ok(Math.abs(rings[0][0][0])<Math.abs(rings[1][0][0]));
});
test('geological shell keeps the original walkable crown and the outer apron never seals its entrance',()=>{
 for(let d=0;d<30;d+=.4){
  const top=geologicalSection(d,Math.PI/2,3.85,4.45,true,'cave');
  assert.ok(top[1]>3.6 && top[1]<5.9);assert.ok(Math.abs(top[0])<.12);
  for(const side of [0,Math.PI])assert.ok(Math.abs(geologicalSection(d,side,3.85,4.45,true,'cave')[0])>3.1);
 }
 for(const mine of [false,true])for(let i=0;i<=24;i++){
  const a=i/24*Math.PI,inner=portalApronPoint(a,0,mine),outer=portalApronPoint(a,1,mine);
  assert.ok(Math.hypot(outer[0],outer[1])>=Math.hypot(inner[0],inner[1]));
 }
});
