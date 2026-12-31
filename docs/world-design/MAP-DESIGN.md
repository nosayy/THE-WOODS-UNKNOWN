# THE WOODS: UNKNOWN — World Map
> Runtime update — [Valley implementation and audit](VALLEY-AUDIT.md). The following text preserves the original design brief and pre-integration status.


## Authoritative reference

[1798619439514.png](../../assets/maps/1798619439514.png) is the primary, authoritative world map supplied for this project. It must remain in the repository and guide the complete new world layout. Do not replace it with a redraw, substitute map, or legacy runtime coordinates.

The illustration identifies Northern Ridges, Silent Lake, Valley Outpost, Shadow Cave, Rocky Barrens, Mine Cavern, LUMEN Facility, Watchtower, Darkwood, Fisher's Camp and Twin Lakes. Its legend identifies settlements, the watchtower, LUMEN facility, caves, bridges, trails and river.

## Current direction: build a new world from scratch

The illustration is the target geography. The previous idea of relocating old scene objects into illustrated locations is cancelled.

The old terrain, paths, vegetation layout and spatial composition are not the base for the new world. Do not move legacy objects to positions derived from the illustration. New terrain, water, routes, bridges, region boundaries, settlement footprints, location exteriors, collision and navigation must be authored as a new world.

Existing gameplay systems may be reused only after review. Their old world coordinates, colliders, trigger volumes, spawn points, navigation data and scene geometry are not automatically reusable.

## Current runtime and archived foundation

- [NEW-WORLD-BUILD-PLAN.md](./NEW-WORLD-BUILD-PLAN.md) records the approved original production plan.
- `src/world/map-projection.js` supplies live coordinate projection. Geographic calibration and playable-frame assumptions are documented in [VALLEY-AUDIT.md](VALLEY-AUDIT.md).
- `src/world/map-layout.js` supplies the traced map data used by the current world.
- The standalone map/terrain preview and generic greybox heightfield foundations were succeeded by the integrated world. Their source remains in Git history; the live terrain and walkability queries are in `src/world/valley.js`, with rendering in `src/world/valley-scene.js`.

## Coordinate and terrain requirements

Before using projected positions as final runtime coordinates, verify the original PNG's scale-bar endpoints and playable frame at pixel level. The first-pass map-layout traces are deliberately stored in source-image pixels so they can be corrected without changing the coordinate transform. Establish the pixel-to-world transform and world bounds from that verification; do not treat provisional estimates or hand-traced outlines as final.

The new world should be data-driven. Region shapes, elevation design, water boundaries, road/trail centerlines, bridge locations and landmark footprints must share one reviewed layout dataset. Rendered terrain, player ground sampling, collision and AI navigation must agree on the same terrain definition.

The original design required validating a complete low-cost greybox before integration. The live world now supersedes that isolated preview; additional changes must continue to preserve traversability and shared rendering/collision data.

## Android-first implementation principles

- Build terrain in bounded deterministic chunks with consistent shared edge heights.
- Use explicit collision for bridges, roads, cave entrances and building approaches.
- Keep water traversal rules separate from decorative water meshes.
- Use instancing for repeated vegetation/rocks when assets share geometry and material.
- Add LOD, culling and streaming based on measured device performance.
- Validate draw calls, triangles, memory and frame pacing on physical Android hardware; do not claim device validation from desktop/browser tests.

## Current status

The supplied PNG remains the authoritative world map. The current playable world uses the map-derived layout and has an implemented chapter, paths, water, structures and collision; see the Valley audit and subsequent implementation records. The exploratory previews are retired, not live entrypoints.
