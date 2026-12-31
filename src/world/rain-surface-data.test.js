import test from "node:test";
import assert from "node:assert/strict";
import {PUDDLE_TILE_METRES,puddleSurfaceSample,puddleSurfaceTexels,rainSurfaceAmount,rainVisualDetail,nearestRainCovers} from "./rain-surface-data.js";

test("organic puddle mask has stable irregular pools, soil and feathered wet banks across tile seams",()=>{
 const data=puddleSurfaceTexels(96);let core=0,soil=0,halo=0;
 for(let i=0;i<data.length;i+=4){
  if(data[i]>.57*255)core++;
  if(data[i]<.08*255)soil++;
  if(data[i]<.3*255&&data[i+1]>.10*255)halo++;
 }
 const n=data.length/4;
 assert.ok(PUDDLE_TILE_METRES>=12&&PUDDLE_TILE_METRES<=30);
 assert.ok(core/n>.05&&core/n<.34,{core,n});
 assert.ok(soil/n>.42&&halo/n>.07,{soil,halo,n});
 assert.deepEqual(data,puddleSurfaceTexels(96));
 for(let i=0;i<32;i++){
  const u=i/32,v=(i*17%32)/32;
  assert.deepEqual(puddleSurfaceSample(u,v),puddleSurfaceSample(u+1,v));
  assert.deepEqual(puddleSurfaceSample(u,v),puddleSurfaceSample(u,v-1));
 }
 assert.throws(()=>puddleSurfaceTexels(0));
});
test("visual weather follows existing intensity, returns exactly dry, and scales detail without changing wetness",()=>{
 assert.deepEqual(rainSurfaceAmount(0),{wet:0,pool:0});
 assert.deepEqual(rainSurfaceAmount(NaN),{wet:0,pool:0});
 assert.deepEqual(rainSurfaceAmount(1),{wet:1,pool:1});
 assert.ok(rainSurfaceAmount(.2).pool<rainSurfaceAmount(.8).pool);
 assert.deepEqual([0,1,2].map(d=>rainVisualDetail(d).dropCount),[54,96,144]);
 assert.equal(rainVisualDetail(0).ringLayers,1);
 assert.equal(rainVisualDetail(2).ringLayers,2);
 assert.equal(rainVisualDetail(2,true).ringLayers,0);
});
test("only nearest authored roof footprints enter the bounded shader cover list",()=>{
 const rooms=[{x:100,z:0,halfX:4,halfZ:3},{x:0,z:0,halfX:3,halfZ:3},{x:5,z:0,halfX:1,halfZ:1}];
 assert.deepEqual(nearestRainCovers(rooms,0,0,2).map(r=>r.x),[0,5]);
 assert.deepEqual(nearestRainCovers(rooms,100,0,1).map(r=>r.x),[100]);
 assert.deepEqual(nearestRainCovers(rooms,NaN,0),[]);
 assert.deepEqual(nearestRainCovers([{x:0,z:0,halfX:-1,halfZ:0}],0,0),[]);
});
