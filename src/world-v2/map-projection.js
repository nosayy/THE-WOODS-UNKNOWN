// Frame, origin and traces use 1536 × 960 normalized units (96% of the PNG).
// Scale bar endpoints are in native pixels at y=895.


export const MAP_CALIBRATION_STATUS = "normalized-reference";

export const MAP_REFERENCE = Object.freeze({
  imageWidth: 1600,
  imageHeight: 1000,
  frame: Object.freeze({
    left: 49,
    top: 49,
    right: 1487,
    bottom: 909,
  }),
  originPixel: Object.freeze({ x: 768, y: 479 }),
  scaleBar: Object.freeze({ startPixelX: 95, endPixelX: 305, lengthMeters: 150 }),
  metersPerPixel: 150 / (210 * 0.96),
});

function assertFiniteCoordinate(value, name) {
  if (!Number.isFinite(value)) {
    throw new TypeError(`${name} must be a finite number.`);
  }
}

/**
 * Convert a normalized map point to the Three.js X/Z plane.
 * Image Y increases southward, matching positive Three.js Z in this map convention.
 */
export function pixelToWorld(pixelX, pixelY) {
  assertFiniteCoordinate(pixelX, "pixelX");
  assertFiniteCoordinate(pixelY, "pixelY");

  const scale = MAP_REFERENCE.metersPerPixel;
  return Object.freeze({
    x: (pixelX - MAP_REFERENCE.originPixel.x) * scale,
    z: (pixelY - MAP_REFERENCE.originPixel.y) * scale,
  });
}

/** Convert a Three.js X/Z position back to normalized map units. */
export function worldToPixel(worldX, worldZ) {
  assertFiniteCoordinate(worldX, "worldX");
  assertFiniteCoordinate(worldZ, "worldZ");

  const inverseScale = 1 / MAP_REFERENCE.metersPerPixel;
  return Object.freeze({
    x: MAP_REFERENCE.originPixel.x + worldX * inverseScale,
    y: MAP_REFERENCE.originPixel.y + worldZ * inverseScale,
  });
}

/** Return the world-space bounds of the illustration's inner map frame. */
export function getMapFrameWorldBounds() {
  const { frame } = MAP_REFERENCE;
  const northWest = pixelToWorld(frame.left, frame.top);
  const southEast = pixelToWorld(frame.right, frame.bottom);

  return Object.freeze({
    minX: northWest.x,
    maxX: southEast.x,
    minZ: northWest.z,
    maxZ: southEast.z,
    width: southEast.x - northWest.x,
    depth: southEast.z - northWest.z,
  });
}

/** True when a source-image pixel lies inside the traced inner map frame. */
export function isPixelInsideMapFrame(pixelX, pixelY) {
  assertFiniteCoordinate(pixelX, "pixelX");
  assertFiniteCoordinate(pixelY, "pixelY");

  const { frame } = MAP_REFERENCE;
  return pixelX >= frame.left && pixelX <= frame.right
    && pixelY >= frame.top && pixelY <= frame.bottom;
}
