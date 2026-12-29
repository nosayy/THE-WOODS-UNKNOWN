import test from "node:test";
import assert from "node:assert/strict";
import { createEntityWatchBehavior } from "./entity-watch.js";

test("the entity freezes after being watched continuously", () => {
  const behavior = createEntityWatchBehavior();
  for (let i = 0; i < 6; i += 1) behavior.update(0.1, { watched: true });
  const result = behavior.update(0.1, { watched: true });
  assert.equal(result.phase, "observed");
  assert.equal(result.speedMultiplier, 0);
});

test("brief glances do not trigger the full observation hold", () => {
  const behavior = createEntityWatchBehavior();
  const result = behavior.update(0.2, { watched: true });
  assert.equal(result.phase, "stalking");
  assert.equal(result.speedMultiplier, 1);
});

test("after losing sight, the entity slips toward remembered evidence without a teleport", () => {
  const behavior = createEntityWatchBehavior();
  behavior.update(0.7, { watched: true });
  const result = behavior.update(0.2, { watched: false, hasCover: true, canSeePlayer: false });
  assert.equal(result.phase, "slipping-away");
  assert.equal(result.speedMultiplier, 1.12);
  assert.equal(result.usesLastKnownPosition, true);
});

test("the slip window expires and normal stalking resumes", () => {
  const behavior = createEntityWatchBehavior();
  for (let i = 0; i < 7; i += 1) behavior.update(0.1, { watched: true });
  behavior.update(0.1, { watched: false });
  for (let i = 0; i < 18; i += 1) behavior.update(0.1, { watched: false });
  const result = behavior.update(0.1, { watched: false });
  assert.equal(result.phase, "stalking");
  assert.equal(result.speedMultiplier, 1);
});

test("cover and invalid frame deltas cannot create a false watched state", () => {
  const behavior = createEntityWatchBehavior();
  const result = behavior.update(Number.NaN, { watched: true, hasCover: true });
  assert.equal(result.phase, "stalking");
  assert.equal(result.speedMultiplier, 1);
});
