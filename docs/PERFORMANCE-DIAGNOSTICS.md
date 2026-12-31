# Performance profiling and physical Android release gate

Open the game with `?debug=perf`; no developer console is required. The opt-in HUD shows FPS, rolling p95 frame time, draw calls, triangles and render scale. Pause the actual game and select **VÝKON · KOPÍROVAŤ REPORT** to copy a small local JSON report. If the browser denies clipboard access, a read-only text field presents the same selectable report. The regular game has neither a profiling buffer nor an extra control. No automatic telemetry, personal identifiers, raw GPU model strings, coordinates, room codes, or network uploads are collected. A report remains local until the player deliberately copies/shares it.

## Definitions

- **Frame interval / FPS:** start-to-start monotonic elapsed milliseconds between consecutive completed active gameplay frames. Pausing, title screen, background visibility, orientation prompts and interruptions break the interval. The first active frame after an interruption measures its JS work but never includes the paused gap. Genuine active long frame stalls remain in the session.
- **Rolling p95:** nearest-rank 95th percentile of the latest at most 600 intervals. Average FPS is interval count divided by their summed elapsed time; FPS is not the inverse of JS render duration. A separate bounded 600-sample ring stores main-thread JS work, including rendering calls, but it does not measure asynchronous GPU time.
- **Session p95:** bounded half-millisecond histogram (0.5–1,000 ms plus overflow) preserves long-session distribution without retaining unbounded raw frames. This is an upper-bucket estimate. If the p95 is above 1,000 ms, the report returns a null session p95 and `sessionP95AboveMs=1000`. Lifetime maximum, total active interval duration, frame counts and intervals over about 33.3 ms are retained.
- **Draw calls/triangles:** one Three.js renderer.info reset before the top-level active render, including its nested reflector passes, then one read of the final aggregated counters. **Geometries/textures** count renderer-tracked objects (not their memory sizes). Report first/most recent/peak values. These are not total VRAM bytes.
- **JS heap:** Chromium's optional non-standard `performance.memory.usedJSHeapSize`, sampled at roughly one second, expressed in MiB. Null means unavailable, not zero. GC, browser implementation and process isolation affect this estimate.
- **Renderer evidence:** obvious SwiftShader/software names are classified as software; other disclosed names are only hardware-unverified, and generic/unsupported names are unknown. Raw names are never exported. Browser automation and a touch/viewport profile do not establish that the run was on a physical Android device.
- The report shows the title's current version and most recent active viewport/render scale. It resets on document reload. Do not compare unlike render settings, locations or hardware.

## Local verification

```sh
node --test src/core/performance-profiler.test.js
python tools/check-adaptive.py THREE CHROMIUM
python tools/check-performance-profiler.py THREE CHROMIUM 5
```

The real-browser regression uses the actual title-to-game navigation, pause/copy and return action, the real WebGL animation loop, and software SwiftShader on a mobile viewport. It checks that paused reports do not gain gameplay frames, that the next active segment resumes sampling, that the buffer remains bounded, and that repeated identical camp launches have a consistent geometry/texture working set. Clipboard denial is deliberately injected to exercise manual copy. Software FPS/heap are recorded as diagnostics, not used as physical performance targets.

## Physical-device gate (not performed by browser automation)

On POCO X7 Pro and the reference Lenovo tablet, use the same release build, real Android browser/app, landscape profile and selected quality. Capture reports after early camp warm-up, a 30–60 minute traversal of terrain, interiors, combat, and CO-OP, and after repeated pause/return cycles. Record handheld frame-rate experience and optional OS-level GPU memory/temperature separately if available. Compare first/latest/peak renderer resource counts with like-for-like locations and conditions, and rolling/session p95 with quality and device settings. Browser reports alone do not measure heat, battery drain, total GPU memory, or establish that a run came from physical hardware. Keep debug sampling disabled for the final ordinary gameplay comparison.
