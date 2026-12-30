import test from "node:test";
import assert from "node:assert/strict";
import {createStorySuspense,storyCueDim,selectStoryCue} from "./story-suspense.js";

const anchors={cabin:{x:10,z:20},cave:{x:-32,z:486},lumen:{x:-74,z:486},mast:{x:200,z:-100}};
const state={cabinRead:true,cabinClosed:true,inCabin:true,caveRead:true,powerRestored:true,transmissionRead:true,mastReturned:true};
const tick=(d,input,n=20)=>{let fired=[];let last;for(let i=0;i<n;i++){last=d.update(.1,input);if(last.started)fired.push(last.started);}return {fired,last};};
const active={active:true,danger:false,candidate:"cabin-knock"};

test("story cues require the appropriate location and story prerequisites",()=>{
  assert.equal(selectStoryCue({x:10,z:20},anchors,state),"cabin-knock");
  assert.equal(selectStoryCue({x:10,z:20},anchors,{...state,cabinRead:false}),null);
  assert.equal(selectStoryCue({x:10,z:20},anchors,{...state,cabinClosed:false}),null);
  assert.equal(selectStoryCue({x:-32,z:486},anchors,state),"cave-steps");
  assert.equal(selectStoryCue({x:-74,z:486},anchors,{...state,powerRestored:false}),null);
  assert.equal(selectStoryCue({x:-74,z:486},anchors,state),"lumen-sag");
  assert.equal(selectStoryCue({x:200,z:-100},anchors,state),"mast-static");
  assert.equal(selectStoryCue({x:200,z:-100},anchors,{...state,mastReturned:false}),null);
  assert.equal(selectStoryCue({x:0,z:0},anchors,state),null);
});
test("dwell, pause, cooldown and danger prevent stacking or repeated scares",()=>{
  const d=createStorySuspense({dwell:1,cooldown:10});
  assert.deepEqual(tick(d,active,5).fired,[]);
  assert.deepEqual(tick(d,{...active,active:false},100).fired,[]);
  assert.deepEqual(tick(d,active,5).fired,["cabin-knock"]);
  assert.deepEqual(tick(d,active,200).fired,[]);
  assert.deepEqual(tick(d,{...active,candidate:"cave-steps",danger:true},100).fired,[]);
  assert.deepEqual(tick(d,{...active,candidate:"cave-steps"},100).fired,[]);
  assert.deepEqual(tick(d,{...active,candidate:"cave-steps"},20).fired,["cave-steps"]);
});
test("leaving a location resets dwell and interruption removes the visual cue",()=>{
  const d=createStorySuspense({dwell:1,cooldown:10});
  tick(d,active,6);tick(d,{...active,candidate:null},1);
  assert.deepEqual(tick(d,active,5).fired,[]);
  assert.deepEqual(tick(d,active,5).fired,["cabin-knock"]);
  assert.equal(tick(d,{...active,danger:true},1).last.cue,null);
});
test("snapshot persists played events while older checkpoints start clean",()=>{
  const d=createStorySuspense({dwell:1,cooldown:10});
  tick(d,active,10);
  const saved=d.snapshot();
  const next=createStorySuspense({dwell:1,cooldown:10});
  assert.equal(next.restore(saved),true);
  assert.deepEqual(tick(next,active,100).fired,[]);
  assert.equal(next.restore({played:["unknown"]}),false);
  assert.equal(next.restore(undefined),true);
  assert.deepEqual(tick(next,active,10).fired,["cabin-knock"]);
});
test("lamp dimming is one gradual dip and restores normal intensity",()=>{
  assert.equal(storyCueDim(null,0),1);
  assert.equal(storyCueDim("cave-steps",.5),1);
  for(const id of ["cabin-knock","lumen-sag","mast-static"]){
    assert.equal(storyCueDim(id,0),1);
    assert.ok(storyCueDim(id,1.1)<.7);
    assert.ok(storyCueDim(id,1.1)>=.3);
    assert.equal(storyCueDim(id,3),1);
  }
});
