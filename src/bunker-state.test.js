import test from "node:test";
import assert from "node:assert/strict";
import { createBunkerState } from "./bunker-state.js";

test("bunker keycard opens lab, report enables emergency power, and progress restores", () => {
  const bunker = createBunkerState();
  assert.equal(bunker.setLabDoorOpen(true), false);
  assert.equal(bunker.setPowerRestored(true), false);
  assert.equal(bunker.markReportRead(), false);
  assert.equal(bunker.markBunkerRecordRead(), true);
  assert.equal(bunker.markKeycardFound(), true);
  assert.equal(bunker.setLabDoorOpen(true), true);
  assert.equal(bunker.markReportRead(), true);
  assert.equal(bunker.setPowerRestored(true), true);
  assert.equal(bunker.setLabDoorOpen(false), false);
  const snapshot = bunker.getSnapshot();
  assert.deepEqual(snapshot, { keycardFound: true, bunkerRecordRead: true, labDoorOpen: true, reportRead: true, powerRestored: true });
  const restored = createBunkerState();
  assert.equal(restored.restore(snapshot), true);
  assert.deepEqual(restored.getSnapshot(), snapshot);
});

test("bunker state rejects impossible snapshots and preserves state", () => {
  const bunker = createBunkerState();
  assert.equal(bunker.restore({ keycardFound: false, bunkerRecordRead: false, labDoorOpen: true, reportRead: false, powerRestored: false }), false);
  assert.equal(bunker.restore({ keycardFound: true, bunkerRecordRead: false, labDoorOpen: true, reportRead: false, powerRestored: true }), false);
  assert.equal(bunker.restore({ keycardFound: true, bunkerRecordRead: false, labDoorOpen: true, reportRead: "yes", powerRestored: false }), false);
  assert.deepEqual(bunker.getSnapshot(), { keycardFound: false, bunkerRecordRead: false, labDoorOpen: false, reportRead: false, powerRestored: false });
});
