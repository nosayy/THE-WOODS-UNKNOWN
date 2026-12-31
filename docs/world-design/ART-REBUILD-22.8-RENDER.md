# 22.8 — remove real renderer cost, without resolution or art reductions

## Evidence
22.7 CAP60 physical POCO: 59.36 average FPS over 71.06 s, P95 21.5 ms, 33/4218 intervals >33 ms, peak 212 draw calls, 119064 triangles; DPR ended .96×. The phone's WebGL timing extension is unsupported, so no direct GPU-time claim. 22.7 cap/quality governor and all art/detail budgets are unchanged.

Baseline actual WebGL render-list audit on High found 143 draw calls at spawn, 139 at forest, 182 at cabin and 84 at LUMEN; the cabin's unbatched static prop group alone accounted for 27–31 visible draws, and the LUMEN group accounted for 62 in the lab view.

## Scope
- Mobile shader fast path: keep the original light count, intensities, ranges, BRDF, tone mapping, torch softening, fog and textures. Skip inactive local lamps and fragments outside their positive cutoff before normalization/attenuation. Skip zero-contribution point/spot BRDF calls. Directional lighting and desktop shader path unchanged. Pinned Three r182 shader anchors are checked atomically; unknown revisions fall back unmodified.
- Merge explicitly selected opaque same-material static cabin and LUMEN pieces in their local parent/pivot coordinates. Preserve UVs, normals, transformed vertices, material identity, and shadow/render flags. The cabin doors, moving bunker door, radio, powered indicators, evidence/collision/network identities remain unchanged. No general scene-wide mesh merge.
- No new resolution trick, quality reduction, controls, content, chapter, or Android package. CAP60 remains the comparison link.

Primary references: [Three.js r182 lighting implementation](https://github.com/mrdoob/three.js/tree/r182/src/renderers/shaders/ShaderChunk), [Android game GPU optimization](https://developer.android.com/games/optimize/optimization-tips), [Arm/Tencent mobile renderer whitepaper](https://developer.arm.com/-/media/developer/Graphics%20and%20Multimedia/Tencent%20Whitepapers/Tencent%20Mobile%20Renderer%20White%20Paper.pdf).

## Verified
- Synthetic actual WebGL shader A/B: exact image equality (0 channel error); in a scene representative of five fixed point slots plus torch fill and two spotlight slots, 262144 baseline BRDF calls vs 18575 contributing calls (92.91% fewer); this is a measured shader-work count on the test scene, NOT GPU timings or POCO FPS.
- Separate game shader A/B before static batching: camp, forest, cabin, mine, LUMEN; four pixel-identical and camp one channel difference of 1 in one pixel. Draw and triangle counts identical.
- 634 Node tests passed.
- Combined lighting/batching actual WebGL A/B across eight camera poses: spawn 143→123 draws, woods 139→119, cabin exterior 160→140, inside 182→165, open door 146→126, LUMEN 84→74, mine 48→47, camp 118 unchanged. Total 1020→912 draws (10.59% fewer). Highest per-channel mean absolute difference under .00024 / 255, five scenes identical or one LSB; remaining differences were isolated raster-edge pixels. Cabin door remained visually open in both.
- CAP60 actual browser title/game/pause/export/resume/return smoke passed; 126 draw calls versus 146 in analogous 22.7 software smoke with the same 113528 triangles. No physical FPS claim until the user next plays.
