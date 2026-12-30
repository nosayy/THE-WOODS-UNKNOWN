import test from "node:test";
import assert from "node:assert/strict";
import { getForestTerrainHeight } from "./world-terrain.js";

test("forest terrain relief is deterministic and finite", () => {
  const first = getForestTerrainHeight(31.5, -63.2);
  assert.equal(first, getForestTerrainHeight(31.5, -63.2));
  assert.ok(Number.isFinite(first));
});

test("main route and story structure footprints remain level", () => {
  for (const [x, z] of [[0, 0], [0, -27], [0, -37], [-10, -34], [-24, -34.2], [-44, -34.2], [-61, -34.2], [-77, -34.2]]) {
    assert.ok(Math.abs(getForestTerrainHeight(x, z)) < 0.0001, `expected flat terrain at ${x}, ${z}`);
  }
});

test("terrain adds relief outside protected gameplay footprints", () => {
  const samples = [[35, -58], [-42, 12], [62, 24], [48, -12]];
  assert.ok(samples.some(([x, z]) => Math.abs(getForestTerrainHeight(x, z)) > 0.2));
});

test("invalid coordinates safely return a flat fallback", () => {
  assert.equal(getForestTerrainHeight(Number.NaN, 4), 0);
});
