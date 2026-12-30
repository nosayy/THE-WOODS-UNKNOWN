// Independent chunk geometry for the greenfield world.
// This module is deliberately not imported by the legacy runtime scene yet.

function assertFinite(value, name) {
  if (!Number.isFinite(value)) throw new TypeError(`${name} must be finite.`);
}

export function getTerrainChunkBounds(chunkX, chunkZ, chunkSize = 128) {
  assertFinite(chunkX, "chunkX");
  assertFinite(chunkZ, "chunkZ");
  assertFinite(chunkSize, "chunkSize");
  if (!Number.isInteger(chunkX) || !Number.isInteger(chunkZ) || chunkSize <= 0) {
    throw new TypeError("Chunk coordinates must be integers and chunkSize must be positive.");
  }

  const minX = chunkX * chunkSize;
  const minZ = chunkZ * chunkSize;
  return Object.freeze({
    minX,
    maxX: minX + chunkSize,
    minZ,
    maxZ: minZ + chunkSize,
    size: chunkSize,
  });
}

/**
 * Build one indexed terrain chunk.
 * heightAt receives absolute world X/Z coordinates, not chunk-local coordinates.
 * Returned geometry vertices are chunk-local; place its mesh at (minX, 0, minZ).
 */
export function createTerrainChunkGeometry(
  THREE,
  {
    chunkX = 0,
    chunkZ = 0,
    chunkSize = 128,
    segments = 32,
    heightAt,
  } = {},
) {
  if (!THREE?.BufferGeometry || !THREE?.Float32BufferAttribute || !THREE?.BufferAttribute) {
    throw new TypeError("A compatible Three.js namespace is required.");
  }
  if (typeof heightAt !== "function") throw new TypeError("heightAt must be a function.");
  if (!Number.isInteger(segments) || segments < 1 || segments > 254) {
    throw new TypeError("segments must be an integer from 1 to 254.");
  }

  const bounds = getTerrainChunkBounds(chunkX, chunkZ, chunkSize);
  const side = segments + 1;
  const vertexCount = side * side;
  const positions = new Float32Array(vertexCount * 3);
  const normals = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  // A fixed world-space finite-difference interval makes normals identical
  // on chunk borders; per-chunk averaged normals would create visible seams.
  const normalStep = chunkSize / segments;
  const IndexArray = vertexCount <= 65535 ? Uint16Array : Uint32Array;
  const indices = new IndexArray(segments * segments * 6);
  let p = 0;
  let uv = 0;

  for (let row = 0; row <= segments; row += 1) {
    const localZ = (row / segments) * chunkSize;
    const worldZ = bounds.minZ + localZ;
    for (let column = 0; column <= segments; column += 1) {
      const localX = (column / segments) * chunkSize;
      const worldX = bounds.minX + localX;
      const height = heightAt(worldX, worldZ);
      if (!Number.isFinite(height)) {
        throw new TypeError(`heightAt returned a non-finite value at ${worldX}, ${worldZ}.`);
      }
      positions[p++] = localX;
      positions[p++] = height;
      positions[p++] = localZ;

      const left = heightAt(worldX - normalStep, worldZ);
      const right = heightAt(worldX + normalStep, worldZ);
      const north = heightAt(worldX, worldZ - normalStep);
      const south = heightAt(worldX, worldZ + normalStep);
      if (![left, right, north, south].every(Number.isFinite)) {
        throw new TypeError(`heightAt returned a non-finite normal sample at ${worldX}, ${worldZ}.`);
      }
      const slopeX = (right - left) / (2 * normalStep);
      const slopeZ = (south - north) / (2 * normalStep);
      const inverseLength = 1 / Math.hypot(slopeX, 1, slopeZ);
      const normalOffset = (row * side + column) * 3;
      normals[normalOffset] = -slopeX * inverseLength;
      normals[normalOffset + 1] = inverseLength;
      normals[normalOffset + 2] = -slopeZ * inverseLength;

      uvs[uv++] = column / segments;
      uvs[uv++] = row / segments;
    }
  }

  let index = 0;
  for (let row = 0; row < segments; row += 1) {
    for (let column = 0; column < segments; column += 1) {
      const a = row * side + column;
      const b = a + side;
      const c = b + 1;
      const d = a + 1;
      indices[index++] = a;
      indices[index++] = d;
      indices[index++] = b;
      indices[index++] = b;
      indices[index++] = d;
      indices[index++] = c;
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  geometry.userData = {
    ...(geometry.userData ?? {}),
    worldChunk: Object.freeze({ chunkX, chunkZ, chunkSize, segments }),
    meshOrigin: Object.freeze({ x: bounds.minX, y: 0, z: bounds.minZ }),
  };
  return geometry;
}
