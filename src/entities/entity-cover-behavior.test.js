import test from "node:test";
import assert from "node:assert/strict";
import { getEntityCoverWaypoint } from "./entity-cover-behavior.js";

test("cover waypoint stays outside blocked terrain and hidden from remembered position", () => {
  const waypoint = getEntityCoverWaypoint({
    entityX: 0,
    entityZ: 0,
    memoryX: 10,
    memoryZ: 0,
    isBlocked: (x, z) => x > 14,
    lineOfSight: (_x1, _z1, x2, z2) => x2 < 10 && Math.abs(z2) < 1,
  });

  assert.ok(waypoint);
  assert.equal(Math.hypot(waypoint.x - 10, waypoint.z), 5.2);
  assert.equal(waypoint.x > 14, false);
  assert.ok(["left", "right"].includes(waypoint.side));
});

test("returns null when every candidate is exposed or blocked", () => {
  const exposed = getEntityCoverWaypoint({
    entityX: 0, entityZ: 0, memoryX: 10, memoryZ: 0,
    lineOfSight: () => true,
  });
  const blocked = getEntityCoverWaypoint({
    entityX: 0, entityZ: 0, memoryX: 10, memoryZ: 0,
    isBlocked: () => true,
    lineOfSight: () => false,
  });
  assert.equal(exposed, null);
  assert.equal(blocked, null);
});

test("rejects invalid inputs without producing a waypoint", () => {
  assert.equal(getEntityCoverWaypoint({ entityX: NaN }), null);
  assert.equal(getEntityCoverWaypoint({ entityX: 0, entityZ: 0, memoryX: 1, memoryZ: 1, radius: 99 }), null);
});

test('never picks an occluded point that cannot be reached',()=>{
 assert.equal(getEntityCoverWaypoint({entityX:0,entityZ:0,memoryX:8,memoryZ:8,lineOfSight:()=>false,canApproach:()=>false}),null);
});
