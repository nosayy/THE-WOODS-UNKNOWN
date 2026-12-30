# World migration plan — illustration-authoritative geography

**Status:** Direction A selected. Planning/audit only; runtime coordinates have not yet changed.

## 1. Coordinate authority

The supplied “MAP ÚDOLIA SMRČINY” illustration is the target geography. Existing runtime positions are legacy placement and must be migrated to it. The printed 0–150 m scale bar spans approximately 205 image pixels (about 0.7317 m/pixel). The framed map area is approximately 1,052 m east–west by 629 m north–south. This contradicts the earlier 600 × 600 m assumption. The PNG frame and scale bar must be verified before locking bounds. Preserve uniform scale; north is toward negative Three.js Z and east toward positive X.

## 2. Target geography visible on the illustration

- Northern Ridges / Severné vrchy — northern mountain boundary.
- Silent Lake / Jazero Ticha — western lake and connected stream.
- Valley Outpost / Osada Podhorie — central settlement and road junction.
- Shadow Cave / Jaskyňa tieňov — western rocky-barrens cave.
- Rocky Barrens / Kamenné rokliny — western rocky region.
- Mine Cavern / Banská jaskyňa — south-western mine entrance.
- LUMEN Facility / Laboratórium LUMEN — north-central/eastern facility.
- Watchtower / Strážna veža — north-eastern lookout.
- Darkwood / Temný hvozd — eastern dense forest.
- Fisher's Camp / Rybárska osada — south-central/eastern settlement.
- Twin Lakes / Dolné jazerá — two southern lakes.
- Main road/trails, side trails, bridges, river/streams.

Current JSON points are approximate visual centers, not surveyed gameplay coordinates. Review pixel anchors and trace region polygons, road/bridge centerlines and water shapes before runtime migration.

## 3. Existing runtime clusters to migrate

Audit of `src/main.js` found:

| Cluster | Current position | Target |
|---|---|---|
| Cabin, interior, doors, radio, shelves, lights, nearby key and cabin record | cabin root (0, -37); nearby items around x=1–2, z=-36 | Settlement building on Silent Lake's east/south-east shore; confirm exact symbol anchor |
| Shadow Cave, chamber, gate, wheel, crystal, record and cave props | entrance (-24.4, -34.2); chamber (-39.4, -34.2); gate (-34.8, -34.2) | Shadow Cave in Rocky Barrens |
| Bunker/LUMEN interior, keycard, documents, power console, terminal and lights | center (-61, -34.2), extending west to x≈-77.8 | LUMEN Facility landmark |
| Signal mast, receiver and beacon light | mast (0, -85); receiver (1.65, 0, -83.8) | Watchtower |
| CO-OP gate and floor plates | gate z=-60; plates around z=-55 | Not named on illustration; preserve gameplay role and choose an intentional transition/checkpoint location |
| Starting notebook and field recorder | notebook (2.35, -26.5); recorder (4.65, -31.4) | Opening trail / Valley Outpost approach, according to final start-flow |
| Main trail and side trails | around x=0, z=-27 and z=-76 | Replace with illustrated roads/trails and bridge crossings |
| Procedural trees, rocks, grass, logs, entity spawn/navigation | across current small forest | Regenerate from region masks; align navigation and collision |

This is a cluster-level audit, not a complete mesh list. Also migrate interaction targets, colliders, entity spawn/waypoints, pickups, audio zones, safe spots, checkpoint restore positions and saved dynamic pickup coordinates.

## 4. Controlled migration gates

### Gate 0 — lock the map coordinate system
1. Verify original PNG dimensions, framed playable rectangle and printed scale bar.
2. Decide whether the entire illustrated frame is playable and exclude decorative border/legend.
3. Lock pixel-to-world transform, north orientation, origin and bounds.
4. Record each landmark with pixel anchor, world coordinate, confidence and source note.
5. No runtime edits before this gate passes.

### Gate 1 — complete location registry
- Stable IDs for every landmark, road junction, bridge, cave entrance, building, water crossing and story interaction.
- Separate visual landmarks from interactable locations.
- Map current runtime IDs to target IDs.
- Confirm opening spawn, notebook/recorder sequence and the CO-OP gate's gameplay purpose.

### Gate 2 — data-driven transforms
- Create one world-layout module as the source of target transforms.
- Refactor each structure into a parent `THREE.Group` with its local geometry preserved.
- Move parent groups, not every child mesh individually.
- Place separately-created lights, pickups, evidence and colliders relative to the same registry.
- Avoid a bulk coordinate replacement in `main.js`.

### Gate 3 — migrate gameplay with each location
For every cluster, update together: visual root/children; colliders; interaction target/radius; pickups/evidence; AI navigation; terrain height/grounding; audio zones; CO-OP authority/replication; checkpoint serialization/restore. A visual-only move is not complete.

### Gate 4 — terrain and world shell
- Replace the 180 m terrain patch and `WORLD_LIMIT: 78` only after bounds are approved.
- Generate regions, road/bridge masks, water, cliffs and clearings from the same layout data.
- Keep render terrain, player grounding, entity navigation and collision height sampling consistent.
- Use deterministic chunks with shared edge heights; use instancing/LOD only after profiling.
- Protect roads, bridges, settlement footprints, cave entrances and LUMEN from foliage/rocks.
- Add walkable bridge geometry and collision; water visuals alone must not imply a traversable crossing.

### Gate 5 — checkpoint and CO-OP compatibility
- Add a save-schema migration; old saves must not restore players or pickups at legacy coordinates.
- Preserve story flags, inventory, evidence, decisions and door/puzzle state.
- For arbitrary old player positions, restore at a safe nearest valid spawn/return point, not via a blind offset.
- Ensure host and guest use the same coordinate registry.
- Test old-save migration, new-save round-trip, host/guest join, reconnect and shared story state.

### Gate 6 — verification
- Automated: unique IDs, map bounds, transform round-trip, no orphaned interaction/collider IDs, valid route points, route connectivity and save migration.
- Run existing tests and CI syntax checks.
- Browser: walk routes, enter/exit interiors, test interactions, bridges/water and entity pathing.
- Physical Android: landscape frame pacing, memory, thermal behavior, touch controls and CO-OP.
- Do not mark Android/network checks complete until physically tested.

## 5. First playable migration order

1. Confirm transform and safe starting location.
2. Move cabin and story items to the illustrated lakeside settlement.
3. Move the full Shadow Cave puzzle/record/chamber cluster to Rocky Barrens.
4. Move bunker/LUMEN cluster to the illustrated facility.
5. Move signal mast/receiver to Watchtower.
6. Rebuild connecting road/trail and bridge network.
7. Place CO-OP gate according to verified gameplay role.
8. Regenerate procedural vegetation/rocks around protected footprints.
9. Expand world bounds and navigation after locations are locked.

This preserves the existing story sequence, not the old physical layout.

## 6. Blockers and implementation boundary

- 600 × 600 m conflicts with the printed scale and landscape frame.
- Current terrain is only 180 m and `WORLD_LIMIT` is 78: this is a major world-shell migration.
- Geometry, colliders and interactions are separately positioned; moving only visible objects breaks gameplay.
- Checkpoints and CO-OP snapshots may contain legacy positions.
- CO-OP gate has no explicit named destination on the map.

This file and `world-map-geography.json` are planning artifacts only. No runtime terrain, structure, collision, save or navigation code has been changed. Implementation starts after Gate 0 and Gate 1 are reviewed.


## Tracing pass 2 — migration registry

Added `world-location-registry.json` as the first cross-reference between existing runtime clusters and target map landmarks. It records the current player start, cabin, cave, LUMEN facility, signal mast/receiver, co-op gate, story pickups, entity spawn role and route segments.

Important code-audit findings:
- The cabin is a parent group at (0, -37), so its interior geometry is already local and can be moved as a cluster; its separately placed light, key and record must be moved too.
- Cave and bunker meshes are children of groups but many child meshes use absolute world coordinates. Their parent groups cannot simply be translated: first convert child coordinates to local offsets, then move the cluster.
- The signal mast is grouped, but the receiver and beacon light are separate scene objects.
- Player start is currently the camera at (0, 1.68, 11); the entity spawn is selected from a runtime candidate list. Both need new safe locations after terrain/navigation exist.
- The CO-OP gate is a separate scene cluster around z=-60 and has no direct named equivalent on the illustration. Its gameplay purpose must be preserved while selecting a new junction.

The registry is deliberately marked draft. No runtime positions have been changed. Next work is to finish the location and region trace, verify the scale bar/pixel anchors, then prepare the first location-group refactor. Do not start bulk relocation before those checks.
