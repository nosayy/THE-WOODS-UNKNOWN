import test from "node:test";
import assert from "node:assert/strict";
import { createTerrainHeightField } from "./terrain-heightfield.js";

test("empty height field returns its base elevation", () => {
  const heightAt = createTerrainHeightField({ baseHeight: 12 });
  assert.equal(heightAt(0, 0), 12);
  assert.equal(heightAt(-100, 250), 12);
});

test("hill influence is centered, smooth and approaches zero with distance", () => {
  const heightAt = createTerrainHeightField({
    features: [{ type: "hill", x: 10, z: -5, height: 40, radius: 20 }],
  });
  assert.equal(heightAt(10, -5), 40);
  assert.ok(heightAt(10, 15) > 4);
  assert.ok(heightAt(10, 95) < 0.001);
});

test("ridge follows a finite segment and falls away from its centerline", () => {
  const heightAt = createTerrainHeightField({
    features: [{
      type: "ridge", startX: -50, startZ: 0, endX: 50, endZ: 0,
      height: 30, width: 10,
    }],
  });
  assert.equal(heightAt(0, 0), 30);
  assert.ok(heightAt(0, 10) > 3);
  assert.ok(heightAt(0, 40) < 0.001);
  assert.ok(heightAt(80, 0) < 0.001);
});

test("plateau has a flat center and a smooth falloff", () => {
  const heightAt = createTerrainHeightField({
    features: [{ type: "plateau", x: 0, z: 0, height: 15, radius: 10, falloff: 10 }],
  });
  assert.equal(heightAt(0, 0), 15);
  assert.equal(heightAt(5, 0), 15);
  assert.ok(heightAt(15, 0) > 0 && heightAt(15, 0) < 15);
  assert.equal(heightAt(20, 0), 0);
});

test("feature composition is deterministic and additive", () => {
  const config = {
    baseHeight: 3,
    features: [
      { type: "hill", x: 0, z: 0, height: 10, radius: 20 },
      { type: "plateau", x: 0, z: 0, height: 5, radius: 5, falloff: 5 },
    ],
  };
  const first = createTerrainHeightField(config);
  const second = createTerrainHeightField(config);
  assert.equal(first(0, 0), 18);
  assert.equal(first(3, 7), second(3, 7));
});

test("invalid feature definitions and coordinates are rejected", () => {
  assert.throws(() => createTerrainHeightField({ features: [{ type: "hill", radius: 0 }] }), TypeError);
  assert.throws(() => createTerrainHeightField({
    features: [{ type: "ridge", startX: 0, startZ: 0, endX: 0, endZ: 0, height: 1, width: 2 }],
  }), /endpoints/);
  const heightAt = createTerrainHeightField();
  assert.throws(() => heightAt(Number.NaN, 0), TypeError);
});
