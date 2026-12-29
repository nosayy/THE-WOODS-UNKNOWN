import test from "node:test";
import assert from "node:assert/strict";
import { createEntityDirector } from "./entity-director.js";

test("director gradually builds tension from proximity and eases off at close range", () => {
  const director = createEntityDirector();
  const far = director.update(0.1, { active: true, entityDistance: 20 });
  assert.equal(far.tension, 0);
  assert.equal(far.phase, "calm");
  assert.equal(far.speedMultiplier, 1.06);

  let close;
  for (let index = 0; index < 120; index += 1) {
    close = director.update(0.1, { active: true, entityDistance: 4 });
  }
  assert.ok(close.tension > 0.9);
  assert.equal(close.phase, "release");
  assert.ok(close.speedMultiplier >= 0.78 && close.speedMultiplier < 0.82);
});

test("director releases tension when threat moves away or encounter becomes inactive", () => {
  const director = createEntityDirector();
  for (let index = 0; index < 80; index += 1) {
    director.update(0.1, { active: true, entityDistance: 4 });
  }
  const before = director.getSnapshot().tension;
  const after = director.update(0.1, { active: true, entityDistance: 30 });
  assert.ok(after.tension < before);
  let released = after;
  for (let index = 0; index < 100; index += 1) {
    released = director.update(0.1, { active: false, entityDistance: 4 });
  }
  assert.ok(released.tension < 0.2);
  assert.equal(released.phase, "calm");
});

test("director clamps invalid deltas, keeps output bounded and resets cleanly", () => {
  const director = createEntityDirector();
  director.update(1, { active: true, entityDistance: 0 });
  const snapshot = director.getSnapshot();
  assert.ok(snapshot.tension >= 0 && snapshot.tension <= 1);
  assert.ok(snapshot.speedMultiplier >= 0.78 && snapshot.speedMultiplier <= 1.06);
  director.update(-2, { active: true, entityDistance: 0 });
  assert.deepEqual(director.reset(), { tension: 0, phase: "calm", speedMultiplier: 1.06 });
});

test("director rejects invalid configuration", () => {
  assert.throws(() => createEntityDirector({ nearDistance: 20, farDistance: 10 }), TypeError);
  assert.throws(() => createEntityDirector({ slowestMultiplier: 1.2 }), TypeError);
});
