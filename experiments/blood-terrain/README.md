# Blood terrain experiment — not a release

Build 22.8 remains the JavaScript production build. This branch is an opt-in spike: run the game as usual with `?blood=1`; the actual `valley.js` distance kernel uses a 4,296-byte Wasm module compiled from Blood 0.0.29. The world, rendering, save and multiplayer formats are unchanged. Without the query flag no Wasm is requested. Failure to load or execute it falls back to original JavaScript. The adapter owns only static map arrays with positive segment lengths.

## Rebuild

Read the installed release's `share/skill/SKILL.md`; use Blood 0.0.29 (#60aab0c7), Clang 19 and wasm-ld 19. Official release SHA256 was verified before unpacking. From this directory:

```sh
blood check
blood test
blood lint
blood build probe --target wasm32-unknown-unknown --emit cdylib -o terrain.wasm
node benchmark.mjs
```

Wasm SHA-256: `f8cc44407da65dd481704b2c84de3d5f31f62d7806bf0108c9e9fc35abe16791`.

## Results

* Full Node suite: 636/636. Exact parity for all 222,145 terrain lattice points across six actual game APIs: terrain, wet, blocked, floorAt, trailDistance, shoreDistance (1,332,870 comparisons). Missing-Wasm fallback exercised. Scientific limits: this checks the map lattice, not all possible continuous inputs.
* Blood check/test/lint/build succeeded. Wasm ABI uses f64 and no imported functions.
* Node/V8 CPU experiment on x86_64 cloud environment: median over 8 alternating imports JS 117.57 ms, Blood 131.59 ms; 80,000 combined terrain-related queries (10 alternating rounds) JS 62.17 ms, Blood 70.61 ms. The latter is 13.6% slower, not faster. These are CPU measurements, not real Android FPS.
* Decision: keep this spike isolated; do not merge. A future useful experiment should batch larger operations per Wasm call and compare with optimized JS, isolating FFI overhead and measuring on the real device before any release decision.
* Actual Chromium mobile-layout game boot: default JS starts with zero terrain.wasm requests; opt-in Blood starts gameplay with 3,703,757 successful kernel calls and no page errors. This is a cloud-browser functional test, not a physical POCO benchmark.
