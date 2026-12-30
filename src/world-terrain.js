// Deterministic forest terrain foundation.
// Main routes and existing story structures stay level for collision compatibility.
const FLAT_ZONES = Object.freeze([
  { x: 0, z: -27, radiusX: 5.2, radiusZ: 57 },
  { x: 0, z: -37, radiusX: 7.5, radiusZ: 7.5 },
  { x: -10, z: -34, radiusX: 4.8, radiusZ: 5.2 },
  { x: -30, z: -34.2, radiusX: 16.5, radiusZ: 5.4 },
  { x: -65, z: -34.2, radiusX: 18.5, radiusZ: 5.8 },
]);

function smoothstep(edge0, edge1, value) {
  const t = Math.max(0, Math.min(1, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function terrainRelief(x, z) {
  const broad = Math.sin(x * 0.047 + Math.sin(z * 0.031) * 1.8)
    * Math.cos(z * 0.039 - x * 0.018) * 1.65;
  const rolling = Math.sin(x * 0.115 + z * 0.071) * Math.cos(z * 0.093) * 0.48;
  const ridge = Math.exp(-(((x - 34) ** 2) / 520 + ((z + 58) ** 2) / 1500)) * 2.1;
  const hollow = Math.exp(-(((x + 42) ** 2) / 360 + ((z - 10) ** 2) / 680)) * -1.15;
  return broad + rolling + ridge + hollow;
}

export function getForestTerrainHeight(x, z) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return 0;
  let flatten = 0;
  for (const zone of FLAT_ZONES) {
    const dx = Math.abs(x - zone.x) / zone.radiusX;
    const dz = Math.abs(z - zone.z) / zone.radiusZ;
    const distance = Math.max(dx, dz);
    flatten = Math.max(flatten, 1 - smoothstep(0.82, 1.55, distance));
  }
  return terrainRelief(x, z) * (1 - flatten);
}

export function createForestTerrainGeometry(THREE, { size = 180, segments = 144 } = {}) {
  if (!THREE?.BufferGeometry || !THREE?.Float32BufferAttribute
    || !Number.isFinite(size) || size <= 0
    || !Number.isInteger(segments) || segments < 2) {
    throw new TypeError("A Three.js namespace and valid terrain dimensions are required.");
  }

  const geometry = new THREE.BufferGeometry();
  const vertexCount = (segments + 1) * (segments + 1);
  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const indices = new Uint32Array(segments * segments * 6);
  const half = size / 2;
  let vertex = 0;
  let uv = 0;

  for (let row = 0; row <= segments; row += 1) {
    const z = half - (row / segments) * size;
    for (let column = 0; column <= segments; column += 1) {
      const x = -half + (column / segments) * size;
      positions[vertex++] = x;
      positions[vertex++] = getForestTerrainHeight(x, z);
      positions[vertex++] = z;
      uvs[uv++] = column / segments * 13;
      uvs[uv++] = row / segments * 13;
    }
  }

  let index = 0;
  const stride = segments + 1;
  for (let row = 0; row < segments; row += 1) {
    for (let column = 0; column < segments; column += 1) {
      const a = row * stride + column;
      const b = a + stride;
      const c = b + 1;
      const d = a + 1;
      indices[index++] = a;
      indices[index++] = b;
      indices[index++] = d;
      indices[index++] = b;
      indices[index++] = c;
      indices[index++] = d;
    }
  }

  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}
