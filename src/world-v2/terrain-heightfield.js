// Data-driven height field for the new world.
// Keep authored features in map-derived world coordinates; do not encode legacy scene positions.

function finite(value, name) {
  if (!Number.isFinite(value)) throw new TypeError(`${name} must be finite.`);
}

function validateFeature(feature, index) {
  if (!feature || typeof feature !== "object") {
    throw new TypeError(`features[${index}] must be an object.`);
  }
  const { type } = feature;
  if (type === "hill") {
    for (const key of ["x", "z", "height", "radius"]) finite(feature[key], `features[${index}].${key}`);
    if (feature.radius <= 0) throw new RangeError("hill radius must be positive.");
  } else if (type === "ridge") {
    for (const key of ["startX", "startZ", "endX", "endZ", "height", "width"]) {
      finite(feature[key], `features[${index}].${key}`);
    }
    if (feature.width <= 0) throw new RangeError("ridge width must be positive.");
    if (feature.startX === feature.endX && feature.startZ === feature.endZ) {
      throw new RangeError("ridge endpoints must not be identical.");
    }
  } else if (type === "plateau") {
    for (const key of ["x", "z", "height", "radius", "falloff"]) {
      finite(feature[key], `features[${index}].${key}`);
    }
    if (feature.radius <= 0 || feature.falloff <= 0) {
      throw new RangeError("plateau radius and falloff must be positive.");
    }
  } else {
    throw new TypeError(`Unsupported terrain feature type: ${String(type)}.`);
  }
  return Object.freeze({ ...feature });
}

function smoothstep01(value) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

function distanceToSegmentSquared(x, z, feature) {
  const dx = feature.endX - feature.startX;
  const dz = feature.endZ - feature.startZ;
  const lengthSquared = dx * dx + dz * dz;
  const projection = Math.max(0, Math.min(1,
    ((x - feature.startX) * dx + (z - feature.startZ) * dz) / lengthSquared));
  const nearestX = feature.startX + projection * dx;
  const nearestZ = feature.startZ + projection * dz;
  const offsetX = x - nearestX;
  const offsetZ = z - nearestZ;
  return offsetX * offsetX + offsetZ * offsetZ;
}

/**
 * Create a deterministic, additive height sampler from authored landscape features.
 * Heights and dimensions use world units. Features are intentionally independent of
 * any provisional map calibration; author them only after the PNG layout is measured.
 */
export function createTerrainHeightField({ baseHeight = 0, features = [] } = {}) {
  finite(baseHeight, "baseHeight");
  if (!Array.isArray(features)) throw new TypeError("features must be an array.");
  const authored = Object.freeze(features.map(validateFeature));

  return function heightAt(worldX, worldZ) {
    finite(worldX, "worldX");
    finite(worldZ, "worldZ");
    let height = baseHeight;

    for (const feature of authored) {
      if (feature.type === "hill") {
        const dx = worldX - feature.x;
        const dz = worldZ - feature.z;
        const normalizedDistance = Math.sqrt(dx * dx + dz * dz) / feature.radius;
        height += feature.height * Math.exp(-4.5 * normalizedDistance * normalizedDistance);
      } else if (feature.type === "ridge") {
        const distance = Math.sqrt(distanceToSegmentSquared(worldX, worldZ, feature));
        const normalizedDistance = distance / feature.width;
        height += feature.height * Math.exp(-4.5 * normalizedDistance * normalizedDistance);
      } else {
        const dx = worldX - feature.x;
        const dz = worldZ - feature.z;
        const distance = Math.sqrt(dx * dx + dz * dz);
        const blend = 1 - smoothstep01((distance - feature.radius) / feature.falloff);
        height += feature.height * blend;
      }
    }

    return height;
  };
}
