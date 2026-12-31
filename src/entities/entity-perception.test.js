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
