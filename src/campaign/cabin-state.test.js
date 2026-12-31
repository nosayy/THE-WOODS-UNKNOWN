import test from "node:test";
import assert from "node:assert/strict";
import { createCabinState, canCabinPuzzleAction, cabinPuzzleObjective, cabinStateFromWorld } from "./cabin-state.js";
test("logical service case requires tool, latch, lid, key and unlocked storage",()=>{
  const cabin=createCabinState();
  assert.ok(cabin.setDoor("entry",true));
  assert.equal(cabin.markKeyFound(),false);
  assert.equal(cabin.setDoor("storeroom",true),false);
  assert.equal(cabin.openCase(),false);
  assert.equal(cabin.unlatchCase(),false);
  assert.equal(cabin.markRouteRead(),false);
  assert.ok(cabin.markToolFound());
  assert.equal(cabin.markToolFound(),false);
  assert.ok(cabin.unlatchCase());
  assert.equal(cabin.markKeyFound(),false);
  assert.ok(cabin.openCase());
  assert.ok(cabin.markKeyFound());
  assert.ok(cabin.setDoor("storeroom",true));
  assert.ok(cabin.markRecordRead());
  assert.ok(cabin.markRouteRead());
  assert.ok(cabin.setDoor("storeroom",false));
  const snapshot=cabin.getSnapshot();
  const restored=createCabinState();
  assert.ok(restored.restore(snapshot));
  assert.deepEqual(restored.getSnapshot(),snapshot);
  assert.equal(restored.markKeyFound(),false);
});
test("legacy checkpoints keep obtained key; inconsistent new state is rejected",()=>{
  const cabin=createCabinState();
  assert.ok(cabin.restore({entryDoorOpen:true,storeroomDoorOpen:true,recordRead:true,storeroomKeyFound:true}));
  assert.deepEqual(cabin.getSnapshot(),{entryDoorOpen:true,storeroomDoorOpen:true,recordRead:true,storeroomKeyFound:true,
    toolFound:true,caseUnlatched:true,caseOpen:true,routeRead:false});
  assert.equal(cabin.restore({...cabin.getSnapshot(),caseUnlatched:false}),false);
  assert.equal(cabin.restore({entryDoorOpen:true}),false);
});
test("host action gate requires proper room, distance, exact action and sequence",()=>{
  const c=createCabinState(),v={x:100,z:200};
  const at=(x,z)=>({x:v.x+x,z:v.z+z});
  assert.equal(canCabinPuzzleAction(c.getSnapshot(),"cabin-tool",at(-1.6,.7),v),true);
  assert.equal(canCabinPuzzleAction(c.getSnapshot(),"cabin-tool",at(-1.6,3),v),false);
  assert.equal(canCabinPuzzleAction(c.getSnapshot(),"cabin-case-latch",at(1.1,1.7),v),false);
  c.markToolFound();
  assert.equal(canCabinPuzzleAction(c.getSnapshot(),"cabin-case-latch",at(1.1,1.7),v),true);
  assert.equal(canCabinPuzzleAction(c.getSnapshot(),"cabin-case-latch",at(-1.6,.7),v),false);
  c.unlatchCase();c.openCase();c.markKeyFound();c.setDoor("storeroom",true);
  assert.equal(canCabinPuzzleAction(c.getSnapshot(),"cabin-route-map",at(-.5,-1.55),v),true);
  assert.equal(canCabinPuzzleAction(c.getSnapshot(),"cabin-route-map",at(-.5,.4),v),false);
});
test("objective guides the local puzzle but does not stop older progressing campaign",()=>{
  const c=createCabinState(),areas=["story-cabin-record"];
  c.markRecordRead();
  assert.equal(cabinPuzzleObjective(c.getSnapshot(),areas),"Dostať sa do skladu");
  assert.equal(cabinPuzzleObjective(c.getSnapshot(),[...areas,"story-cave-record"]),null);
  c.markToolFound();assert.equal(cabinPuzzleObjective(c.getSnapshot(),areas),"Dostať sa do skladu");
});
test("legacy shared world key migrates case; mid-puzzle flags reconstruct",()=>{
  const legacy=cabinStateFromWorld({collectedPickups:["cabin-key"],doors:{"cabin-storeroom-door":true}});
  assert.equal(legacy.caseOpen,true);
  const mid=cabinStateFromWorld({collectedPickups:["cabin-tool"],doors:{"cabin-case-latch":true}});
  assert.equal(mid.toolFound,true);assert.equal(mid.caseUnlatched,true);assert.equal(mid.caseOpen,false);
});
