import test from "node:test";
import assert from "node:assert/strict";
import { createEntityPerception } from "./entity-perception.js";

function createHearingFixture() {
  const perception = createEntityPerception({ updateInterval: 0.01 });
  const entity = { x: 0, z: 0, facingX: 1, facingZ: 0 };
  const player = { x: 100, z: 100 };
  return { perception, entity, player };
}

test("perception exposes the loudness and kind of the strongest heard noise", () => {
  const { perception, entity, player } = createHearingFixture();
  perception.emitNoise({ x: 3, z: 0, loudness: 0.45, kind: "footstep" });
  perception.emitNoise({ x: 2, z: 0, loudness: 1.2, kind: "landing" });
  const snapshot = perception.update(0.1, { entity, player });
  assert.equal(snapshot.heardNoise, true);
  assert.equal(snapshot.heardNoiseLoudness, 1.2);
  assert.equal(snapshot.heardNoiseKind, "landing");
  assert.equal(snapshot.lastKnownSource, "landing");
});

test("noise details clear on the next perception update without a new cue", () => {
  const { perception, entity, player } = createHearingFixture();
  perception.emitNoise({ x: 3, z: 0, loudness: 0.8, kind: "sprint" });
  assert.equal(perception.update(0.1, { entity, player }).heardNoiseLoudness, 0.8);
  const next = perception.update(0.1, { entity, player });
  assert.equal(next.heardNoise, false);
  assert.equal(next.heardNoiseLoudness, 0);
  assert.equal(next.heardNoiseKind, null);
});

test("reset clears remembered noise intensity and type", () => {
  const { perception, entity, player } = createHearingFixture();
  perception.emitNoise({ x: 3, z: 0, loudness: 1, kind: "impact" });
  perception.update(0.1, { entity, player });
  perception.reset();
  const snapshot = perception.getSnapshot();
  assert.equal(snapshot.heardNoiseLoudness, 0);
  assert.equal(snapshot.heardNoiseKind, null);
});

test('isolated shelter sound is not remembered by the predator through a disconnected level',()=>{
 const perception=createEntityPerception({updateInterval:.01});
 const entity={x:-82,z:485,facingX:1,facingZ:0},player={x:-40,z:485};
 perception.emitNoise({x:-94,z:485,loudness:1.5,kind:'sprint'});
 const first=perception.update(.1,{entity,player,lineOfSight:()=>false,hearingSourceAllowed:(x,z)=>x>=-87});
 assert.equal(first.heardNoise,false);assert.equal(first.lastKnownPosition,null);
 perception.emitNoise({x:-78,z:485,loudness:.8,kind:'door'});
 const next=perception.update(.1,{entity,player,lineOfSight:()=>false,hearingSourceAllowed:(x,z)=>x>=-87});
 assert.equal(next.heardNoise,true);assert.equal(next.lastKnownSource,'door');
});

test('lost LOS cannot leak live player coordinates between perception ticks',()=>{
 const p=createEntityPerception({updateInterval:.16});
 const entity={x:0,z:0,facingX:0,facingZ:1};
 const seen={id:'player-1',x:0,z:5};
 p.update(.1,{entity,player:seen});
 assert.ok(p.update(.06,{entity,player:seen}).canSeePlayer);
 const hidden={id:'player-1',x:2,z:5};
 const snapshot=p.update(.01,{entity,player:hidden,visualLineOfSight:()=>false});
 assert.equal(snapshot.canSeePlayer,false);
 assert.deepEqual(snapshot.lastKnownPosition,{x:0,z:5});
});
test('switching to an occluded co-op player invalidates cached sight of another player immediately',()=>{
 const p=createEntityPerception({updateInterval:.16});
 const entity={x:0,z:0,facingX:0,facingZ:1};
 const host={id:'player-1',x:0,z:4};
 p.update(.1,{entity,player:host});p.update(.06,{entity,player:host});
 const r=p.update(.01,{entity,player:{id:'player-2',x:2,z:4},visualLineOfSight:()=>false});
 assert.equal(r.canSeePlayer,false);
 assert.deepEqual(r.lastKnownPosition,{x:0,z:4});
});
test('fresh steps after losing sight are real new evidence, not ignored forever',()=>{
 const p=createEntityPerception({updateInterval:.01});
 const entity={x:0,z:0,facingX:0,facingZ:1};
 p.update(.1,{entity,player:{x:0,z:5}});
 const hidden={entity,player:{x:5,z:5},visualLineOfSight:()=>false};
 for(let i=0;i<20;i++)p.update(.1,hidden);
 p.emitNoise({x:4,z:5,loudness:.95,kind:'sprint'});
 const r=p.update(.1,hidden);
 assert.equal(r.canSeePlayer,false);assert.equal(r.lastKnownSource,'sprint');
 assert.deepEqual(r.lastKnownPosition,{x:4,z:5});
 assert.deepEqual(r.memoryOrigin,{x:0,z:0});
});
test("an impact dominates simultaneous footsteps, and cover blocks torch evidence",()=>{
 const p=createEntityPerception({updateInterval:.05});
 const facts={entity:{x:1,z:0,facingX:0,facingZ:1},player:{x:1,z:5},flashlightOnTarget:true,lineOfSight:()=>false};
 p.emitNoise({x:1,z:1,loudness:.2,kind:"footstep"});
 p.emitNoise({x:-2,z:5,loudness:1.2,kind:"impact"});
 assert.equal(p.update(.06,facts).lastKnownSource,"impact");
 assert.equal(p.update(.06,facts).heardNoise,false);
 p.emitNoise({x:2,z:2,loudness:.2,kind:"footstep"});
 const frame=p.update(.06,facts);
 assert.equal(frame.flashlightDetected,false);assert.equal(frame.lastKnownSource,"impact");
});
