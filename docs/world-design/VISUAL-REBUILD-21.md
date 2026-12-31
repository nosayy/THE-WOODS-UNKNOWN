# THE WOODS: UNKNOWN — art rebuild 21.0

## Direction and limits
The 20.0 physical POCO X7 Pro report showed 116.77–120.06 FPS at 1.6× with 51–76 draw calls and 38–63k submitted triangles. The player rejected the low-poly look despite the performance. Treat this as a visual-quality problem, not an FPS optimization victory. Chapter 1 story, collisions, multiplayer rules, existing predator and touch controls are locked. Separate mobile control study after visual review. No store package.

## Reference analysis (original design, not copied assets)
- [Remedy: Northlight / Alan Wake 2](https://www.remedygames.com/article/how-northlight-makes-alan-wake-2-shine) — depth separation, flashlight material response, authored natural detail and shadows. 
- [Sons of the Forest official game gallery](https://store.steampowered.com/app/1326470/Sons_Of_The_Forest/) — varied organic trunks, vegetation and irregular natural geometry, depth rather than flat crossed silhouettes.
- [Resident Evil Village official gallery](https://store.steampowered.com/app/1196590/Resident_Evil_Village/) and [Silent Hill 2 official game gallery](https://store.steampowered.com/app/2124490/SILENT_HILL_2/) — weathered constructed surfaces, deliberate silhouette, natural materials and wet ground with restrained reflections.
- [Three.js shadows](https://threejs.org/manual/pages/shadows.html), [Unreal mobile performance guidance](https://dev.epicgames.com/documentation/en-us/unreal-engine/performance-guidelines-for-mobile-devices-in-unreal-engine) — bounded shadow and reflection budgets, instanced and simplified assets, no desktop-only effects required.
- [Poly Haven CC0](https://polyhaven.com/license) — actual source assets, local provenance manifests. No competitor game assets are shipped.

## Source changes
- Replace High forest silhouettes with curated source meshes, trunk bark and real foliage alpha atlas. High source-specific LOD distances and angular culling; low/balanced retain original fallback. Preserve tree coordinates, collision radii, random sequence.
- Replace outdoor geometric stones and cave portal relief with source scans and compact LODs. Retain all gameplay collision/terrain coordinates.
- Two physical ground texture scans with color, normal, roughness and AO; correct tile scale, wetness and trail blend. Avoid the old speckled derivative normal.
- Rebuild camp canopy/tents, wood/metal/concrete construction, fences, roof/floor/interior details. Replace field props with nine licensed scanned/authored local models. Worn physical world signs. LUMEN, bunker, cabins, mine and research spaces use consistent differentiated visual materials.
- Water: dielectric Fresnel film with muddy edge, real local projected scene reflection at 256×144, throttled <=5 Hz, High only. Preserve wetness weather and crossing mechanics.
- High: one shadow source at a time (torch OR moon), 1024², prefiltered CC0 HDR environment for local material response, no HDR photo substitution. Ground receives only; source tree pools own near-only caster policy.
- Renderer diagnostic counters now include optional pass submissions.

## Acceptance
Compare identical real game cameras at 1.6×, flashlight on/off, and all graphics tiers across spawn, camp, forest, structures, cave/mine, facility, tower and wet river. Actual runtime asset readiness is required; absence of a loaded asset is not an art pass. No claim of AAA parity based on tests alone. Physical POCO and second Android CO-OP must still be verified, including a 10-minute dense-forest/water route, 60 FPS target and frame-time stability. No change to controls in this block.

## 21.0 integrated browser evidence
- 569 Node tests passed; all JavaScript syntax checked, static predator QA page synchronized.
- Real 1,102.5m automated survival story route completed at final choice (12 evidence records, zero page errors), and full two-browser CO-OP relay regression completed including inventory, doors, puzzles, injury/revive, synchronized ending and reconnect. This is not a two-Android internet NAT test.
- 21 profile/camera render cases (7 per tier) with no Three.js errors; observed Low peak 69,602 triangles/151 calls; Balanced 83,142 triangles/154 calls. This is higher than 20.0 due to actual new assets.
- Fully loaded High 1.6× map capture at 9 representative poses (including rain, puddle, river, mine, facility) after final palette correction: peak 200,060 submitted triangles / 243 calls at different camera poses; source forest and understory confirmed loaded. These counts include the shadow/reflector passes under the debug counter. No browser errors. Separate 14 torch-on/off comparison validated mutually exclusive torch and moon shadow paths.
- High foliage + undergrowth source materials, and the original grip with a sourced muted ochre flashlight, retain existing gameplay and inputs. 
- Keep the art target honest: this is a substantial source-asset rebuild, not a declaration of AAA equivalence. Physical FPS and subjective visual review are open.
- Final water/qualitative regression: 27/27 captures, zero errors; base peak 91,175 tris/132 calls on this fixture, independent 256×144 reflection probe at most 11,052 triangles/12 calls; dry and reduced-motion return verified.
