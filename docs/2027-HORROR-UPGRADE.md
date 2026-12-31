# THE WOODS UNKNOWN — playable horror upgrade
User authorization 31 Dec 2026: merge approved architecture, progressively implement proposed updates, tune predator and its animations, continue independently, report only major decisions or verified completion. No changes to existing saves by force; Android-first, no paid services/deletion, no copied assets. Goal: mobile horror closer to atmospheric investigation and intelligent threat, not a Slenderman clone.

## Verification and release policy
Small coherent play-ready blocks, isolated branches for independent work, review and integrate only real implemented mechanics. Host authority for shared state, save compatibility and fallbacks. Run `node --test`, actual browser scenario(s), campaign, mobile budget, CO-OP relay, predator animation/attack test. Record any unmet feature by name, never mark conceptual/stub items complete. Physical POCO and true internet CO-OP require user devices. Authorised main fast-forward for verified changes, rollback by new revert if necessary, never reset saved state. Do not silently deploy unverified changes.

## Scope checklist (25 ideas plus preceding requests)
- [x] Architecture: 18 locations, real render review, case 9489760 approved and main fast-forwarded.
- [x] 1. Boarded windows: physical sight gaps in the workshop and main cabin, wall collision remains solid.
- [x] 2. Cellar and attic: bounded walkable shelter interiors, reached via human-only level transitions at the hatch/ladder (not continuous vertical physics).
- [x] 3. Fuses and electricity: workshop drawer fuse and task light; previous LUMEN emergency circuit preserved.
- [x] 4. Mirror: one mobile-capped real planar reflection, fallback for unsupported GPU.
- [x] 5. Old TV and tape players: switchable CRT and radio inspection with original interference, existing physical field recording preserved.
- [x] 6. Fresh claw marks and changing evidence: local marks triggered by the actual creature near a wall, not persistent damage.
- [x] 7. Secret note under physical hinged floorboard; note reveals cellar hatch.
- [x] 8. Safe rooms and finite supplies: one battery and medkit, persistent shared one-time flags.
- [x] 9. Audible offscreen predator; spatialized distance/occlusion and original mimic.
- [x] 10. Window/doorway stalking: bounded memory-driven checks around the story cabin, not omniscient sightings.
- [x] 11. Light and door response, including closed door protection, physical window collision.
- [x] 12. Original locally synthesized mimic; no impersonated real person.
- [x] 13. Last-known searches and bounded investigation.
- [x] 14. Den/territory, retreat and re-entry planning; nonblocking den art.
- [x] 15. Fair withdrawal/recovery; continuous movement rather than teleport.
- [x] 16. Early/facility/transmission milestones adjust search and mimic timing, not damage.
- [x] 17. Sliding workshop storage cart, physical swept collision, rear exit prerequisite, no trapping.
- [x] 18. Co-op transfer batteries/medicine: bounded host-authoritative transaction, reconnect handling within the session; not durable across full device reload.
- [x] 19. One player distracts, second solves: target selection, actual sounds, stone distraction, and quick radio coordination.
- [x] 20. Walkie-talkies: six actual synchronized tactical messages and radio cue, not microphone voice chat.
- [x] 21. Simultaneous mechanisms: optional LUMEN two-player auxiliary relay, existing solo campaign route remains available.
- [x] 22. Alternative paths: rear workshop door and front barricade prerequisite, no closure of only exit.
- [x] 23. Optional missing researcher investigation: four independent physical records.
- [x] 24. Choice-based endings and dossier corroboration, no random effect.
- [x] 25. Two archive records unlocked after ending.
- [x] Environmental storytelling: seven optional records, local claw marks, lamps, weather, room-specific echo and creaks; extra cellar/attic sound profiles.
- [x] New 51-bone predator in production entry, 14 authored animations mapped/previewable; Death is available in the viewer only because the campaign has no creature-kill mechanic. Existing model remains a load fallback.
- [x] Final integrated browser campaign, touch/relay regression and mobile render budgets.
- [ ] Main/Pages release verification.
- [ ] Physical POCO and true internet two-phone CO-OP (manual device validation).

Implementation refs: docs/INTERACTIVE-INTERIORS.md, docs/INTERIOR-ATMOSPHERE.md, docs/PREDATOR-INTEGRATION.md, docs/INVESTIGATION.md, docs/COOP-SUPPORT.md. The checklist names the implemented behavior, not an assertion that every possible variant or physical device has been verified. No forced save resets.

## Integrated acceptance evidence (31 Dec 2026)
- 363/363 Node tests, no failures. JavaScript syntax checked.
- Actual mobile Chromium campaign with four independent clues: 36 interactions, 1,175 m on foot, 12 evidence records, all four original story cues, both radio choices.
- 35/35 standard dry mobile views pass 60k triangles / 140 draw calls; highest triangle count 57,596 (village), highest draw-call count 140 (cave). Monster-visible combat adds the 49,300-triangle skinned model; sustained real-device FPS is not claimed.
- Actual 640×360 workshop/cellar/attic and atmosphere integration passes: furniture, physical escape, window sightlines, both shelters, checkpoint state, seven optional notes, audio/roof variation and mirror. Shelters use previously established separate-level transition mechanism.
- Actual predator browser regression: 14/14 clips animate, 14 combat/nav scenarios, frame-accurate contacts, live debug presets, original fallback and save isolation; no browser errors.
- Old 6c4bec0 checkpoint restored, saved and reloaded at the same coordinates with notebook, health and torch state intact.
- Two independent Chromium contexts with local relay: full supply/escrow/reconnect, synchronized player movement, flashlight, crouch, stones, cabin puzzle, hidden player, pressure plates, locked attack target, both players downed/revived, shared LUMEN dual switch, vote/ending and reconnect. 19 checkpoints passed; an initial test timed out under CPU contention and the diagnostic rerun passed all stages. Real Internet NAT and two Android devices still need a user-side test.

## Design references consulted
- [Creative Assembly creative lead Alistair Hope's interview on unpredictability](https://www.gamedeveloper.com/design/fear-in-unpredictability-i-alien-isolation-i-s-brand-of-survival-horror): meaningful uncertainty, but give players enough audible/visual information to decide when to move. Apply to sensory evidence and withdrawal, not copied behavior.
- [Frictional Games, Amnesia: The Bunker 1.1 release notes](https://frictionalgames.com/2023-06-amnesia-the-bunker-updated-1-1/): door clipping and safe-room protection are real production failure modes. Check them with visible predator and physical traversal.
- [Three.js responsive rendering](https://threejs.org/manual/pages/responsive.html) and [WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer): resolution cost is quadratic. Keep manual quality presets, adjust only automatic mobile resolution on sustained load; retain deterministic collision and silhouette.
- [Three.js InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html): coalesce geometry/materials and bound instance groups for culling.
