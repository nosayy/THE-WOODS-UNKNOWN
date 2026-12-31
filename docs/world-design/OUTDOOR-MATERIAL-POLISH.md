# Outdoor material polish (TW-023)

## Actual scene review

Captured the previous playable build `f0ed5c9` in Chromium/SwiftShader at
640 × 360 using the 35 standard mobile views, with the original gameplay camera,
flashlight and fog. Visually inspected the whole contact sheet. The clearest
outdoor weaknesses were that the main path and intact forest loam had the same
blurred ground image, and the bridge/fishing pier had a uniform, almost new
wood finish. There is no need to change the map or add decorative geometry/labels
for either issue.

## Implemented pass

- Ground material: original seamless two-layer soil/litter and compacted gravel
  maps, generated from periodic noise, jittered leaf/stone shapes, local moss,
  damp patches and packed height. Trail blend follows the existing path and
  fishing pier approach distances on the original terrain vertices. A small
  texture-scale edge blend avoids a painted boundary. Shore blend preserves the
  original dark tint while slightly reducing roughness. No change to ground
  heights, paths, water, collision, scenery placement or LOD topology.
- Bridge and pier timber: shared single-sample, weathered grain relief, splits,
  silvered wear and deterministic per-member variation. UV axis derives from the
  actual local face dimensions; the pier boards are correctly perpendicular to
  its direction of travel although their 3D orientation differs from the bridge
  boards. Existing board/rail thickness, gaps and colliders untouched.
- Both materials pack linear relief in the alpha channel of the same sRGB
  colour texture and use screen-space derivatives for modest normal relief. They
  use standard mipmaps and no extra render pass, mesh, point light, shadow or
  overlay. Ground layer weights use two normalized bytes per terrain vertex.
  The old duplicate soil canvas, obsolete grain generator and unused 9.6 KB
  grain crop were retired; the original Poly Haven source credit is preserved.

## Verification

- Unit regression: periodic deterministic generated maps, distinct gravel/wood/
  forest colour and normal-height distributions, soft bounded material weights,
  original terrain triangulation. Full Node suite: 363/363 passed. JavaScript
  syntax checks and `tools/sync-predator-test.py --check` passed.
- `python tools/check-valley.py THREE CHROMIUM --mobile --screenshots OUT`:
  paired actual gameplay images before/after, all 35 mobile view budgets passed.
  Initial real-time capture differed by up to one rain-particle draw, so the
  diagnostic now fixes the test-only weather clock to a dry time for repeatable
  comparison. Re-ran both versions with the same harness: **all 35 result rows
  identical**, including triangle and draw-call counts and torch intensities.
  Peak 57,596 triangles, peak 140 draw calls. See [visual comparison](OUTDOOR-MATERIAL-COMPARISON.jpg).
- `python tools/check-architecture.py THREE CHROMIUM BASE OUT`: 37 additional
  scene views on each version, identical collider records, closed/open 0.5 m
  occupancy grids and tested entity navigation paths; all 37 triangle counts
  identical. This higher-resolution architecture photo mode is a separate
  visual/navigation audit, not the standard mobile budget test.

Physical POCO/tablet FPS, thermal load and subjective night-scene visibility
remain unverified. Close foreground branch/dithered silhouettes and a broader
location-specific art pass were noted but intentionally left alone here to
preserve the existing forest LOD and avoid scope creep.
