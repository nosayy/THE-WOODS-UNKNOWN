# 22.6 — sharp native raster experiment

Dávid's POCO screenshots in 22.5 EDGE: 87.85–110.06 FPS, P95 14.5–19.6 ms, at .96 drawing-buffer DPR. He explicitly rejected the blurred visuals. Stop using EDGE for his test; do not change unrelated art.

The opt-in `?debug=perf&stages=1&aa=sharp` path uses no MSAA and no full-frame filter. On mobile High it starts at 1.25 DPR (roughly 69% more real drawing-buffer pixels than .96), backs down to 1.15 then .96 only if required, and can rise to 1.44 and 1.6 with sustained headroom. It tolerates isolated mild spikes while still detecting repeated 22.5+ ms tails. Existing proven vegetation/weather/reflection budget is preserved across steps; no new geometry, lighting, fog, control or gameplay changes. The standard link retains its existing default until on-device evidence supports changing it.

Test acceptance: real browser framebuffer sizes, AA0 with no EDGE pass, no GL errors, identical scenic detail settings; all Node tests. POCO frame pacing and subjective sharpness still require physical confirmation.

Verified: 625/625 Node tests, import-map/static entry checks, actual software WebGL 800×450 → 736×413 → 614×345 framebuffer at 640×360 CSS viewport; AA0, no EDGE, zero GL/page errors. Paired forest images visually retain greater fine detail at the higher resolution. Title/game/pause/export/resume/return smoke passed. Software renderer FPS is not representative of POCO.
