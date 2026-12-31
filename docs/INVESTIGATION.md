# THE WOODS UNKNOWN — optional investigation

## Optional case file — 4 independent traces

Independent investigation does not change the required route or the six-record battery reward. Four physical papers use existing contextual interactions: staff roster in Podhorie quarters, identity tag in the cave, exit log in LUMEN, and handwritten tower register on the actual upper deck. The paper marks a location, not a waypoint over the main objective. The archive offers site-level hints. Records may be collected in any order; the LUMEN one respects the lab-access milestone.

The full dossier is frozen when the final radio vote completes, before the outcome event. Different choices still determine the ending; a complete dossier adds a distinct corroborated final trace, while an incomplete dossier preserves uncertainty. Two additional archive records unlock after the ending: the selected radio transcript and verified/preliminary search protocol. Late discoveries do not rewrite a previously sent answer.

Optional record pickups use existing shared host-authoritative events and the old evidence snapshot schema. The host checks real position, current floor (including the tower), room, chapter, life status and duplicate collection. The original archive reward stays unchanged. New records restore visually from local checkpoints or shared snapshots. A guest's prior optional clues cannot override the host's session snapshot.

## Debug and regression

In solo game with `?debug=entity`, open DEBUG and tap **Pátranie: ďalšia stopa**, close panel, then tap **PREČÍTAŤ STOPU** and close the journal. Repeat four times. **Pátranie: záverečná voľba** becomes usable with the completed dossier. This stages only the debug location and necessary permission to inspect the lab; it does not collect clues, choose an ending or write a normal save. Choose at the radio yourself, then open Pausa → Archív dôkazov.

Verification on mobile Chromium:
- Existing campaign: 32 interactions, 1,149 m of movement, eight original records, all four original story cues; optional investigation entirely skipped.
- Optional route: 36 interactions, 1,175 m of movement, twelve evidence records; both solo choices with completed dossier, restore between choices, two additional archive records and unchanged battery reward.
- Local two-context relay: both players collected records; far, duplicate and locked lab requests rejected; mixed answer/silence vote yielded same filed discord ending on both contexts.
- 35 standard mobile views passed existing 60k triangles / 140 draw-call limits. A 7.5m draw radius for tiny notes prevents expensive distant submissions. All four notes were first ray hits from their real approach, with rendered screenshot inspection.
- Debug touch scenario: all four clues manually collected, final choice manually submitted and two post-ending entries visible in archive.
- Real handset FPS and direct Internet NAT traversal are not claimed.

Commands with local Playwright, Three.js and Chromium:
`python tools/check-valley.py THREE CHROMIUM --campaign-only`
`python tools/check-valley.py THREE CHROMIUM --campaign-only --investigation`
`python tools/check-valley.py THREE CHROMIUM --mobile`
`python tools/check-valley.py THREE CHROMIUM --investigation-debug`
`python tools/check-investigation-coop.py THREE CHROMIUM .`
