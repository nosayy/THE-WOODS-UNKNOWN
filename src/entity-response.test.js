import test from "node:test";
import assert from "node:assert/strict";
import { getEntityStimulusResponse } from "./entity-response.js";

test("ordinary footsteps create a cautious, low-intensity response", () => {
  const response = getEntityStimulusResponse({
    heardNoise: true,
    lastKnownSource: "footstep",
    heardNoiseLoudness: 0.42,
  });
  assert.equal(response.kind, "footstep");
  assert.ok(response.awareness < 0.5);
  assert.ok(response.approachMultiplier < 1);
});

test("sprinting and impacts produce stronger reactions than walking", () => {
  const walking = getEntityStimulusResponse({
    heardNoise: true, lastKnownSource: "footstep", heardNoiseLoudness: 0.42,
  });
  const sprinting = getEntityStimulusResponse({
    heardNoise: true, lastKnownSource: "sprint", heardNoiseLoudness: 1,
  });
  const landing = getEntityStimulusResponse({
    heardNoise: true, lastKnownSource: "landing", heardNoiseLoudness: 1.15,
  });
  assert.ok(sprinting.awareness > walking.awareness);
  assert.ok(landing.awareness > sprinting.awareness);
  assert.ok(sprinting.approachMultiplier > walking.approachMultiplier);
});

test("a flashlight exposure changes the entity's response while illuminated", () => {
  const response = getEntityStimulusResponse({
    canSeePlayer: true, flashlightDetected: true,
  });
  assert.equal(response.kind, "light");
  assert.equal(response.approachMultiplier, 0.88);
  assert.ok(response.awareness > 0.5);
});

test("visual contact without light is distinct from a sound cue", () => {
  const sight = getEntityStimulusResponse({ canSeePlayer: true });
  const sound = getEntityStimulusResponse({
    heardNoise: true, lastKnownSource: "footstep", heardNoiseLoudness: 0.42,
  });
  assert.equal(sight.kind, "sight");
  assert.notEqual(sight.awareness, sound.awareness);
});

test("invalid or absent perception safely returns neutral response", () => {
  assert.deepEqual(getEntityStimulusResponse(null), {
    kind: "none", awareness: 0, approachMultiplier: 1, responseRate: 2.8,
  });
});

test('door creak, heavy gate and machinery drive distinct sensory responses',()=>{
 const quiet=getEntityStimulusResponse({lastKnownSource:'quiet-step'});
 const door=getEntityStimulusResponse({lastKnownSource:'door'});
 const gate=getEntityStimulusResponse({lastKnownSource:'gate'});
 assert.ok(quiet.awareness<door.awareness&&door.awareness<gate.awareness);
});
