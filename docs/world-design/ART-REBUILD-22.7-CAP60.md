# 22.7 — 60 FPS high-quality target

Dávid's actual 22.6 report after 84.67 s: session 89.86 FPS, P95 19 ms, 27/7608 intervals over 33 ms, maximum 220.1 ms; latest 600-frame CPU P95 6.2 ms, submit P95 4.6 ms. Adaptive resolution ended .96×. The WebGL GPU timer is unavailable on the physical browser (supported=false), so no GPU-only timing is inferred. User explicitly prefers 60 FPS at maximum practical detail rather than sacrificing image quality for 120 FPS.

## Implementation
Opt-in debug URL `?debug=perf&stages=1&aa=sharp&fps=60`. One gameplay animation loop follows real rAF timestamps and skips redundant callbacks on 120 Hz panels. 60/120 Hz simulated refreshes are evenly spaced; 90 Hz uses bounded 11/22 ms cadence instead of reducing to 45. No catch-up frame burst. Pause, title and recovery remain unchanged. No MSAA/EDGE blur; High starts at 1.25× with full High foliage and weather, reflection budget conservatively held at 1. After 12 s of sustained near-60 cadence it may probe 1.44 and then 1.6; repeated slow tails downshift and wait 30 s before probing again. After overload it first reduces expensive rain/reflection sampling, and only at deepest rescue lowers vegetation budget. Default links remain unchanged pending physical testing.

## Verification
632 Node tests, including precise simulated 60/90/120 Hz callback pacing and adaptive fallback/recovery. Real WebGL game verified a presented frame, a skipped 120 Hz callback, and a second presented frame; full foliage/weather High at 1.25×, no EDGE, AA0, no GL/page errors. Physical POCO steadiness/clarity is still to be measured; software WebGL frame rates do not establish device performance.
Real browser title/game/pause/export/resume/return smoke also passed with CAP60.
