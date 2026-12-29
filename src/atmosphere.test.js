import test from "node:test";
import assert from "node:assert/strict";
import { getAtmosphereProfile, seedMistPositions, updateMistPositions } from "./atmosphere.js";

test("mobile profile reduces mist and disables real-time shadows", () => {
  const mobile = getAtmosphereProfile("mobile");
  const desktop = getAtmosphereProfile("desktop");
  assert.equal(mobile.shadows, false);
  assert.equal(desktop.shadows, true);
  assert.ok(mobile.mistCount < desktop.mistCount);
  assert.ok(mobile.fogDensity > desktop.fogDensity);
});

test("unknown profile safely falls back to mobile", () => {
  assert.deepEqual(getAtmosphereProfile("unknown"), getAtmosphereProfile("mobile"));
});

test("mist seed is deterministic and bounded", () => {
  const first = seedMistPositions(24, 42);
  const second = seedMistPositions(24, 42);
  assert.deepEqual(first, second);
  assert.equal(first.length, 72);
  for (let i = 0; i < first.length; i += 3) {
    assert.ok(first[i] >= -12 && first[i] <= 12);
    assert.ok(first[i + 1] >= 0.2 && first[i + 1] <= 5.5);
    assert.ok(first[i + 2] >= -12 && first[i + 2] <= 12);
  }
});

test("mist update wraps particles and clamps large frame delta", () => {
  const positions = new Float32Array([11.99, 5.49, 0]);
  assert.equal(updateMistPositions(positions, 1, 1), true);
  assert.ok(positions[0] < -11.8 && positions[0] > -12.1);
  assert.ok(positions[1] < 0.3 && positions[1] > 0.2);
});

test("mist update rejects invalid inputs without mutation", () => {
  const positions = new Float32Array([0, 1, 0]);
  assert.equal(updateMistPositions(positions, 0), false);
  assert.equal(updateMistPositions([], 0.016), false);
  assert.deepEqual(positions, new Float32Array([0, 1, 0]));
});

test("mist count is range checked", () => {
  assert.throws(() => seedMistPositions(-1), RangeError);
  assert.throws(() => seedMistPositions(513), RangeError);
});
