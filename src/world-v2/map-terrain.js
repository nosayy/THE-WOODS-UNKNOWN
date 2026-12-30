// Macro-scale terrain blockout derived from the traced Smrcina map.
// This stage intentionally contains landforms only: no vegetation, props, roads or water meshes.
// Heights and calibration remain design estimates until the source map is fully verified.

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
    id, type: "ridge",
    startX: start.x, startZ: start.z,
    endX: end.x, endZ: end.z,
    height, width: widthMeters,
  });
}

export const MAP_TERRAIN_STATUS = "macro-landform-greybox";

export const MAP_TERRAIN_FEATURES = Object.freeze([
  // NORTHERN RIDGES — a continuous broad mountain wall with distinct massifs.
  ridge("northern-range-west", [49, 276], [520, 232], 142, 175),
  ridge("northern-range-central", [430, 225], [1040, 226], 158, 190),
  ridge("northern-range-east", [930, 236], [1487, 278], 132, 170),
  ridge("northern-foothills", [70, 330], [1480, 338], 38, 125),
  hill("northwest-massif", 201, 145, 75, 145),
  hill("north-central-massif", 475, 145, 92, 155),
  hill("central-massif", 825, 125, 88, 155),
  hill("northeast-massif", 1075, 135, 82, 145),
  hill("far-east-massif", 1394, 190, 64, 135),

  // WESTERN ROCKY BARRENS — broken ridges and shoulders, not isolated bumps.
  ridge("rocky-barrens-spine", [80, 470], [430, 680], 58, 105),
  ridge("rocky-barrens-south-spine", [120, 650], [360, 850], 38, 85),
  hill("rocky-barrens-west-massif", 150, 560, 28, 125),
  hill("rocky-barrens-central-massif", 275, 625, 34, 145),
  hill("rocky-barrens-south-massif", 350, 760, 24, 115),

  // CENTRAL VALLEY — a broad low corridor, not a single small depression.
  hill("central-valley-floor", 700, 455, -17, 260),
  ridge("western-valley-shoulder", [420, 355], [545, 650], 16, 95),
  ridge("eastern-valley-shoulder", [920, 355], [1000, 620], 18, 110),
  hill("river-lowland", 780, 585, -9, 190),

  // EASTERN LOWLAND / DARKWOOD region — subdued rolling macro relief.
  ridge("darkwood-north-shoulder", [1080, 340], [1460, 420], 24, 155),
  ridge("darkwood-south-shoulder", [1040, 610], [1450, 690], 20, 145),
  hill("darkwood-central-roll", 1260, 505, 9, 185),

  // Lake basins remain only broad depressions in this terrain-only pass.
  hill("silent-lake-basin", 288, 349, -28, 105),
  hill("twin-lakes-west-basin", 589, 734, -25, 100),
  hill("twin-lakes-east-basin", 1035, 728, -25, 100),
]);

export function createMapTerrainHeightField() {
  return createTerrainHeightField({ baseHeight: 0, features: MAP_TERRAIN_FEATURES });
}
