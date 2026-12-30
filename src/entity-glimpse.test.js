import test from "node:test";
import assert from "node:assert/strict";
import { createEntityGlimpse } from "./entity-glimpse.js";

const ready = (overrides = {}) => createEntityGlimpse({
  minimumCooldown: 0.1,
  maximumCooldown: 0.1,
  glimpseDuration: 0.4,
  random: () => 0,
  ...overrides,
});

test("entity briefly appears at the edge of peripheral vision", () => {
  const glimpse = ready();
  const result = glimpse.update(0.1, {
    active: true, facing: 0.2, hasCover: false, distance: 16,
  });
  assert.equal(result.visible, true);
  assert.equal(result.glimpseCount, 1);
});

test("direct gaze, cover and out-of-range distance never trigger a glimpse", () => {
  const cases = [
    { facing: 0.8, hasCover: false, distance: 16 },
    { facing: 0.2, hasCover: true, distance: 16 },
    { facing: 0.2, hasCover: false, distance: 8 },
    { facing: 0.2, hasCover: false, distance: 28 },
  ];
  for (const input of cases) {
    const glimpse = ready();
    const result = glimpse.update(0.1, { active: true, ...input });
    assert.equal(result.visible, false);
  }
});

test("a glimpse ends quickly and cannot repeat before its cooldown", () => {
  const glimpse = ready({ minimumCooldown: 0.8, maximumCooldown: 0.8 });
  const input = { active: true, facing: 0.2, hasCover: false, distance: 16 };
  // This fixture starts with an 800 ms cooldown. Advance the first 700 ms.
  for (let i=0; i<7; i++) assert.equal(glimpse.update(0.1,input).visible, false);
  assert.equal(glimpse.update(0.1, input).visible, true);
  for (let i = 0; i < 4; i += 1) glimpse.update(0.1, input);
  assert.equal(glimpse.update(0.1, input).visible, false);
  assert.equal(glimpse.getSnapshot().glimpseCount, 1);
});

test("inactive gameplay and reset hide the entity glimpse", () => {
  const glimpse = ready();
  glimpse.update(0.1, { active: true, facing: 0.2, hasCover: false, distance: 16 });
  assert.equal(glimpse.update(0.1, { active: false }).visible, false);
  assert.equal(glimpse.reset().glimpseCount, 0);
});

test("invalid timing and distance configuration is rejected", () => {
  assert.throws(() => createEntityGlimpse({ minimumCooldown: 0.2, maximumCooldown: 0.1 }));
  assert.throws(() => createEntityGlimpse({ minimumDistance: -1 }));
});
