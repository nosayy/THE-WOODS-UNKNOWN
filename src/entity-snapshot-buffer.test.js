import test from "node:test";
import assert from "node:assert/strict";
import { createEntitySnapshotBuffer } from "./entity-snapshot-buffer.js";
const make = (tick, x, yaw = 0, patch = {}) => ({ tick, position: [x, 0, 0], rotation: [yaw], visible: true, state: "chasing", alertLevel: 0.82, phase: "stalking", ...patch });
test("entity buffer interpolates transforms and discrete state", () => {
  const b = createEntitySnapshotBuffer({ interpolationDelayMs: 0 });
  assert.equal(b.push(make(1, 0, 3.1), 1000), true);
  assert.equal(b.push(make(2, 10, -3.1, { state: "attacking", phase: "attacking" }), 1100), true);
  const s = b.sample(1050);
  assert.ok(Math.abs(s.position[0] - 5) < 0.001);
  assert.ok(Math.abs(Math.abs(s.rotation[0]) - Math.PI) < 0.05);
  assert.equal(s.state, "attacking");
});
test("entity buffer rejects invalid and stale ticks and bounds history", () => {
  const b = createEntitySnapshotBuffer({ interpolationDelayMs: 0, maxSnapshots: 2 });
  assert.equal(b.push(make(1, 1), 1000), true);
  assert.equal(b.push(make(1, 2), 1010), false);
  assert.equal(b.push(make(2, Infinity), 1020), false);
  assert.equal(b.push(make(2, 2), 1020), true);
  assert.equal(b.push(make(3, 3), 1030), true);
  assert.deepEqual(b.getSnapshot(), { count: 2, latestTick: 3 });
  assert.equal(b.sample(2600), null);
  b.reset();
  assert.equal(b.sample(1030), null);
});
