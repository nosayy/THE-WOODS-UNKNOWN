import test from "node:test";
import assert from "node:assert/strict";
import { bridges, blocked, wet, sites, floorAt } from "./valley.js";
import { createGridNavigator } from "../entity-navigation.js";
import { MAP_WATER_BODIES, MAP_LANDMARKS } from "./map-layout.js";
import { pixelToWorld } from "./map-projection.js";

test("both bridge decks connect opposite dry banks for player and entity", () => {
  const nav = createGridNavigator({ worldLimit: 540, isBlocked: blocked });
  for (const { x, z, angle } of bridges) {
    const dx = Math.sin(angle),
      dz = -Math.cos(angle);
    assert.ok(wet(x, z));
    assert.ok(blocked(x + dz * 4, z - dx * 4));
    for (const dir of [-1, 1]) assert.ok(!wet(x + dir * 14 * dx, z + dir * 14 * dz));
    assert.ok(nav.hasClearPath(x - 14 * dx, z - 14 * dz, x + 14 * dx, z + 14 * dz));
  }
});

test("lakes, bounds and all outdoor approaches have consistent traversal", () => {
  for (const { id } of MAP_WATER_BODIES) {
    const p = MAP_LANDMARKS.find((l) => l.id === id).anchor;
    const { x, z } = pixelToWorld(p.x, p.y);
    assert.ok(blocked(x, z));
  }
  assert.ok(blocked(536, 0) && blocked(0, 321));
  for (const { x, z, id } of sites) {
    assert.ok(!blocked(x, z + 1), id);
    assert.equal(floorAt(x, z + 1), 0, id);
  }
});

import { createInteractionSystem } from "../interaction-system.js";
import { registerPassages } from "./passages.js";
import { terrain } from "./valley.js";

test("both ends of campaign passages honour gate, power and destination collision", () => {
  const interactionSystem = createInteractionSystem(),
    markers = [];
  let gateOpen = false,
    powerRestored = false,
    occupied = false,
    arrived;
  registerPassages({
    sites,
    interactionSystem,
    isBlocked: () => occupied,
    marker: (x, z) => markers.push({ x, z }),
    move: (x, z) => (arrived = { x, z }),
    cave: { getSnapshot: () => ({ gateOpen }) },
    bunker: { getSnapshot: () => ({ powerRestored }) },
  });
  assert.equal(markers.length, 6);
  for (const [i, p] of markers.entries()) {
    interactionSystem.update(p);
    assert.equal(interactionSystem.interact(), i < 2);
  }
  gateOpen = powerRestored = true;
  for (const [i, p] of markers.entries()) {
    interactionSystem.update(p);
    occupied = true;
    assert.equal(interactionSystem.interact(), false);
    occupied = false;
    assert.ok(interactionSystem.interact());
    assert.deepEqual(arrived, markers[i ^ 1]);
  }
});

test("outer chunk vertices and normal samples remain finite", () => {
  for (const x of [-577, -576, 0, 576, 577])
    for (const z of [-385, -384, 0, 384, 385]) assert.ok(Number.isFinite(terrain(x, z)));
});

import { UNDERGROUND_Z } from "./valley.js";
test("subsurface rooms have a separate, bounded zero-height floor", () => {
  for (const x of [-16, -42, -72]) {
    assert.equal(blocked(x, UNDERGROUND_Z - 34.2), false);
    assert.equal(floorAt(x, UNDERGROUND_Z - 34.2), 0);
    for (const z of [-39, -29]) assert.ok(blocked(x, UNDERGROUND_Z + z));
  }
  for (const x of [-79, -13]) assert.ok(blocked(x, UNDERGROUND_Z - 34.2));
});
