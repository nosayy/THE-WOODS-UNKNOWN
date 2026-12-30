import test from "node:test";
import assert from "node:assert/strict";
import {
  MAP_CALIBRATION_STATUS,
  MAP_REFERENCE,
  getMapFrameWorldBounds,
  isPixelInsideMapFrame,
  pixelToWorld,
  worldToPixel,
} from "./map-projection.js";

test("map calibration stays explicitly provisional", () => {
  assert.equal(MAP_CALIBRATION_STATUS, "provisional-reference-trace");
  assert.equal(MAP_REFERENCE.imageWidth, 1536);
  assert.equal(MAP_REFERENCE.imageHeight, 960);
  assert.equal(MAP_REFERENCE.scaleBar.lengthMeters, 150);
  assert.equal(MAP_REFERENCE.metersPerPixel, 150 / 203);
});

test("pixel/world projection round-trips without changing the map scale", () => {
  for (const [pixelX, pixelY] of [[49, 49], [768, 479], [1487, 909], [700, 400]]) {
    const world = pixelToWorld(pixelX, pixelY);
    const pixel = worldToPixel(world.x, world.z);
    assert.ok(Math.abs(pixel.x - pixelX) < 1e-9);
    assert.ok(Math.abs(pixel.y - pixelY) < 1e-9);
  }
});

test("map origin maps to world origin and image south maps to positive Z", () => {
  assert.deepEqual(pixelToWorld(768, 479), { x: 0, z: 0 });
  assert.ok(pixelToWorld(768, 600).z > 0);
  assert.ok(pixelToWorld(900, 479).x > 0);
});

test("inner frame bounds preserve the illustration aspect ratio", () => {
  const bounds = getMapFrameWorldBounds();
  assert.ok(bounds.width > 1061 && bounds.width < 1064);
  assert.ok(bounds.depth > 634 && bounds.depth < 637);
  assert.ok(bounds.width > bounds.depth);
});

test("pixel frame membership excludes decorative border pixels", () => {
  assert.equal(isPixelInsideMapFrame(49, 49), true);
  assert.equal(isPixelInsideMapFrame(1487, 909), true);
  assert.equal(isPixelInsideMapFrame(48, 49), false);
  assert.equal(isPixelInsideMapFrame(768, 910), false);
});

test("projection rejects non-finite coordinates", () => {
  assert.throws(() => pixelToWorld(Number.NaN, 0), TypeError);
  assert.throws(() => worldToPixel(0, Number.POSITIVE_INFINITY), TypeError);
  assert.throws(() => isPixelInsideMapFrame(0, Number.NaN), TypeError);
});
