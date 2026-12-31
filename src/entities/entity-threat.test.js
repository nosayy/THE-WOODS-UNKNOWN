import test from "node:test";
import assert from "node:assert/strict";
import {createEncounterPacing,chooseRoamWaypoint,provokedAtCloseRange,entityApproachSpeed} from "./entity-encounter.js";
import {createEntityAI} from "./entity-ai.js";
import {createEntityPerception} from "./entity-perception.js";
test("walking into a close retreating creature ends grace only after protected recovery",()=>{
  const pacing=createEncounterPacing();
  pacing.release(30);
  const close=provokedAtCloseRange({distance:2,visible:true,approachSpeed:1.2,crouching:false});
  assert.equal(close,true);
  for(let i=0;i<20;i++)pacing.update(.1,{active:true,provoked:close});
  assert.ok(pacing.snapshot().releasing);
  for(let i=0;i<10;i++)pacing.update(.1,{active:true,provoked:close});
  assert.equal(pacing.snapshot().releasing,false);
  assert.equal(provokedAtCloseRange({distance:1.5,visible:false,approachSpeed:2}),false);
  assert.equal(provokedAtCloseRange({distance:2,visible:true,approachSpeed:0}),false);
});
test("close peripheral perception notices an intruder without cheating through cover",()=>{
  const p=createEntityPerception({updateInterval:.01});
  const entity={x:0,z:0,facingX:0,facingZ:-1};
  const player={x:0,z:2.4,crouching:false};
  assert.equal(p.update(.05,{entity,player}).canSeePlayer,true);
  assert.equal(p.update(.05,{entity,player,visualLineOfSight:()=>false}).canSeePlayer,false);
  assert.equal(p.update(.05,{entity,player:{...player,crouching:true}}).canSeePlayer,false);
});
test("roaming detects sight and noise; withdrawing creature reacts to provocation",()=>{
  const ai=createEntityAI();ai.restore({state:"roaming",stateTime:2,lostTargetTime:0});
  assert.equal(ai.update(.05,{enabled:true,playerVisible:true}).state,"chasing");
  ai.restore({state:"roaming",stateTime:2,lostTargetTime:0});
  assert.equal(ai.update(.05,{enabled:true,heardNoise:true}).state,"investigating");
  ai.restore({state:"retreating",stateTime:4,lostTargetTime:0});
  assert.equal(ai.update(.05,{enabled:true,playerVisible:true,provoked:true,retreatComplete:true}).state,"chasing");
});
test("chase is faster than walking, still escapable by sprinting, and light does not freeze it",()=>{
  for(const light of [false,true])for(const tension of [.78,1.06]){
    const speed=entityApproachSpeed({state:"chasing",awareness:.8,director:tension,flashlight:light,choicePressure:1});
    assert.ok(speed>3.65&&speed<6.1,speed);
  }
  assert.ok(entityApproachSpeed({state:"investigating",awareness:.5})<3.65);
});
test("retreat can sidestep when direct routes are occluded without moving through obstacles",()=>{
  const p={x:0,z:0,heading:0,awayFrom:{x:0,z:4},isBlocked:(x,z)=>Math.abs(z)>.2,
    hasClearPath:(x,z,tx,tz)=>Math.abs(tz)<=.2};
  const w=chooseRoamWaypoint(p);
  assert.ok(w&&Math.abs(w.z)<=.2&&Math.abs(w.x)>1);
});

test("navigation cannot skip thin barriers or blocked endpoints",async()=>{
  const {createGridNavigator}=await import("./entity-navigation.js");
  const nav=createGridNavigator({cellSize:2,isBlocked:(x,z)=>x>.42&&x<.75});
  assert.equal(nav.hasClearPath(0,0,2,0),false);
  assert.equal(nav.hasClearPath(0,0,.5,0),false);
});

test('checkpoint has no valid pending attack target/phase, so restore cannot revive a phantom swing',async()=>{
 const {safeEntityCheckpointState}=await import('./entity-ai.js');
 assert.deepEqual(safeEntityCheckpointState({state:'attacking',stateTime:2,lostTargetTime:0}),{state:'retreating',stateTime:0,lostTargetTime:0});
 const snapshot={state:'investigating',stateTime:2,lostTargetTime:1};
 assert.deepEqual(safeEntityCheckpointState(snapshot),snapshot);
});
