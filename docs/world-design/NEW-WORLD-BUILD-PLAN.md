# New world build plan — THE WOODS: UNKNOWN
> Runtime update — [Valley implementation and audit](VALLEY-AUDIT.md). The following text preserves the original design brief and pre-integration status.


**Status:** Greenfield world rebuild approved as the active direction.
**Authority:** The supplied Valley of Smrčina illustration is the geographic and visual reference.
**Runtime status at the time of this plan:** Pre-integration greenfield rebuild. The live Valley now supersedes the standalone previews; this historical plan preserves approved design decisions, not the current release checklist.

## 1. Decision: rebuild, do not migrate

The previous migration approach is superseded. The old terrain, paths, vegetation placement and spatial arrangement are not a foundation for the new map. Do not spend implementation time moving those objects into positions derived from the illustration.

The supplied PNG `1798619439514.png` remains the authoritative target reference and must be retained. Its traced coordinates are provisional design measurements only; they must not be treated as final runtime coordinates until the map frame and scale are verified.

## 2. What is new and what may be reused

### Build new
- Complete terrain and landscape silhouette, including mountain ranges, ridges, cliffs, valley floor and lowlands.
- Lakes, river/streams, shorelines, waterfalls where supported by the final design, and water boundaries.
- Main roads, trails, bridges, crossings and their walkable collision.
- Forest composition, vegetation distribution, rocks, debris and environmental dressing.
- Settlement footprints, building placement, exterior spaces and transitions between regions.
- New terrain collision, navigation surfaces, environmental audio zones and region boundaries.
- World streaming/chunk layout and mobile performance budgets.

### Reuse only after review
- Player/controller and camera systems.
- Interaction framework, inventory, evidence/notes, objectives and story-state logic.
- Puzzle logic and narrative content, where still suitable for the new geography.
- Enemy/AI behavior and spawn logic, after new navigation and encounter spaces exist.
- Save system and CO-OP session/replication logic, after their spatial data contracts are reviewed.

Reusing a gameplay system does not mean reusing its old world coordinates, colliders, trigger volumes, spawn points or visual assets.

## 3. New world production stages

### Stage A — reference and world layout
1. Inspect the supplied PNG `1798619439514.png` at full resolution.
2. Verify the printed scale bar endpoints and the actual playable map frame directly from the PNG.
3. Establish a clean pixel-to-world coordinate transform and world bounds.
4. Define region polygons and landmark footprints: Northern Ridges, Silent Lake, Valley Outpost, Rocky Barrens, Shadow Cave, Mine Cavern, LUMEN Facility, Watchtower, Darkwood, Fisher's Camp and Twin Lakes.
5. Trace road, trail, river, shoreline and bridge centerlines as design data.
6. Review sightlines, travel distances, elevation transitions and playable routes before implementation.

**Exit criteria:** one internally consistent, reviewed world-layout dataset. No runtime scene changes in this stage.

### Stage B — terrain greybox from scratch
1. Create a new terrain-generation module, separate from the legacy terrain implementation.
2. Generate a new height field from region/elevation design data.
3. Build terrain in bounded chunks with deterministic shared edge samples.
4. Add broad mountain/valley silhouettes and major slopes first.
5. Create water surfaces and shore boundaries from the same world-layout dataset.
6. Add temporary simple geometry for roads, bridges and location footprints.

**Exit criteria:** the full map silhouette and all major routes are traversable in a basic greybox. Visual polish is not a gate.

### Stage C — world traversal and collision
1. Establish one authoritative ground-height query used by player grounding and relevant gameplay systems.
2. Build terrain collision to match the rendered terrain.
3. Add explicit collision and walkable surfaces for bridges, roads, cave entrances and building approaches.
4. Define water traversal rules and prevent decorative water from being mistaken for walkable ground.
5. Add navigation regions and connectivity checks for AI.
6. Add safe player spawn and recovery points only after routes and collision are valid.

**Exit criteria:** no major gaps, floating props, mismatched ground/collision, disconnected required routes or unsafe spawn locations.

### Stage D — locations and gameplay spaces
Build each location as a new spatial composition. Do not move the old scene cluster wholesale.

Suggested order:
1. Valley Outpost and its approach roads.
2. Silent Lake shoreline and nearby cabin/settlement space.
3. Rocky Barrens, Shadow Cave and Mine Cavern.
4. LUMEN Facility and its exterior approach.
5. Watchtower and northern/eastern trails.
6. Darkwood.
7. Fisher's Camp and Twin Lakes.
8. Remaining bridges, optional routes and connective spaces.

For each location, design its footprint, elevation, approach, sightlines, encounter space, interaction space and navigation before adding detailed assets.

**Exit criteria:** each location reads clearly from the map, connects to the route network and supports its intended gameplay.

### Stage E — integrate existing game systems
Integrate one reviewed system at a time into the new world:
- Player start, respawn and checkpoints.
- Interactions, pickups, evidence and objective triggers.
- Puzzle mechanisms and state persistence.
- Enemy spawn/navigation/encounter zones.
- Audio and environmental triggers.
- Save/load and CO-OP host/guest spatial synchronization.

Keep story flags, inventory and puzzle progress independent of world coordinates wherever possible. Add an explicit save compatibility strategy; never restore a legacy coordinate blindly into the new map.

**Exit criteria:** gameplay state survives save/load and CO-OP reconnect without depending on obsolete world positions.

### Stage F — visual production and optimization
1. Replace greybox location footprints with final environment assets.
2. Add materials, lighting, fog, weather and environmental storytelling.
3. Add vegetation and repeated props with instancing where appropriate.
4. Use LOD, culling and chunk streaming based on measured Android performance.
5. Profile draw calls, triangles, memory, frame pacing and thermal behavior on real Android hardware.
6. Keep desktop/browser checks separate from physical-device verification.

**Exit criteria:** the new world meets the agreed visual target and Android performance budget without falsely claiming unperformed device tests.

## 4. Architecture rules

- Keep new world generation isolated from legacy terrain code until the new greybox is accepted.
- Store geography in data, not scattered hard-coded positions.
- Use stable IDs for regions, landmarks, routes, bridges, spawn points and gameplay spaces.
- Keep render geometry, collision, ground sampling and AI navigation aligned to the same authoritative world data.
- Use deterministic generation so clients and save restoration agree on the world.
- Chunk boundaries must share identical edge heights and compatible collision.
- Do not use a single global offset to adapt legacy content.
- Do not delete legacy gameplay systems until their replacements are integrated and verified.
- Do not call a stage complete without the listed checks.

## 5. Immediate next tasks

1. Reinspect the authoritative PNG and verify scale/frame measurements.
2. Replace provisional trace data with a reviewed region-and-route layout dataset.
3. Define world bounds and a chunk strategy from the verified map extent.
4. Audit the current terrain module and renderer interfaces to plan a clean parallel implementation.
5. Build only a new terrain greybox; leave the legacy playable scene untouched until the new foundation is validated.

## 6. Superseded documents

WORLD-MIGRATION-PLAN.md and world-location-registry.json are historical audit material only. They describe old runtime placements and risks discovered during inspection. They are not instructions to relocate old world objects and must not be used as the new world's layout specification.
