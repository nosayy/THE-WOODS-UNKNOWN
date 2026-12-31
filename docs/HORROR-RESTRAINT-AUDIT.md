# Horror Update 19.1 — restraint audit (31 December 2026)

**Goal:** the existing complete first story should feel like a tense survival horror, not an errands/achievement simulator. No new areas, enemies, puzzle systems, loot economies, chapter 2 or Android packaging. Preserve physical game interactions, save compatibility and two-player authority.

## Comparable games (design evidence, not copied content)

- [Granny, official Google Play description](https://play.google.com/store/apps/details?id=com.dvloper.granny): escaping, quiet movement and physical hiding form a small understandable loop. Player reviews also demonstrate the risk of feature accumulation becoming a repetitive puzzle checklist.
- [Eyes, official Google Play description](https://play.google.com/store/apps/details?id=com.eyesthegame.eyes): search, route planning, evasion and optional two-player co-op. Our physical journal and known-location map already support these needs; no need to add a second map or another collection currency.
- [The Ghost, official Google Play description](https://play.google.com/store/apps/details?id=com.Gameplier.TheGhost): escape as a group. Keep cooperative discovery, rescue, sharing and an agreed ending; connection reliability matters more than adding more modes.
- [Amnesia: The Bunker, developer's Steam listing](https://store.steampowered.com/app/1944430/Amnesia_The_Bunker.html): a reactive threat, resource choices and multiple approaches support agency without requiring a constant checklist.
- [Creative Assembly's GDC talk: Building Fear in Alien: Isolation](https://www.gdcvault.com/play/1021852/contactUs) and [sound team interview](https://archive.thesoundarchitect.com/alienisolation/): prioritize audio/visual atmosphere, meaningful pauses and uncertainty instead of relentless or predictable threats. The goal here is original forest horror, not copying a character, level or soundtrack.

## Findings and cuts

| Area | Verified issue | 19.1 action |
|---|---|---|
| Intro | Three legacy pursuit stages changed the wording for the same destination; animations and audio were coupled to first sight. | Same current destination/hint, internal IDs and state transitions retained; first sight no longer forces an artificial growl or spoiler banner. |
| Physical exploration | Mud tracks used unlit pulsing toe marker plus emissive soles. | Tracks sit on actual ground and react to scene light; shared geometry, same coordinates and path. |
| Predator | State-change banners exposed investigation, pursuit and safe retreat, even for the other player. Bright arcade attack ring showed by default. | Remove hidden AI announcements and safe-window messages; retain local windup, attack sound/animation, injury/revive and sound captions. Ring only with high-contrast accessibility; reduced-flashes preference respected. AI timing/authority unchanged. |
| HUD | Battery collection counter did not grant a reward and duplicated real inventory. Generic desktop prototype labels and legacy legend were always visible. | Remove visual counter and labels, preserve legacy save/network values; keep optional training, details and pause reference. |
| Evidence | Archive emitted every unrecovered card, including unseen paired-only hints and gamified quota. | Only recovered records and legitimate derived supplements; short empty state, found count only, deferred real battery reward when relevant. Existing physical clue positions, replay audio, map and final evidence retained. |
| Progress | Old CO-OP 'chapter unlocked' notifications and final vote quota duplicated real progress. | Current objective and narrative carry progression; final prompt explains unresolved evidence without a quota or implying chapter 2 is coming. |
| Controls | Stone button stayed after the third and last throw. | Button disappears once authoritative stock is zero; fixed grid and last throw feedback, no other action shifts. |
| CO-OP | Revive snapshot/frame reactivated touch controls behind open archive/inventory. Archive falsely stated world was paused. | Shared guard rejects reactivation during modals/suspension/recovery; archive warns that shared world continues. Actual two-peer regression reproduces failure before fix, passes after. |

## Keep, don't add

One coherent loop: explore → infer from physical evidence → avoid or distract the creature → use scarce supplies → make the final decision. Keep distinct zones, physical doors/cover/hiding mechanisms, flashlight, crouch, stones, map of discovered locations, all accessibility settings, SK/EN, three difficulty profiles, safe checkpoints, and cooperative actions. Existing optional investigation remains optional; never add a new required task merely to extend playtime.

Evaluate tonight on two real phones: whether the route is discoverable without excessive UI; whether the entity is scary without feeling unfair or constantly present; actual flashlight/step/creature audio on phone speakers; mobile touch, FPS/heat, ending and same-network CO-OP. Real different-network TURN/NAT still unverified, see COOP-RELEASE-RELAY.md. Do not start a store package or new chapter until the first game is approved.


## Verification

- 491/491 Node tests; syntax and generated HTML parity checked.
- Full browser campaign with and without optional evidence, both endings each (1,175/1,149 m; 36/32 interactions), all four story cues and water crossing.
- 17 predator combat/animation scenarios, including real accessibility control (normal attack ring hidden; contrast + reduced flashes ring visible and steady, same Attack clip).
- 35 dry mobile render viewpoints passed geometry/draw-call budgets; HUD at 640×360 and 844×390 had zero overlapping/blocked controls; keyboard H details retain functionality.
- Two independent Chromium peers over local relay: full shared campaign/physical controls/combat/revival/transfer/puzzles/ending/reconnect, plus a separate test for opening inventory and archive on both devices. Before the fix the archive test failed because gameplay was re-enabled behind it; after the fix both modals remained isolated until explicit resume. This is not a public NAT/TURN or physical handset test.
- Existing SK/EN and four-touch/gamepad browser fixtures passed on the subtractive UI block. Physical Android, perceived fear, sound and sustained performance remain unverified until real playtest.
