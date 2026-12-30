import test from "node:test";
import assert from "node:assert/strict";
import {
  createTerrainChunkGeometry,
  getTerrainChunkBounds,
} from "./terrain-chunks.js";

class FakeBufferAttribute {
  constructor(array, itemSize) {
    this.array = array;
    this.itemSize = itemSize;
  }
}
class FakeBufferGeometry {
  constructor() {
    this.attributes = {};
    this.userData = {};
  }
  setAttribute(name, attribute) { this.attributes[name] = attribute; }
  setIndex(attribute) { this.index = attribute; }
  computeVertexNormals() { this.normalsComputed = true; }
  computeBoundingBox() { this.boundingBoxComputed = true; }
  computeBoundingSphere() { this.boundingSphereComputed = true; }
}
const THREE = {
  BufferGeometry: FakeBufferGeometry,
  BufferAttribute: FakeBufferAttribute,
  Float32BufferAttribute: FakeBufferAttribute,
};

function vertex(geometry, row, column) {
  const side = geometry.userData.worldChunk.segments + 1;
  const offset = (row * side + column) * 3;
  const values = geometry.attributes.position.array;
  return [values[offset], values[offset + 1], values[offset + 2]];
}

test("chunk bounds use integer grid coordinates", () => {
  assert.deepEqual(getTerrainChunkBounds(-2, 3, 64), {
    minX: -128, maxX: -64, minZ: 192, maxZ: 256, size: 64,
  });
  assert.throws(() => getTerrainChunkBounds(0.5, 0), TypeError);
});

test("adjacent chunks sample exactly the same shared-edge heights", () => {
  const heightAt = (x, z) => Math.sin(x * 0.013) * 4 + Math.cos(z * 0.021) * 2;
  const west = createTerrainChunkGeometry(THREE, {
    chunkX: 0, chunkZ: 0, chunkSize: 64, segments: 16, heightAt,
  });
  const east = createTerrainChunkGeometry(THREE, {
    chunkX: 1, chunkZ: 0, chunkSize: 64, segments: 16, heightAt,
  });

  for (let row = 0; row <= 16; row += 1) {
    assert.equal(vertex(west, row, 16)[1], vertex(east, row, 0)[1]);
    const normalOffsetWest = (row * 17 + 16) * 3;
    const normalOffsetEast = (row * 17) * 3;
    const westNormals = west.attributes.normal.array;
    const eastNormals = east.attributes.normal.array;
    assert.deepEqual(
      Array.from(westNormals.slice(normalOffsetWest, normalOffsetWest + 3)),
      Array.from(eastNormals.slice(normalOffsetEast, normalOffsetEast + 3)),
    );
  }
});

test("chunk vertices are local while height sampling uses world coordinates", () => {
  const sampled = [];
  const geometry = createTerrainChunkGeometry(THREE, {
    chunkX: -1, chunkZ: 2, chunkSize: 100, segments: 2,
    heightAt: (x, z) => { sampled.push([x, z]); return x + z; },
  });
  assert.deepEqual(vertex(geometry, 0, 0), [0, 100, 0]);
  assert.deepEqual(geometry.userData.meshOrigin, { x: -100, y: 0, z: 200 });
  assert.deepEqual(sampled[0], [-100, 200]);
  assert.deepEqual(vertex(geometry, 2, 2), [100, 300, 100]);
});

test("chunk geometry is indexed and includes render bounds", () => {
  const geometry = createTerrainChunkGeometry(THREE, {
    chunkSize: 32, segments: 8, heightAt: () => 0,
  });
  assert.equal(geometry.attributes.position.array.length, 9 * 9 * 3);
  assert.equal(geometry.attributes.uv.array.length, 9 * 9 * 2);
  assert.equal(geometry.index.array.length, 8 * 8 * 6);
  assert.equal(geometry.attributes.normal.array.length, 9 * 9 * 3);
  assert.ok(geometry.boundingBoxComputed);
  assert.ok(geometry.boundingSphereComputed);
});

test("invalid segment counts and non-finite terrain samples are rejected", () => {
  assert.throws(() => createTerrainChunkGeometry(THREE, {
    segments: 0, heightAt: () => 0,
  }), TypeError);
  assert.throws(() => createTerrainChunkGeometry(THREE, {
    segments: 2, heightAt: () => Number.NaN,
  }), /non-finite/);
});
