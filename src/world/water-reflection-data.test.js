import test from "node:test";
import assert from "node:assert/strict";
import {chooseReflectionPlane,reflectionRefreshDue,waterFresnel,REFLECTION_LIMITS} from "./water-reflection-data.js";
const p={x:0,y:1.68,z:0},forward={x:0,y:-.18,z:-1},flat=()=>0,dry=()=>10,pool=()=>1;
test("High reflection selects a nearby water plane or flat puddle only, never a hidden steep/underground surface",()=>{
 const input={position:p,forward,terrain:flat,shore:dry,puddle:pool,wet:1,detail:2};
 assert.equal(chooseReflectionPlane({...input,detail:0}),null);
 assert.equal(chooseReflectionPlane({...input,detail:1}),null);
 assert.equal(chooseReflectionPlane({...input,wet:0}),null);
 assert.equal(chooseReflectionPlane({...input,forward:{x:0,y:1,z:0}}),null);
 assert.equal(chooseReflectionPlane({...input,position:{...p,z:485}}),null);
 assert.equal(chooseReflectionPlane({...input,terrain:(x,z)=>z*.65}),null);
 assert.equal(chooseReflectionPlane(input).kind,"puddle");
 assert.equal(chooseReflectionPlane({...input,shore:(x,z)=>z<-1?-2:1,wet:0}).kind,"water");
});
test("reflector refresh is bounded and camera teleport/state change invalidates stale image",()=>{
 const previous={elapsed:10,x:0,z:0};
 assert.equal(reflectionRefreshDue(previous,p,10.05),false);
 assert.equal(reflectionRefreshDue(previous,p,10.3),true);
 assert.equal(reflectionRefreshDue(previous,{...p,x:5},10.05),true);
 assert.equal(reflectionRefreshDue(previous,p,9),true);
 assert.ok(REFLECTION_LIMITS.width*REFLECTION_LIMITS.height<=40000);
 assert.ok(REFLECTION_LIMITS.treeCount<=96&&REFLECTION_LIMITS.archTriangles<=10000);
});
test("dielectric water has low head-on reflectance and smooth rise toward the horizon",()=>{
 assert.ok(Math.abs(waterFresnel(1)-.0204)<1e-6);
 assert.equal(waterFresnel(0),1);
 assert.ok(waterFresnel(.3)>waterFresnel(.7));
 assert.equal(waterFresnel(5),waterFresnel(1));
});

test("stale reflected perspective falls back smoothly as the camera moves or turns",async()=>{
 const {reflectionConfidence}=await import("./water-reflection-data.js");
 const previous={x:0,z:0,dx:0,dy:0,dz:-1};
 assert.equal(reflectionConfidence(previous,p,{x:0,y:0,z:-1}),1);
 assert.ok(reflectionConfidence(previous,{...p,x:.8},{x:0,y:0,z:-1})<1);
 assert.equal(reflectionConfidence(previous,{...p,x:3},{x:0,y:0,z:-1}),0);
 assert.equal(reflectionConfidence(previous,p,{x:0,y:0,z:1}),0);
});
