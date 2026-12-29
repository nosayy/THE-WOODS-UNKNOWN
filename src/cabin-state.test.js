import test from "node:test";
import assert from "node:assert/strict";
import { createCabinState } from "./cabin-state.js";

test("cabin doors and record discovery persist and restore together", () => {
  const cabin = createCabinState();
  assert.equal(cabin.setDoor("entry", true), true);
  assert.equal(cabin.setDoor("storeroom", true), false);
  assert.equal(cabin.markKeyFound(), true);
  assert.equal(cabin.setDoor("storeroom", true), true);
  assert.equal(cabin.markRecordRead(), true);
  const snapshot = cabin.getSnapshot();
  assert.deepEqual(snapshot, { entryDoorOpen: true, storeroomDoorOpen: true, recordRead: true, storeroomKeyFound: true });
  const restored = createCabinState();
  assert.equal(restored.restore(snapshot), true);
  assert.deepEqual(restored.getSnapshot(), snapshot);
  assert.equal(restored.setDoor("entry", true), false);
  assert.equal(restored.markRecordRead(), false);
  assert.equal(restored.markKeyFound(), false);
});

test("cabin state rejects malformed restores and unknown doors", () => {
  const cabin = createCabinState();
  assert.equal(cabin.setDoor("secret", true), false);
  assert.equal(cabin.restore({ entryDoorOpen: true }), false);
  assert.deepEqual(cabin.getSnapshot(), { entryDoorOpen: false, storeroomDoorOpen: false, recordRead: false, storeroomKeyFound: false });
});
