# 22.5 — optional spatial edge AA experiment

## POCO evidence (22.4, December 31)
At 0.96 DPR and AA4 the user's screenshots showed 74.57–89.04 FPS, P95 18.2–20.4 ms. AA0 screenshots showed 84.06–112.75 FPS, P95 9.7–20.1 ms, including a cave at 84.06 FPS / 20.1 ms. These are different views, not a controlled benchmark; hardware GPU timing remained unavailable. Aliasing is visibly stronger without MSAA.

## Change
`?debug=perf&stages=1&aa=edge` enables an optional single-sample, contrast-adaptive spatial filter on final display pixels. The single GPU texture copy and one full-screen draw do not change simulation, scene lighting, vegetation geometry, fog, material color, controls, or the HTML HUD; the shader preserves flat image regions. The effect cannot restore detail under a pixel or guarantee temporal stability. Normal links remain MSAA; `aa=off` remains a true unfiltered comparison.

This approach uses the pinned Three.js WebGLRenderer framebuffer-copy API (https://threejs.org/docs/pages/WebGLRenderer.html) instead of changing the scene tone mapping or adding a multisampled render target. Tile-based mobile GPU bandwidth overhead is unknown until real-device testing. Do not select the default until visual quality and frame pacing are confirmed on-device.

## Verification
- 622 Node regression tests passed.
- Real SwiftShader synthetic diagonal: 438 softened pixels; zero changed flat pixels; resize and GL error checks passed.
- Paired same-frame gameplay camp, forest and mine captures: per-channel mean absolute difference below 2.7/255, no shader/page/GL errors.
- Real browser title/game/pause/export/resume/return with EDGE enabled passed; counters confirmed AA0 with actual edge-pass frames.
- Physical POCO head-to-head confirmation pending.
