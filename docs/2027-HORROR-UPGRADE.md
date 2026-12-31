# THE WOODS UNKNOWN — playable horror upgrade
User authorization 31 Dec 2026: merge approved architecture, progressively implement proposed updates, tune predator and its animations, continue independently, report only major decisions or verified completion. No changes to existing saves by force; Android-first, no paid services/deletion, no copied assets. Goal: mobile horror closer to atmospheric investigation and intelligent threat, not a Slenderman clone.

## Verification and release policy
Small coherent play-ready blocks, isolated branches for independent work, review and integrate only real implemented mechanics. Host authority for shared state, save compatibility and fallbacks. Run `node --test`, actual browser scenario(s), campaign, mobile budget, CO-OP relay, predator animation/attack test. Record any unmet feature by name, never mark conceptual/stub items complete. Physical POCO and true internet CO-OP require user devices. Authorised main fast-forward for verified changes, rollback by new revert if necessary, never reset saved state. Do not silently deploy unverified changes.

## Scope checklist (25 ideas plus preceding requests)
- [x] Architecture: 18 locations, real render review, case 9489760 approved and main fast-forwarded.
- [ ] 1. Boarded windows with controlled sight gaps; natural viewing without enemy spawning inside.
- [ ] 2. Pivnice, povaly and hidden rooms: safe existing navigation and access.
- [ ] 3. Fuses and electricity: real power state and feedback.
- [ ] 4. Mirrors and unsettling reflections: mobile-safe, no fake 3D giant per-frame cost.
- [ ] 5. Old TV and tape players: contextual interactions and spatial audio.
- [ ] 6. Fresh claw marks and changing evidence, not arbitrary chase frequency.
- [ ] 7. Secret notes under floorboards.
- [ ] 8. Safe rooms with finite supplies.
- [ ] 9. Audible offscreen predator, spatial direction.
- [ ] 10. Window/doorway stalking without clipping.
- [ ] 11. Light and door response, including closed door protection.
- [ ] 12. Original non-impersonating unsettling voice mimic or warning.
- [ ] 13. Last-known searches and bounded investigation.
- [ ] 14. Den/territory, retreat and re-entry planning.
- [ ] 15. Unpredictable but fair withdrawal/recovery; no teleport.
- [ ] 16. Story-driven behavior escalation.
- [ ] 17. Furniture movement/barricades with real collision and escape.
- [ ] 18. Co-op transfer batteries/medicine idempotently.
- [ ] 19. One player distracts, second solves: enemy targets correct player.
- [ ] 20. Walkie-talkies between players: real safe communication.
- [ ] 21. Simultaneous mechanisms, solo alternative.
- [ ] 22. Alternative paths, no softlock.
- [ ] 23. Optional missing researcher investigation.
- [ ] 24. Choice-based endings, no random effect.
- [ ] 25. Unlock further records after ending.
- [ ] Environmental storytelling, varied room acoustics, roof weather, swinging lights, creaks, hidden objects.
- [ ] All useful new predator V4 clips and original cues integrated with authority state/timing; collision, attack cadence and animation visibility verified.
- [ ] End-to-end actual game and real touch/relay regression, stable mobile budget, live build verification.

## Design references consulted
- [Creative Assembly creative lead Alistair Hope's interview on unpredictability](https://www.gamedeveloper.com/design/fear-in-unpredictability-i-alien-isolation-i-s-brand-of-survival-horror): meaningful uncertainty, but give players enough audible/visual information to decide when to move. Apply to sensory evidence and withdrawal, not copied behavior.
- [Frictional Games, Amnesia: The Bunker 1.1 release notes](https://frictionalgames.com/2023-06-amnesia-the-bunker-updated-1-1/): door clipping and safe-room protection are real production failure modes. Check them with visible predator and physical traversal.
- [Three.js responsive rendering](https://threejs.org/manual/pages/responsive.html) and [WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer): resolution cost is quadratic. Keep manual quality presets, adjust only automatic mobile resolution on sustained load; retain deterministic collision and silhouette.
- [Three.js InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html): coalesce geometry/materials and bound instance groups for culling.
