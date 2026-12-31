# Structural art redesign

Original source-authored visual assets, no external models or texture files. The existing collision and story contracts are unchanged. The new geometry/material units are separate from the interactive pickup props, audio, predator, or weather systems.

- Timber, decking, painted wood, plaster, cast concrete, oxidized steel, roofing, canvas and linen use deterministic grain/height-derived PBR albedo, normal, cavity AO and roughness. Shared ORM channels reduce map uploads; physical UV projection retains metric scale on instanced structural pieces. Large timber/boards/canvas use 512px tiles, other architecture uses 256px.
- Camp: sewn and sagging rain cover, reinforced tent panels, camp lantern cage, rounded fabric and luggage. Village and building role interiors retain actual plans, with open shelves, staggered floorboards, shutters, gutters, cloth, padded beds, contact shading and support framing.
- Cave and mine: continuous original geology at the same portal clearances, stratified mineral wall and floor PBR, damp patches, supports and rails. Shadow cave/mine retain existing traversal and sealed caves stay sealed.
- Bunker/LUMEN: continuous vault support, flanged pipes, cable trays, panel louvers, floor rails, fixtures, pod skids; two visual fluorescent tubes share batched geometry and are bound to the existing five-light facility state. No additional light sources or new mechanics.
- Far microdetails are distance-culled before they cost subpixel draws. Exterior and underground geometry are gated by existing tunnel-floor classification with a wide overlap between the main cave and bunker; main meshes do not depend on collision visibility. Repeated merged meshes deduplicate equal UV/normal/position vertices. Materials and shape caches are shared across repeated instances.

## Reproducible verification

`node --test $(find src -name '*.test.js')`; `python tools/check-valley.py THREE CHROMIUM --mobile --return-signal-views`; `python tools/check-architecture.py THREE CHROMIUM BASELINE OUTPUT`; `python tools/check-valley.py THREE CHROMIUM --campaign-only --investigation`.

Measured structural candidate before reducing subpixel pipe-flange tessellation: 40 dry mobile viewpoints at 640×360. Baseline max 57,596 triangles / 139 calls vs candidate 57,294 / 137. Village 57,596 / 137 to 54,804 / 137; shadow cave mouth 42,208 / 42 to 37,256 / 44; mine mouth 54,018 / 42 to 47,978 / 43. This is a local software-rendered Chromium comparison, not device FPS or GPU allocation proof. Integration with the other art passes requires a separate complete scene-budget check.
