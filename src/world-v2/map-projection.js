// Provisional map calibration for the new world build.
// These values are traced from the supplied illustration and are NOT runtime gameplay coordinates.
// First visual measurement of the printed 0–150 m scale bar; still provisional.

export const MAP_CALIBRATION_STATUS = "provisional-reference-trace";

export const MAP_REFERENCE = Object.freeze({
  imageWidth: 1536,
  imageHeight: 960,
  frame: Object.freeze({
    left: 49,
    top: 49,
    right: 1487,
    bottom: 909,
  }),
  originPixel: Object.freeze({ x: 768, y: 479 }),
  scaleBar: Object.freeze({ startPixelX: 91, endPixelX: 294, lengthMeters: 150 }),
  metersPerPixel: 150 / (294 - 91),
});

function assertFiniteCoordinate(value, name) {
  if (!Number.isFinite(value)) {
    throw new TypeError(`${name} must be a finite number.`);
  }
}

/**
 * Convert an image pixel to the proposed Three.js X/Z plane.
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

/** Convert a proposed Three.js X/Z position back to source-image pixels. */
export function worldToPixel(worldX, worldZ) {
  assertFiniteCoordinate(worldX, "worldX");
  assertFiniteCoordinate(worldZ, "worldZ");

  const inverseScale = 1 / MAP_REFERENCE.metersPerPixel;
  return Object.freeze({
    x: MAP_REFERENCE.originPixel.x + worldX * inverseScale,
    y: MAP_REFERENCE.originPixel.y + worldZ * inverseScale,
  });
}

/** Return the provisional world-space bounds of the illustration's inner map frame. */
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
