import test from "node:test";
import assert from "node:assert/strict";
import {
  MAP_BRIDGES,
  MAP_LANDMARKS,
  MAP_REGIONS,
  MAP_ROUTES,
  MAP_WATER_BODIES,
  MAP_LAYOUT_STATUS,
  validateMapLayout,
} from "./map-layout.js";

test("map layout remains an explicitly provisional pixel trace", () => {
  assert.equal(MAP_LAYOUT_STATUS, "first-pass-pixel-trace");
  assert.equal(validateMapLayout(), true);
});

test("all named map landmarks have unique ids and finite pixel anchors", () => {
  assert.equal(MAP_LANDMARKS.length, 12);
  assert.equal(new Set(MAP_LANDMARKS.map(({ id }) => id)).size, MAP_LANDMARKS.length);
  for (const { anchor } of MAP_LANDMARKS) {
    assert.ok(Number.isFinite(anchor.x));
    assert.ok(Number.isFinite(anchor.y));
    assert.ok(anchor.x >= 49 && anchor.x <= 1487);
    assert.ok(anchor.y >= 49 && anchor.y <= 909);
  }
});

test("region, water and route traces contain enough finite points", () => {
  for (const region of MAP_REGIONS) {
    assert.ok(region.boundary.length >= 3);
    assert.ok(region.boundary.every(({ x, y }) => Number.isFinite(x) && Number.isFinite(y)));
  }
  for (const water of MAP_WATER_BODIES) {
    assert.ok(water.outline.length >= 3);
    assert.ok(water.outline.every(({ x, y }) => Number.isFinite(x) && Number.isFinite(y)));
  }
  for (const route of MAP_ROUTES) {
    assert.ok(route.centerline.length >= 2);
    assert.ok(route.centerline.every(({ x, y }) => Number.isFinite(x) && Number.isFinite(y)));
  }
});

test("bridges reference existing traced routes", () => {
  const routeIds = new Set(MAP_ROUTES.map(({ id }) => id));
  assert.equal(MAP_BRIDGES.length, 2);
  for (const bridge of MAP_BRIDGES) assert.ok(routeIds.has(bridge.routeId));
});
