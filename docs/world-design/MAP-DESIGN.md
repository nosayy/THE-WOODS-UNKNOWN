# THE WOODS: UNKNOWN — World Map
> Runtime update — [Valley implementation and audit](VALLEY-AUDIT.md). The following text preserves the original design brief and pre-integration status.


## Authoritative reference

[1798619439514.png](./1798619439514.png) is the primary, authoritative world map supplied for this project. It must remain in the repository and guide the complete new world layout. Do not replace it with a redraw, substitute map, or legacy runtime coordinates.

The illustration identifies Northern Ridges, Silent Lake, Valley Outpost, Shadow Cave, Rocky Barrens, Mine Cavern, LUMEN Facility, Watchtower, Darkwood, Fisher's Camp and Twin Lakes. Its legend identifies settlements, the watchtower, LUMEN facility, caves, bridges, trails and river.

## Current direction: build a new world from scratch

The illustration is the target geography. The previous idea of relocating old scene objects into illustrated locations is cancelled.

The old terrain, paths, vegetation layout and spatial composition are not the base for the new world. Do not move legacy objects to positions derived from the illustration. New terrain, water, routes, bridges, region boundaries, settlement footprints, location exteriors, collision and navigation must be authored as a new world.

Existing gameplay systems may be reused only after review. Their old world coordinates, colliders, trigger volumes, spawn points, navigation data and scene geometry are not automatically reusable.

## Active implementation

- [NEW-WORLD-BUILD-PLAN.md](./NEW-WORLD-BUILD-PLAN.md) is the active production plan.
- `src/world-v2/map-projection.js` is an isolated coordinate projection foundation. Its calibration remains provisional pending exact pixel measurement of the scale bar and playable frame.
- `src/world-v2/map-layout.js` contains a first-pass trace of landmark anchors, broad region boundaries, water outlines, route centerlines and bridge anchors in source-image pixels. These traces are design data, not final runtime placements.
- `src/world-v2/map-terrain.js` turns selected map-pixel landmarks into a first-pass elevation greybox: a northern mountain backbone, rocky uplands, a lower valley corridor and gentle Darkwood relief. Heights are design estimates, not measured elevations.
- `src/world-v2/terrain-chunks.js` builds indexed Three.js terrain chunk geometry with world-space height samples and matching edge normals. It is an isolated foundation, not yet connected to the playable scene.

## Coordinate and terrain requirements

Before using projected positions as final runtime coordinates, verify the original PNG's scale-bar endpoints and playable frame at pixel level. The first-pass map-layout traces are deliberately stored in source-image pixels so they can be corrected without changing the coordinate transform. Establish the pixel-to-world transform and world bounds from that verification; do not treat provisional estimates or hand-traced outlines as final.

The new world should be data-driven. Region shapes, elevation design, water boundaries, road/trail centerlines, bridge locations and landmark footprints must share one reviewed layout dataset. Rendered terrain, player ground sampling, collision and AI navigation must agree on the same terrain definition.

Build the new terrain module in parallel with the legacy scene. Start with a low-cost greybox of the complete map silhouette and major routes. Do not replace the live scene until the new foundation is traversable and validated.

## Android-first implementation principles

- Build terrain in bounded deterministic chunks with consistent shared edge heights.
- Use explicit collision for bridges, roads, cave entrances and building approaches.
- Keep water traversal rules separate from decorative water meshes.
- Use instancing for repeated vegetation/rocks when assets share geometry and material.
- Add LOD, culling and streaming based on measured device performance.
- Validate draw calls, triangles, memory and frame pacing on physical Android hardware; do not claim device validation from desktop/browser tests.

## Current status

The supplied PNG remains the authoritative world map. New chunk geometry, projection utilities, first-pass pixel-traced map layout data and a provisional map-derived elevation profile exist in isolation. The elevation profile is a greybox estimate, not final terrain. No new playable world terrain or gameplay scene has been implemented yet, and existing runtime world objects have not been relocated.
