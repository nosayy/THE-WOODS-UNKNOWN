# THE WOODS: UNKNOWN — World Map

## Approved visual reference

The approved map is [world-map.svg](./world-map.svg). It is an SVG wrapper that displays the original supplied PNG, [1798619439514.png](./1798619439514.png), without redrawing or altering the illustration. Keep both files together in this directory; the SVG references the PNG by a relative filename.

The map illustration labels these areas and landmarks:

- Northern Ridges
- Silent Lake
- Valley Outpost
- Shadow Cave
- Rocky Barrens
- Mine Cavern
- Lumen Facility
- Watchtower
- Darkwood
- Fisher's Camp
- Twin Lakes

The illustrated legend identifies settlements, the watchtower, Lumen facility, caves, bridges, trails and river.

## Implementation status

This is an approved visual reference and world-layout concept, not a playable or coordinate-accurate game level. Do not infer Three.js world coordinates or move existing gameplay objects directly from the image. Any implementation must first establish a deliberate world-coordinate plan and verify the current story locations, collision areas, routes, terrain scale and sightlines against the source code.

The former JSON-driven preview renderer was removed because its input file and output workflow belonged to the discarded draft map.

## Coordinate baseline and terrain specification

- [world-map-data.json](./world-map-data.json) is the structured coordinate baseline for the 600 × 600 m world (1 Three.js unit = 1 m).
- [terrain-spec.json](./terrain-spec.json) records the intended terrain architecture and Android constraints. It is guidance only; it has not changed the live terrain.
- Existing story anchors are locked pending a deliberate map review: cabin (0, -37), cave (-24.4, -34.2), Lumen facility (-61, -34.2), signal tower (0, -85), and co-op gate (0, -60).
- The cave's inner chamber is separately recorded at (-39.4, -34.2).
- Six map regions, a lake, two stream route placeholders, one main road and four side paths are recorded as design elements. Their final geographic control points still require tracing/review against the approved illustration.

## Three.js implementation principles

The terrain implementation is planned around indexed `THREE.BufferGeometry` meshes with a shared sampled height field. Water, road, clearing, structure-foundation and cliff masks must influence both the rendered surface and collision sampling so players do not walk through mismatched terrain. Repeated vegetation/rocks should use instancing where assets share geometry/materials; distant props should use LOD. Chunk size, vertex density, shadow settings and streaming thresholds must be selected through Android profiling, not guessed.

Do not modify `src/world-terrain.js` or existing structure positions until the route/region control points and masks have been validated.
