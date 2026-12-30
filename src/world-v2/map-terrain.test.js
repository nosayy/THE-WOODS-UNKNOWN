import test from "node:test";
import assert from "node:assert/strict";
import { pixelToWorld } from "./map-projection.js";
import {
  MAP_TERRAIN_FEATURES,
  MAP_TERRAIN_STATUS,
  createMapTerrainHeightField,
} from "./map-terrain.js";

test("map terrain is explicitly a first-pass elevation greybox", () => {
  assert.equal(MAP_TERRAIN_STATUS, "first-pass-elevation-greybox");
  assert.ok(MAP_TERRAIN_FEATURES.length >= 10);
});

test("northern mountain backbone rises above the central valley", () => {
  const heightAt = createMapTerrainHeightField();
  const north = pixelToWorld(825, 125);
  const valley = pixelToWorld(690, 440);
  assert.ok(heightAt(north.x, north.z) > heightAt(valley.x, valley.z) + 70);
});

test("rocky barrens and Darkwood receive distinct lower relief", () => {
  const heightAt = createMapTerrainHeightField();
  const rocky = pixelToWorld(275, 625);
  const darkwood = pixelToWorld(1220, 360);
  const valley = pixelToWorld(690, 440);
  assert.ok(heightAt(rocky.x, rocky.z) > heightAt(valley.x, valley.z));
  assert.ok(heightAt(darkwood.x, darkwood.z) > heightAt(valley.x, valley.z));
  assert.ok(heightAt(rocky.x, rocky.z) < heightAt(pixelToWorld(825, 125).x, pixelToWorld(825, 125).z));
});

test("map terrain height samples are deterministic and finite", () => {
  const first = createMapTerrainHeightField();
  const second = createMapTerrainHeightField();
  for (const [px, py] of [[201, 145], [690, 440], [275, 625], [1220, 360], [875, 640]]) {
    const { x, z } = pixelToWorld(px, py);
    assert.ok(Number.isFinite(first(x, z)));
    assert.equal(first(x, z), second(x, z));
  }
});

test("lake basin centers sit below the provisional water plane", () => {
  const heightAt = createMapTerrainHeightField();
  for (const [px, py] of [[288, 349], [589, 734], [1035, 728]]) {
    const { x, z } = pixelToWorld(px, py);
    assert.ok(heightAt(x, z) < -15);
  }
});
