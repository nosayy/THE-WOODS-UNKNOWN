import test from "node:test";
import assert from "node:assert/strict";
import { selectEntityTarget } from "./coop-target-selection.js";

test("selects the nearest visible co-op player", () => {
  const target = selectEntityTarget({
    entityPosition: [0, 0],
    players: [
      { slot: "player-1", position: [2, 0] },
      { slot: "player-2", position: [5, 0] },
    ],
  });
  assert.equal(target.slot, "player-1");
  assert.equal(target.distance, 2);
  assert.equal(target.visible, true);
});

test("visible target takes priority over a closer target behind cover", () => {
  const target = selectEntityTarget({
    entityPosition: [0, 0],
    players: [
      { slot: "player-1", position: [1, 0] },
      { slot: "player-2", position: [4, 0] },
    ],
    lineOfSight: (_x1, _z1, x2) => x2 !== 1,
  });
  assert.equal(target.slot, "player-2");
  assert.equal(target.visible, true);
});

test("keeps the current target inside the hysteresis margin", () => {
  const target = selectEntityTarget({
    entityPosition: [0, 0],
    currentTargetSlot: "player-2",
    switchMargin: 1.5,
    players: [
      { slot: "player-1", position: [3, 0] },
      { slot: "player-2", position: [4, 0] },
    ],
  });
  assert.equal(target.slot, "player-2");
});

test("drops inactive, duplicate, malformed and out-of-range candidates", () => {
  const target = selectEntityTarget({
    entityPosition: [0, 0],
    maxDistance: 8,
    players: [
      { slot: "player-1", position: [1, 0], active: false },
      { slot: "player-2", position: [9, 0] },
      { slot: "player-2", position: [2, 0] },
      { slot: "unknown", position: [0, 0] },
      { slot: "player-1", position: [NaN, 0] },
    ],
  });
  assert.equal(target, null);
});

test("returns null for invalid selector input and breaks ties deterministically", () => {
  assert.equal(selectEntityTarget({ entityPosition: [0], players: [] }), null);
  const target = selectEntityTarget({
    entityPosition: [0, 0],
    players: [
      { slot: "player-2", position: [2, 0] },
      { slot: "player-1", position: [-2, 0] },
    ],
  });
  assert.equal(target.slot, "player-1");
});

test("prefers a target inside the entity's sight cone when both are unobstructed", () => {
  const target = selectEntityTarget({
    entityPosition: [0, 0],
    players: [
      { slot: "player-1", position: [2, 0] },
      { slot: "player-2", position: [0, 5] },
    ],
    isPreferredTarget: (_slot, position) => position[1] > 0,
  });
  assert.equal(target.slot, "player-2");
  assert.equal(target.visible, true);
});
