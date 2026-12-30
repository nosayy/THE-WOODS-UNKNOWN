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


## Illustration tracing — coordinate review

- [world-map-geography.json](./world-map-geography.json) records approximate pixel control points and a uniform-scale conversion from the supplied image into world-space proposal coordinates.
- The illustration has a landscape aspect ratio. At 600 m map width, its illustrated depth is approximately 335.6 m. Do not stretch it to fill 600 m depth; the remaining world bounds need an explicit design decision.
- Important finding: the traced illustration positions for Shadow Cave, Lumen Facility and Watchtower differ substantially from their current Three.js story anchors. The illustration is not currently a coordinate-accurate minimap of the playable scene.
- No story structures were moved. No terrain geometry was changed. The geography file is a design proposal only.

## Next implementation gate

Before terrain work, approve one of two directions: (A) treat the illustration as target geography and plan a controlled relocation/migration of existing story structures, or (B) retain current gameplay anchors and treat the illustration as a visual reference only. The team must not silently mix the two coordinate systems.

## Current Three.js references

- `BufferGeometry` is the appropriate low-level mesh representation for authored terrain vertex/index data.
- `InstancedMesh` is intended for repeated objects sharing geometry and material, reducing draw calls.
- `WebGLRenderer.info` exposes render-call and triangle statistics that can support profiling.
- `setAnimationLoop()` is the recommended animation-loop entry point for renderer compatibility.

References: [BufferGeometry](https://threejs.org/docs/pages/BufferGeometry.html), [InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html), [WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer.html).


## Direction A — illustration-authoritative migration

The illustration is now the target geography. Existing runtime locations are legacy placements and will be moved in a staged migration. The printed scale bar indicates about 0.7317 m per pixel; the framed image is roughly 1,052 m × 629 m, so the former 600 × 600 m assumption must not be used without resolving this discrepancy.

See [WORLD-MIGRATION-PLAN.md](./WORLD-MIGRATION-PLAN.md) for the audited runtime clusters, staged migration gates, checkpoint/CO-OP compatibility rules and acceptance tests. The plan is intentionally not a runtime implementation: no current structures, terrain, collision or save positions have been changed.


## Tracing pass — roads, water and crossings

The first reference-image tracing pass now records approximate pixel/world control points for the main west-to-outpost road, the outpost-to-fisher route, the Darkwood trail, the Rocky Barrens trail, Silent Lake's outflow, the southern lake connector, all three lake outlines and three bridge centers. These remain hand-traced planning geometry, not final walkable paths or collision.

Implementation guidance checked against current official Three.js documentation:
- Use typed-array-backed indexed `BufferGeometry` for static terrain and traced mesh output; compute and maintain bounds when positions change: [BufferGeometry](https://threejs.org/docs/pages/BufferGeometry.html).
- Use `InstancedMesh` for repeated tree/rock variants sharing geometry/material to reduce draw calls; update instance matrices and bounds correctly: [InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html).
- Keep static transforms stable and avoid resizing rendered geometry buffers; Three.js recommends preallocated typed arrays for updates: [How to update things](https://threejs.org/manual/pages/how-to-update-things.html).

Mobile constraint: preserve the existing Android-first renderer budget. Build terrain and scenery in bounded chunks; do not generate one huge monolithic mesh or spawn every decorative object as a separate draw call. Bridge collision, water traversal and navigation remain explicit gameplay data, not inferred from painted lines.
