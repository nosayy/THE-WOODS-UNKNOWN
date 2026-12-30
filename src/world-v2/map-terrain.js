// First-pass elevation profile derived from the traced source-map layout.
// Heights are design estimates in metres, not surveyed real-world elevations.
// The map projection is still provisional; keep all authored features in source pixels here.

import { pixelToWorld } from "./map-projection.js";
import { createTerrainHeightField } from "./terrain-heightfield.js";

function hill(id, pixelX, pixelY, height, radiusMeters) {
  const { x, z } = pixelToWorld(pixelX, pixelY);
  return Object.freeze({ id, type: "hill", x, z, height, radius: radiusMeters });
}

function ridge(id, startPixel, endPixel, height, widthMeters) {
  const start = pixelToWorld(startPixel[0], startPixel[1]);
  const end = pixelToWorld(endPixel[0], endPixel[1]);
  return Object.freeze({
    id,
    type: "ridge",
    startX: start.x,
    startZ: start.z,
    endX: end.x,
    endZ: end.z,
    height,
    width: widthMeters,
  });
}

export const MAP_TERRAIN_STATUS = "first-pass-elevation-greybox";

export const MAP_TERRAIN_FEATURES = Object.freeze([
  // Northern Ridges: broad mountain backbone plus individual summits.
  ridge("northern-backbone-west", [49, 280], [681, 239], 105, 78),
  ridge("northern-backbone-east", [681, 239], [1487, 270], 112, 82),
  hill("northwest-summit", 201, 145, 58, 105),
  hill("north-central-summit", 475, 145, 72, 120),
  hill("central-summit", 825, 125, 68, 115),
  hill("northeast-summit", 1075, 135, 62, 115),
  hill("far-east-summit", 1394, 190, 48, 105),

  // Rocky Barrens: broken, lower rocky uplands west of the valley.
  hill("rocky-barrens-west", 150, 560, 24, 105),
  hill("rocky-barrens-central", 275, 625, 31, 120),
  hill("rocky-barrens-south", 350, 760, 19, 95),

  // Valley floor: keep the outpost and river corridor comparatively low.
  hill("outpost-valley-floor", 690, 440, -8, 170),
  hill("river-lowland", 780, 585, -5, 155),

  // Darkwood: low rolling terrain rather than a second mountain wall.
  hill("darkwood-north-rise", 1220, 360, 17, 150),
  hill("darkwood-south-rise", 1325, 585, 13, 135),

  // Lake basins: lower the terrain beneath the water surfaces so the greybox
  // does not show solid ground through the flat preview water meshes.
  hill("silent-lake-basin", 288, 349, -34, 88),
  hill("twin-lakes-west-basin", 589, 734, -30, 82),
  hill("twin-lakes-east-basin", 1035, 728, -30, 82),

  // Small shoulder above the eastern lake approach.
  hill("fisher-camp-shoulder", 875, 640, 7, 85),
]);

export function createMapTerrainHeightField() {
  return createTerrainHeightField({
    baseHeight: 0,
    features: MAP_TERRAIN_FEATURES,
  });
}
