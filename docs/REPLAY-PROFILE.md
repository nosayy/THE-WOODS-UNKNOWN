# Run difficulty and replay seed (release candidate)

## Design

A new solo run or a newly created host session chooses its immutable difficulty and a nonzero 32-bit seed. Continue always reads the saved profile; a schema-v1 checkpoint lacking it is the original Survival calibration (seed zero, prior unseeded ambience). The co-op host sends the profile in the reliable full world snapshot, and the guest start button waits for it. No change command can modify it. Reconnect refuses a different profile for an existing world. Local checkpoint schema stays v1; network protocol becomes v8 intentionally because earlier strict v7 parsers reject the new field and cannot safely enforce the host's calibration. Both phones must reload the game before connecting. Existing `[TWU8]` presentation negotiation remains independent.

| Mode | Sight/hearing | Flashlight consumption | Maximum pursuit pressure | Quiet phase |
|---|---:|---:|---:|---:|
| Príbeh | 79% | 72% | 75% | 128% |
| Survival (default) | 100% | 100% | 100% | 100% |
| Hardcore | 120% | 138% | 125% | 78% |

Same damage, hit geometry, safe refuges, progression, keys, checkpoint conditions and available supplies in all modes. The profile does not make the game easier by adding invulnerability or remove mandatory interactions in Hardcore. Difficulty selection is available for new games only; the Continue preview names the saved mode.

Seed controls optional forest misdirection sound selection and timing, local story-cue dwell, and clockwise/counterclockwise physical patrol waypoint preference in each territory. All navigation remains collision/path validated. The ambient event count and next delay persist in the player checkpoint; new runs with the same seed produce the same event sequence when given the same input/time trace. Guest receives the same seed, while local ambience timing can legitimately differ with each player's path and active playtime. Mandatory clues/keys and world supply geometry remain exactly fixed. The two optional cellar supplies are swapped between their two already-supported symmetric crates according to the run seed: the battery and medkit keep their respective IDs, pickup flags and quantities, and the interaction target moves with each physical mesh. The legacy seed zero keeps the original sides. Other optional supplies and evidence remain fixed; moving further items would require a separate migration and reachability pass. No claim that 30 complete human campaign playthroughs were performed.

Reference: [Frictional Games' official Amnesia: The Bunker Halloween update](https://frictionalgames.com/2023-10-amnesia-the-bunker-halloween-update-launch/) describes replay through variable resource placement and altered stalker/environment behavior; this pass adopts the safe bounded pacing and replay principle, not the game's assets, map or rules.

## Verification

- `node --test $(find src -name '*.test.js')`: full regression suite; includes 30 seed traces with serialized restoration, actual perception acquisition, profile pressure, alternate physical patrol direction, 30 legal cellar permutations and immutable host replica. Seed-dependent changes are isolated from compulsory map/story/supply functions. Actual Android, subjective difficulty balance, and Internet WebRTC remain external gates.
- `python tools/check-main-menu.py THREE CHROMIUM`: mobile real menu / save / Continue profile plus deliberate legacy default fixture.
- `python tools/check-coop-browser.py THREE CHROMIUM . --relay --profile-only`: independent browser relay peers select conflicting profiles; host Hardcore/seed must win and survive a real control-channel reconnect, including swapped cellar targets and actual mesh positions.
- `python tools/check-workshop.py THREE CHROMIUM --seed-only`: a deterministic swapped seed in a real new game, proper visual/interaction target alignment, both legitimate pickups, cellar exit/reentry, and actual IndexedDB Continue.
