# THE WOODS: UNKNOWN — World Map

## Approved visual reference

The approved geographic and visual reference is [world-map.svg](./world-map.svg), which displays the original supplied illustration [1798619439514.png](./1798619439514.png) without redrawing it. Keep both files together; the SVG references the PNG by a relative filename.

The illustration identifies Northern Ridges, Silent Lake, Valley Outpost, Shadow Cave, Rocky Barrens, Mine Cavern, LUMEN Facility, Watchtower, Darkwood, Fisher's Camp and Twin Lakes. Its legend also identifies settlements, the watchtower, LUMEN facility, caves, bridges, trails and river.

## Current direction: build a new world from scratch

The illustration is the target geography. The previous idea of relocating the old scene objects into the illustrated locations is cancelled.

The old terrain, paths, vegetation layout and spatial composition are not the base for the new world. Do not move legacy objects to the proposed coordinates in the tracing files. The new terrain, water, routes, bridges, region boundaries, settlement footprints, location exteriors, collision and navigation must be authored as a new world.

Existing gameplay systems may be reused only after review. Their old world coordinates, colliders, trigger volumes, spawn points, navigation data and scene geometry are not automatically reusable.

## Planning files

- [NEW-WORLD-BUILD-PLAN.md](./NEW-WORLD-BUILD-PLAN.md) is the active production plan for the greenfield rebuild.
- [world-map-geography.json](./world-map-geography.json) contains provisional image traces. These are design measurements only, not approved runtime coordinates.
- [terrain-spec.json](./terrain-spec.json) is legacy planning guidance and must be reviewed against the new build plan before implementation.
- [WORLD-MIGRATION-PLAN.md](./WORLD-MIGRATION-PLAN.md) is archived historical audit material, not an implementation instruction.
- [world-location-registry.json](./world-location-registry.json) is a record of old runtime placements and must not be used as the new location layout.

## Coordinate and terrain requirements

Before generating the new terrain, verify the original image's scale-bar endpoints and playable frame at pixel level. Establish the pixel-to-world transform and world bounds from that verification; do not treat the current provisional estimates as final.

The new world should be data-driven. Region shapes, elevation design, water boundaries, road/trail centerlines, bridge locations and landmark footprints must share one reviewed layout dataset. Rendered terrain, player ground sampling, collision and AI navigation must agree on the same terrain definition.

Build a new terrain module in parallel with the legacy scene. Start with a low-cost greybox of the complete map silhouette and major routes. Do not replace the live scene until the new foundation is traversable and validated.

## Android-first implementation principles

- Build terrain in bounded deterministic chunks with consistent shared edge heights.
- Use explicit collision for bridges, roads, cave entrances and building approaches.
- Keep water traversal rules separate from decorative water meshes.
- Use instancing for repeated vegetation/rocks when assets share geometry and material.
- Add LOD, culling and streaming based on measured device performance.
- Validate draw calls, triangles, memory and frame pacing on physical Android hardware; do not claim device validation from desktop/browser tests.

## Current status

No new world terrain or gameplay scene has been implemented yet. Existing runtime world objects have not been relocated. Current geography JSON and registry files remain provisional planning/audit data.
