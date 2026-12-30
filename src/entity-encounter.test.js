import test from "node:test";
import assert from "node:assert/strict";
import {createEncounterPacing,chooseRoamWaypoint,locomotionPhase} from "./entity-encounter.js";

const tick=(d,n,opts={active:true,engaged:true})=>{for(let i=0;i<n;i++)d.update(.1,opts);};
test("near pursuit is bounded and gives a genuine quiet interval",()=>{
  const d=createEncounterPacing({maxPressure:2,releaseSeconds:5});
  tick(d,19);assert.equal(d.snapshot().releasing,false);
  tick(d,1);assert.equal(d.snapshot().releasing,true);
  tick(d,30,{active:false,engaged:true});assert.equal(d.snapshot().remaining,5);
  tick(d,49);assert.equal(d.snapshot().releasing,true);
  tick(d,1);assert.equal(d.snapshot().releasing,false);
});
test("attack recovery grants time without another hunt; saves and legacy restore work",()=>{
  const d=createEncounterPacing();
  d.release(26);tick(d,20);
  assert.ok(d.snapshot().remaining>23);
  const a=createEncounterPacing();assert.ok(a.restore(d.snapshot()));
  assert.equal(a.snapshot().releasing,true);
  assert.equal(a.restore({remaining:-1,pressure:0}),false);
  assert.equal(a.restore(undefined),true);assert.equal(a.snapshot().releasing,false);
});
test("retreat waypoint is connected and increases distance; never chooses blocked positions",()=>{
  const p={x:0,z:0,heading:0,awayFrom:{x:0,z:2},isBlocked:(x,z)=>Math.abs(x)<.1,
    hasClearPath:(x,z,tx,tz)=>tz<0};
  const w=chooseRoamWaypoint(p);
  assert.ok(w&&w.z<0&&Math.abs(w.x)>.1&&Math.hypot(w.x,w.z-2)>2);
  assert.equal(chooseRoamWaypoint({...p,hasClearPath:()=>false}),null);
});
test("animation is driven by actual speed instead of AI state",()=>{
  assert.equal(locomotionPhase(0),"watching");
  assert.equal(locomotionPhase(.8),"stalking");
  assert.equal(locomotionPhase(2.8),"chasing");
});

test("turning follows the shortest angle and is bounded each frame",async()=>{
  const {turnTowardYaw}=await import("./entity-encounter.js");
  const yaw=turnTowardYaw(3.1,-3.1,.05);
  assert.ok(Math.abs(Math.atan2(Math.sin(yaw+3.1),Math.cos(yaw+3.1)))<.001);
  assert.ok(turnTowardYaw(0,Math.PI,.05)<=.26);
});
