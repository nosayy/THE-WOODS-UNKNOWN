import {loadBloodDistance} from "./blood-distance.js";
import {inCellar,inAttic} from "./cellar-layout.js";
import { FISHER_PIER,onFishingPier } from "./water-layout.js";
import { DECK_Y, onDeck } from "./lookout.js";
import { MAP_BRIDGES, MAP_LANDMARKS, MAP_ROUTES, MAP_WATER_BODIES } from "./map-layout.js";
import { pixelToWorld, getMapFrameWorldBounds } from "./map-projection.js";

const project = (p) => pixelToWorld(p.x, p.y);
const bounds = getMapFrameWorldBounds();
const lakes = MAP_WATER_BODIES.map((l) => l.outline.map(project));
const rivers = [],
  trails = [];
for (const route of MAP_ROUTES) {
  const points = route.centerline.map(project);
  points.slice(1).forEach((b, i) => {
    const a = points[i],
      dx = b.x - a.x,
      dz = b.z - a.z;
    (route.kind === "river" ? rivers : trails).push({ a, dx, dz, length2: dx * dx + dz * dz });
  });
}
export const bridges = MAP_BRIDGES.map(({ anchor }, i) => ({
  ...project(anchor),
  angle: i ? 0.69 : 0.96,
}));
export const sites = MAP_LANDMARKS.filter((l) =>
  ["facility", "watchtower", "cave", "settlement"].includes(l.kind),
).map((l) => ({ ...project(l.anchor), kind: l.kind, id: l.id }));
for (const [px, py, kind] of [
  [201, 414, "hut"],
  [187, 746, "hut"],
  [1200, 545, "hut"],
  [437, 214, "cave"],
  [895, 213, "cave"],
]) {
  sites.push({ ...pixelToWorld(px, py), kind, id: kind + px });
}

export const villageOffsets = [[-11, 6], [10, 7], [9, -9]];
const houses = sites.filter(p => p.kind === "hut" || p.kind === "settlement");
const village = houses.find(p => p.id === "valley-outpost");
for (const [dx, dz] of villageOffsets) houses.push({ x: village.x + dx, z: village.z + dz });

export function inTimberBuilding(x, z) {
  return houses.some(p => p === village
    ? Math.abs(x - p.x) < 2.7 && Math.abs(z - p.z) < 2.5
    : Math.abs(x - p.x) < 3.4 && Math.abs(z - p.z) < 3);
}

let bloodDistance=null;
const bloodRequested=typeof globalThis.location!=="undefined"&&new URLSearchParams(globalThis.location.search).get("blood")==="1";
const bloodStatus={requested:bloodRequested,backend:"js",error:null};
if(bloodRequested){
  try{
    bloodDistance=await loadBloodDistance(new URL("../../experiments/blood-terrain/terrain.wasm?v=0.0.29",import.meta.url));
    bloodStatus.backend="blood-wasm";
  }catch(error){bloodStatus.error=String(error);}
  globalThis.woodsBloodTerrain=()=>({...bloodStatus,calls:bloodDistance?.calls??0});
}
const clamp = (t) => Math.max(0, Math.min(1, t));
function distance(lines, x, z) {
  if(bloodDistance){
    try{const value=bloodDistance.distance(lines,x,z);if(value!==null)return value;}
    catch(error){bloodStatus.backend="js";bloodStatus.error=String(error);bloodDistance=null;}
  }
  let best = Infinity;
  for (const { a, dx, dz, length2 } of lines) {
    const u = x - a.x,
      v = z - a.z,
      t = clamp((u * dx + v * dz) / length2);
    best = Math.min(best, (u - t * dx) ** 2 + (v - t * dz) ** 2);
  }
  return Math.sqrt(best);
}
function inside(points, x, z) {
  let hit = false,
    a = points.at(-1);
  for (const b of points) {
    if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) hit = !hit;
    a = b;
  }
  return hit;
}
const lakeEdges=lakes.map(points=>points.map((a,i)=>{const b=points[(i+1)%points.length],dx=b.x-a.x,dz=b.z-a.z;return {a,dx,dz,length2:dx*dx+dz*dz};}));
// Signed distance: negative inside the same water trace used by collision.
// Used only for terrain colouring/shore art, never to alter its outline.
export function shoreDistance(x,z){
  let nearest=distance(rivers,x,z)-6;
  for(let i=0;i<lakes.length;i++)nearest=Math.min(nearest,distance(lakeEdges[i],x,z)*(inside(lakes[i],x,z)?-1:1));
  return nearest;
}
// Blend neighbouring traced river bearings at bends. Lake interiors use a
// zero flow vector; only fine wind ripples remain on their surface.
export function waterFlowAt(x,z){
  if(lakes.some(l=>inside(l,x,z)))return {x:0,z:0};
  let vx=0,vz=0,w=0;
  for(const line of rivers){const {a,dx,dz,length2}=line,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/length2);
    const d2=(x-a.x-dx*t)**2+(z-a.z-dz*t)**2;
    if(d2>81)continue;const weight=(1-d2/81)**2;const len=Math.sqrt(length2);
    vx+=dx/len*weight;vz+=dz/len*weight;w+=weight;}
  return w>0?{x:vx/w,z:vz/w}:{x:0,z:0};
}
export function onBridge(x, z) {
  return bridges.some((b) => {
    const u = x - b.x,
      v = z - b.z,
      s = Math.sin(b.angle),
      c = Math.cos(b.angle);
    return Math.abs(u * s - v * c) <= 13 && Math.abs(u * c + v * s) < 2.35;
  });
}
export const trailDistance = (x, z) => distance(trails, x, z);
export function wet(x, z) {
  return distance(rivers, x, z) < 6 || lakes.some((l) => inside(l, x, z));
}
export const UNDERGROUND_Z = 520;
export function blocked(x, z) {
  if (z > 400 && (inCellar(x,z)||inAttic(x,z)))return false;
  if (z > 400)
    return !Number.isFinite(x) || x < -77.54 || x > -14.4 || Math.abs(z - UNDERGROUND_Z + 34.2) > 3.7;
  return (
    !Number.isFinite(x) ||
    !Number.isFinite(z) ||
    x < bounds.minX ||
    x > bounds.maxX ||
    z < bounds.minZ ||
    z > bounds.maxZ ||
    (wet(x, z) && !onBridge(x, z) && !onFishingPier(x,z))
  );
}
export function siteDistance(x, z) {
  let d = Infinity;
  for (const p of sites) d = Math.min(d, (p.x - x) ** 2 + (p.z - z) ** 2);
  return Math.sqrt(d);
}

// Shared two metre lattice. Interpolate the same diagonal used by PlaneGeometry.
const width = 577,
  rows = 385,
  heights = new Float32Array(width * rows);
for (let j = 0; j < rows; j++)
  for (let i = 0; i < width; i++) {
    const x = i * 2 - 576,
      z = j * 2 - 384;
    const ridge = Math.max(0, -z - 131),
      rock = clamp((-x - 215) / 90) * clamp((z + 30) / 90);
    const relief =
      2.4 +
      Math.sin(x * 0.058) * Math.cos(z * 0.047) * 1.6 +
      Math.sin(x * 0.17 + z * 0.09) * 0.56 +
      ridge * (0.44 + 0.16 * Math.sin(x * 0.048) + 0.08 * Math.sin(z * 0.09)) +
      rock * (8 + 6 * Math.cos(x * 0.083) * Math.sin(z * 0.08));
    const clearing = clamp(Math.max(Math.abs(x - 3) - 21, Math.abs(z + 25) - 39) / 22);
    const grade = Math.min(
      clearing,
      clamp((siteDistance(x, z) - 16) / 32),
      clamp((distance(rivers, x, z) - 14) / 50),
    );
    heights[j * width + i] = wet(x, z) ? -1 : Math.max(0, relief) * grade;
  }
// Limit grade at shores and beside level foundations. Keep submerged samples intact.
for (const step of [1, -1]) {
  for (let k = step === 1 ? 0 : heights.length - 1; k >= 0 && k < heights.length; k += step) {
    const previous = heights[k - step] ?? Infinity,
      row = heights[k - width * step] ?? Infinity;
    heights[k] = Math.min(heights[k], Math.max(0, Math.min(previous, row)) + 1.1);
  }
}
export function terrain(x, z) {
  const u = clamp((x + 576) / 1152) * (width - 1),
    v = clamp((z + 384) / 768) * (rows - 1),
    i = Math.min(width - 2, Math.floor(u)),
    j = Math.min(rows - 2, Math.floor(v)),
    a = u - i,
    b = v - j;
  const k = j * width + i;
  if (a + b <= 1) return heights[k] * (1 - a - b) + heights[k + 1] * a + heights[k + width] * b;
  return heights[k + width + 1] * (a + b - 1) + heights[k + 1] * (1 - b) + heights[k + width] * (1 - a);
}
const lookout = sites.find((site) => site.kind === "watchtower");
export const floorAt = (x, z) =>
  onDeck(lookout, x, z) ? DECK_Y : z > 400 ? 0 : onBridge(x, z) ? 0.16 : onFishingPier(x,z) ? FISHER_PIER.height : terrain(x, z);

export function createObstacles() {
  const cells = new Map();
  const key = (i, j) => i * 1000 + j;
  function add(x, z, w, d) {
    const box = { x, z, w: w / 2 + 0.38, d: d / 2 + 0.38 };
    for (let i = Math.floor((x - box.w) / 8); i <= Math.floor((x + box.w) / 8); i++)
      for (let j = Math.floor((z - box.d) / 8); j <= Math.floor((z + box.d) / 8); j++) {
        const id = key(i, j);
        if (!cells.has(id)) cells.set(id, []);
        cells.get(id).push(box);
      }
  }
  function contains(x, z) {
    return (
      cells
        .get(key(Math.floor(x / 8), Math.floor(z / 8)))
        ?.some((b) => Math.abs(x - b.x) < b.w && Math.abs(z - b.z) < b.d) ?? false
    );
  }
  return { add, contains };
}
