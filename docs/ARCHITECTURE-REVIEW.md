# THE WOODS UNKNOWN — test architectural overhaul
Isolated from production, based on main 6c4bec0 (root predator V4). No save schema, interaction IDs, terrain, collision definitions, entity AI or camera controls changed. This is a review branch, not a deployment.

## Editable procedural assets
- Podhorie story cabin: original 5.2 × 4.8 m interior, 3.2 m walls, two 1.12 m × 2.15/2.08 m door leaves; log exterior, layered pitched shingles, stone foundation, recessed boarded windows, beams, chimney, wall/door/floor PBR.
- Standard 6.8 × 6 m single-room shelters, 2.9 m wall height and 3 m original open aperture: Podhorie quarters (half timber and plaster), workshop (dark timber and metal), provisions (masonry and timber); Fisher's Camp (gray horizontal wood and rusted roof), Boat Repair (vertical weathered wood / metal), Forest Service (timber and shingles), Ranger (log cabin, slate). Their original furniture/collision footprints and interaction IDs remain. Windows are sealed blind recesses, not new escape routes.
- Watchtower: 6 × 6 m deck at 12.225 m; ladder and rail collision retained; new pitched canopy, timber bracing, metal straps and decking. Existing ladder mechanic is for player; no new predator ladder AI.
- LUMEN surface building: 18 × 10 m, 5 m walls, 2.8 m original portal; ribbed facade, recessed windows, chimney stacks, canopy and corrosion. Underground bunker/lab about 34 × 8.7 m, 3.8 m tall, 5.55 × 2.82 m gate; concrete panels, steel ribs, floor channels and PBR lab equipment. Original access logic and circuit puzzles unchanged.
- Shadow Cave and Mine Cavern: same 11.5 m entrance vaults and pre-existing traversable centre; irregular masonry arch / roots, heavy wooden mine brace, bolts and supports. Sealed cave437 and cave895 still retain their blocked rubble end; no invented playable interiors.
- Intro camp: original 5.7 × 7.7 m open awning and closed 2.85 × 2.95 m tent, PBR canvas and timber. Original radio, notebook, camping stations and obstacles retained.
- Material maps: deterministic generated 256px tileable base colour, tangent normal and roughness. Shared materials, geometry and per-building instancing. Mobile uses lower polygon skewed solid planks/roof panels, angular stones, 6-sided logs, near shingle relief and portal-aware interior culling. Backing roof and silhouette always remain. Props remain visible before approaching the aperture. No external asset purchases.
- Terrain, roads, bridges and pier not redesigned: these are infrastructure and retain prior gameplay.

## Verification
- 300 automated tests.
- Browser campaign: reconstructed whole 1,149 m route, 32 interactions, restored save/checkpoints, checked 146,722 cells and roof ridge alignment.
- Normal player movement traversed all eight timber building entrances and exited them; original left story approach is blocked, alternate route remains valid.
- Comparative browser harness checks exact existing collider records and sampled closed/open 0.5 m occupancy grids, plus predator navigation paths. New doors retain original clearance and are wider than fitted predator (1.10755 m max width in prior V4 fit, 1.12 m narrowest original door leaf).
- Mobile profile benchmark on 640 × 360 Chromium software WebGL: existing 35-view budgets 60,000 triangles and 140 draw calls. This is not a physical POCO FPS or internet CO-OP guarantee.
- Photos are actual Three.js scene renders, with temporary examination lighting in harness only (no production change).
- Reproduction: node --test; tools/check-architecture.py with local three@0.182, Chromium, previous checkout and output directory; tools/check-valley.py --interiors, --mobile, --campaign-only. Use predator-test.html in page route for separate predator variant, no live saves.
