// First-pass traced world layout in NORMALIZED 1536 × 960 UNITS.
// Native PNG coordinates are multiplied by 0.96.
// Polygons and centerlines are design traces from docs/world-design/1798619439514.png,
// not final terrain meshes, collision, navigation, or runtime placements.

export const MAP_LAYOUT_STATUS = "first-pass-pixel-trace";

const point = (x, y) => Object.freeze({ x, y });
const polygon = (points) => Object.freeze(points.map(([x, y]) => point(x, y)));
const line = (points) => Object.freeze(points.map(([x, y]) => point(x, y)));

export const MAP_LANDMARKS = Object.freeze([
  { id: "northern-ridges", label: "Northern Ridges", kind: "mountain-region", anchor: point(768, 180) },
  { id: "silent-lake", label: "Silent Lake", kind: "lake", anchor: point(288, 349) },
  { id: "valley-outpost", label: "Valley Outpost", kind: "settlement", anchor: point(692, 389) },
  { id: "rocky-barrens", label: "Rocky Barrens", kind: "rocky-region", anchor: point(256, 545) },
  { id: "shadow-cave", label: "Shadow Cave", kind: "cave", anchor: point(374, 510) },
  { id: "mine-cavern", label: "Mine Cavern", kind: "cave", anchor: point(271, 625) },
  { id: "lumen-facility", label: "LUMEN Facility", kind: "facility", anchor: point(957, 255) },
  { id: "watchtower", label: "Watchtower", kind: "watchtower", anchor: point(1156, 290) },
  { id: "darkwood", label: "Darkwood", kind: "forest-region", anchor: point(1299, 414) },
  { id: "fishers-camp", label: "Fisher's Camp", kind: "settlement", anchor: point(897, 680) },
  { id: "twin-lakes-west", label: "Twin Lakes — West", kind: "lake", anchor: point(589, 734) },
  { id: "twin-lakes-east", label: "Twin Lakes — East", kind: "lake", anchor: point(1035, 728) },
].map((item) => Object.freeze(item)));

export const MAP_REGIONS = Object.freeze([
  Object.freeze({
    id: "northern-ridges",
    kind: "mountain-region",
    // Approximate silhouette along the mountain foot, west to east.
    boundary: polygon([[49, 279], [201, 134], [326, 230], [441, 105], [518, 116], [681, 239], [825, 110], [961, 230], [1075, 120], [1238, 236], [1394, 170], [1487, 259], [1487, 299], [49, 299]]),
  }),
  Object.freeze({
    id: "rocky-barrens",
    kind: "rocky-region",
    boundary: polygon([[49, 450], [132, 470], [183, 500], [270, 517], [348, 556], [432, 596], [434, 673], [346, 807], [49, 909]]),
  }),
  Object.freeze({
    id: "darkwood",
    kind: "forest-region",
    boundary: polygon([[912, 300], [1487, 300], [1487, 768], [1171, 788], [1077, 709], [1000, 616], [941, 508], [908, 409]]),
  }),
]);

export const MAP_WATER_BODIES = Object.freeze([
  Object.freeze({ id: "silent-lake", kind: "lake", outline: polygon([[171, 334], [191, 292], [245, 271], [313, 269], [365, 286], [405, 318], [408, 352], [390, 397], [353, 422], [286, 432], [224, 413], [184, 382]]) }),
  Object.freeze({ id: "twin-lakes-west", kind: "lake", outline: polygon([[487, 737], [503, 690], [549, 666], [602, 664], [651, 681], [687, 713], [690, 754], [666, 785], [621, 801], [558, 798], [511, 779]]) }),
  Object.freeze({ id: "twin-lakes-east", kind: "lake", outline: polygon([[925, 723], [950, 685], [1000, 669], [1067, 668], [1117, 688], [1145, 718], [1142, 757], [1108, 785], [1046, 796], [987, 785], [947, 760]]) }),
]);

export const MAP_ROUTES = Object.freeze([
  { id: "lost-tracks", kind: "trail", centerline: line([[768,500],[765,480],[771,444],[787,416],[782,400],[799,352],[887,291]]) },
  { id: "outpost-approach", kind: "trail", centerline: line([[771,444],[754,433],[734,419],[692,398],[681,371]]) },
  { id: "ridge-shaft", kind: "trail", centerline: line([[895,222],[924,243],[957,264],[973,286]]) },
  { id: "watch-route", kind: "trail", centerline: line([[1156,290],[1156,312],[1139,325]]) },
  { id: "barrens-approach", kind: "trail", centerline: line([[187,752],[246,710],[271,632]]) },
  { id: "eastern-hut", kind: "trail", centerline: line([[1183,498],[1200,552]]) },
  { id: "lake-fork", kind: "river", centerline: line([[693,613],[640,680]]) },
  { id: "mine-road", kind: "trail", centerline: line([[271,632],[338,654],[421,613],[540,588],[655,543],[740,481],[895,624],[897,680]]) },
  { id: "valley-link", kind: "trail", centerline: line([[768,500],[740,481],[710,420],[681,371]]) },
  { id: "lake-road", kind: "trail", centerline: line([[215,416],[307,457],[373,535]]) },
  { id: "ridge-path", kind: "trail", centerline: line([[681,371],[576,314],[438,225]]) },
  { id: "east-path", kind: "trail", centerline: line([[1139,325],[1160,415],[1183,498],[1299,414]]) },
  Object.freeze({
    id: "main-river",
    kind: "river",
    centerline: line([[398, 232], [414, 302], [393, 348], [485, 404], [587, 460], [655, 543], [693, 613], [790, 663], [876, 705], [939, 724]]),
  }),
  Object.freeze({
    id: "west-east-trail",
    kind: "trail",
    centerline: line([[263, 875], [338, 754], [421, 613], [510, 510], [587, 460], [681, 371], [772, 331], [887, 291], [1000, 286], [1139, 325]]),
  }),
  Object.freeze({
    id: "darkwood-trail",
    kind: "trail",
    centerline: line([[895, 624], [939, 562], [1000, 526], [1073, 505], [1183, 498]]),
  }),
  Object.freeze({
    id: "shadow-cave-trail",
    kind: "trail",
    centerline: line([[373, 535], [413, 574], [460, 606]]),
  }),
]);

export const MAP_BRIDGES = Object.freeze([
  Object.freeze({ id: "river-bridge-west", anchor: point(587, 460), routeId: "west-east-trail" }),
  Object.freeze({ id: "river-bridge-south", anchor: point(655, 543), routeId: "mine-road" }),
]);

function assertPoint(value, context) {
  if (!value || !Number.isFinite(value.x) || !Number.isFinite(value.y)) {
    throw new TypeError(`${context} must contain finite image-pixel coordinates.`);
  }
}

function assertUniqueIds(items, context) {
  const ids = new Set();
  for (const item of items) {
    if (!item.id || ids.has(item.id)) throw new TypeError(`${context} contains a missing or duplicate id.`);
    ids.add(item.id);
  }
}

export function validateMapLayout() {
  assertUniqueIds(MAP_LANDMARKS, "landmarks");
  assertUniqueIds(MAP_REGIONS, "regions");
  assertUniqueIds(MAP_WATER_BODIES, "water bodies");
  assertUniqueIds(MAP_ROUTES, "routes");
  assertUniqueIds(MAP_BRIDGES, "bridges");

  for (const landmark of MAP_LANDMARKS) assertPoint(landmark.anchor, landmark.id);
  for (const region of MAP_REGIONS) {
    if (region.boundary.length < 3) throw new TypeError(`Region ${region.id} needs at least three boundary points.`);
    region.boundary.forEach((value) => assertPoint(value, region.id));
  }
  for (const water of MAP_WATER_BODIES) {
    if (water.outline.length < 3) throw new TypeError(`Water body ${water.id} needs at least three outline points.`);
    water.outline.forEach((value) => assertPoint(value, water.id));
  }
  for (const route of MAP_ROUTES) {
    if (route.centerline.length < 2) throw new TypeError(`Route ${route.id} needs at least two centerline points.`);
    route.centerline.forEach((value) => assertPoint(value, route.id));
  }
  for (const bridge of MAP_BRIDGES) {
    assertPoint(bridge.anchor, bridge.id);
    if (!MAP_ROUTES.some((route) => route.id === bridge.routeId)) {
      throw new TypeError(`Bridge ${bridge.id} references an unknown route.`);
    }
  }
  return true;
}
