# Interior atmosphere and environmental storytelling

## Implemented
- Seven optional location-specific, readable observations on existing workbenches in the outlying huts and three Podhorie annexes; opening/closing them does not collect the starting notebook, grant campaign milestones, change saves, or consume inventory. The ranger radio and forest-service CRT really switch on (18 s bounded local presentation), produce short original nonmusical electrical interference, and reveal local notes through a second interaction. The CRT has animated scanlines/static; no external video feed.
- Missing-patrol posters, torn papers, scattered tags, a broken stool/boards within the old solid workbench footprint, old scratches and fresh scratches on the actual approached-side wall. A fresh mark appears only after the visible real creature approaches that wall; it is local visual atmosphere, not a new hostile AI move or persistent damage state. Optional notes are likewise rereadable; the campaign investigation system can track separate evidence.
- Hanging lamps move gently with the wind/rain. They replace rather than duplicate the old static hut lamps. No dynamic point lights added to the mobile renderer.
- One cracked real planar mirror in the quarters; 96×128 texture / no MSAA on mobile, maximum ~3 Hz refresh and only within 3 m in the room. Its virtual camera renders existing local architectural batches, decoration and nearby real characters; other valley objects are temporarily culled and restored in finally. Devices without the float render extension fall back to a dull metal/glass surface.
- Deterministic 140 s weather cycle: gradual ramps, 96 rain lines on mobile and 208 on desktop. Rain seen across open entrances but clipped beneath nearby roof footprints; no underground rain. Original air hiss and irregular roof droplets generated once as loopable PCM, no music and no external samples.
- 16 acoustic profiles: outdoor, two story cabin rooms, seven different hut uses, canvas camp shelter, surface facility, cave, bunker, lab, archive. A conservative three-tap delay send applies to the actual dry world/recorded foley bus; mobile avoids long convolution. Roof cutoff, reflection time, wet gain, rain bed and occasional existing recorded wood groans vary by materials and are subject to the existing global volume/ambience duck/limiter.

## Research and technical approach
- Frictional's description of exploration, environment and fear of the unknown: https://updates.frictionalgames.com/info — atmosphere and readable clues instead of repeated arbitrary threats.
- Three.js Reflector addon: https://threejs.org/docs/pages/Reflector.html — actual planar camera, constrained render target and cadence.
- Three.js BufferGeometry: https://threejs.org/docs/pages/BufferGeometry.html — merge static props and dynamic rain line buffers, near-room culling.
- Web Audio standard: https://www.w3.org/TR/webaudio/ — one dry bus with a parallel reflection send and smoothed gain/frequency controls; no feedback, no downloaded impulse responses.

## Verified
- Node regression suite: 307 tests pass.
- Existing standard mobile view suite: 35 views retain ≤60,000 triangles and ≤140 draw calls (at dry startup). Physical Android FPS not measured.
- tools/check-interior-atmosphere.py: all seven optional interactions reachable from an actual non-blocked point, opening/closing leaves campaign/evidence state identical, two-stage radio/TV activation, different rain roof gain, fresh damage visibility condition, and actual 640×360 Chromium render of quarters mirror, radio and CRT (no page errors).
- No collision shapes, world save schema, existing storyline IDs, or existing player/monster passability changed by this block. Only visual/audio local state is added. Real physical phone audio balance and sustained FPS remain manual validation.

## DEEP-10 role dressing refinement

Seven small huts retain their existing layouts, shelter collision shapes, clue/supply IDs and interactive furniture. Their wooden/plaster lining and stocked left-hand shelves now use different worn role palettes and purpose-specific silhouettes: marine paint, cork floats and line bundles for the fishers; spare plank sections at boat repair; green service lining and upright forestry files; warm ranger timber and field records; cream plaster and folded linen in quarters; dark workshop lining and parts trays; dry brown boards and stacked provisions. All props remain on the existing solid shelves or table; the right side is kept free for existing clue paper, CRT or radio. These are visual dressing only, not loot or gameplay gates.

No new material types, lights, textures, standalone draw batches or collision records are introduced. Static dressing instance counts fall from 173→157 (fishers), 177→159 (boat repair), 155→145 (forest service), 153→137 (ranger), 163→139 (quarters), 173→157 (workshop), 164→152 (provisions). The dedicated paired-view checker `tools/check-hut-role-visual.py THREE CHROMIUM BASELINE OUT` captures identical real-scene viewpoints with no extra lighting and compares renderer calls, triangles and 0.25 m collision samples. Room visual identity is not proof of physical Android performance.
