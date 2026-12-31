# THE WOODS: UNKNOWN — Architecture

## Current runtime boundary

The game simulation remains locally executed on both clients. The intro lobby creates short-lived invitations on the host client, sends the bearer token in PeerJS connection metadata, validates it locally and admits one guest directly over the PeerJS data channel. PeerJS Cloud is used only for signaling. Protocol v8 exchanges validated player snapshots (position, yaw/pitch, velocity and movement flags) at 10 Hz. A separate PeerJS realtime channel uses unordered DataChannel delivery for replaceable player and forest-entity snapshots; reliable ordered control traffic carries handshakes, shared-world events and host-issued damage events. A bounded receive-time buffer interpolates both remote player movement and the host-simulated forest entity. The guest renders the host's entity transform and AI presentation rather than running a second divergent entity simulation. The immutable run difficulty and replay seed are part of the full host world snapshot and local checkpoint; protocol v8 requires both peers to run the new build. Shared pickup collection, quest progression and entity AI transitions pass through a host-authoritative event/revision layer; player inventories remain local and separate. The host is a trusted peer, not a secure server authority. Physical Android-to-Android and Internet NAT/TURN verification remain outstanding; local relay browser runs and module tests are not equivalent. The approved target model is one shared world/story progression with separately persisted player characters and their individual progression/inventory.

## Runtime composition

- `src/main.js` — application composition root. Creates the Three.js renderer, scene, camera and world; connects gameplay systems; owns the animation loop and top-level lifecycle.
- `src/audio/audio.js` — Web Audio engine with local recorded foley, original procedural effects, spatial threat cues and room-specific acoustic mixes.
- `src/entities/entity-ai.js` — finite-state decision model for the forest entity; owns state transitions, timers, alert levels and validated checkpoint snapshots, but receives perception as input.
- `src/entities/entity-movement.js` — obstacle-aware locomotion toward a target; receives world collision queries and returns a movement result without owning AI decisions or Three.js scene state.
- `src/entities/entity-navigation.js` — lazy cached walkability grid and bounded A* path search for the procedural forest; smooths waypoints using the supplied collision query and has no Three.js or DOM dependency.
- `src/entities/entity-perception.js` — throttled sight-cone, flashlight exposure, hearing events and last-known-position memory; receives line-of-sight queries and player stimuli without depending on Three.js or DOM.
- `src/entities/entity-attack.js` — deterministic windup, active contact and recovery timing; validates range, front arc and line of sight before emitting a one-time damage event, without depending on Three.js or DOM.
- `src/entities/entity-presentation.js` — procedural entity animation fallback; never toggles visibility or chooses targets. The simulation owns visibility, and the guest renders the host snapshot.
- `src/network/coop-target-selection.js` — deterministic host-side target selection between active co-op players, with line-of-sight preference and hysteresis.
- `src/network/network-protocol.js` — version 8 allow-listed co-op messages, including player snapshots, host-issued player damage events, world commands, world events and world snapshots; the hello handshake requires complementary `player-1`/`player-2` slots and validates message envelope, identifiers, payload and size.
- `src/network/coop-world-state.js` — host-authoritative shared world revision, idempotent commands, pickup/door/quest/entity event validation and guest snapshot recovery.
- `src/network/entity-snapshot-buffer.js` — bounded forest-entity transform/state interpolation and stale-snapshot expiry.
- `src/network/remote-player-buffer.js` — bounded remote-player snapshot history, stale-tick rejection, interpolation, capped extrapolation and stale-state expiry.
- `src/network/network-session.js` — transport-neutral host/guest handshake, slot assignment, heartbeat, timeout, replay/order checks and resumable data-channel generations; a short channel interruption suspends the session while a terminal leave closes it. The controller retries within a 30-second grace window, bounds channel-open attempts to 20 seconds, restores signaling with PeerJS reconnect, and resumes guest retries when the page becomes visible again.
- `src/network/network-peerjs.js` — isolated PeerJS adapter for reliable ordered JSON control messages and a separate unordered realtime DataChannel; Peer constructor and ICE/STUN/TURN settings are injected by the lobby composition.
- `src/network/invite-code.js` — creates and validates URL-safe, expiring client-side invitation payloads with a cryptographically random 256-bit bearer token.
- `src/network/coop-controller.js` — coordinates client-side invitation creation/parsing, token-checked guest admission, PeerJS setup and network handshake; does not own game rendering or world state.
- `src/ui/control-settings.js` — control preference persistence, validation and UI binding. It receives Three.js and DOM dependencies explicitly; it does not own the game loop.
- `src/core/game-config.js` — shared gameplay tuning values and control preference defaults/ranges.
- `src/campaign/quest-system.js` — data-driven main/side quest definitions and in-memory progress transitions; it reports snapshots to the UI through a callback.
- `src/core/interaction-system.js` — proximity-based interactable registry, nearest-target selection, availability checks and one shared action dispatch path.
- `src/player/inventory-system.js` — item definitions and player-owned slot/stack state; independent from DOM and rendering. Personal inventory is serialized through the save system.
- `src/persistence/save-core.js` — shared versioned IndexedDB checkpoint repository; commits world and player records in one transaction, validates checksums and retains the last valid pair as a backup. An optional pure validator can reject a candidate and try the backup; a known-invalid current generation is not promoted over the last good backup after recovery.
- `src/persistence/save-system.js` / `src/persistence/save-system-predator-test.js` — thin adapters that retain the exact existing production/review database names. The import map in `predator-test.html` selects its own adapter without changing the saved schema.
- `src/player/health-system.js` — player health model with typed damage, healing, condition thresholds and snapshot restore; reports changes without depending on the DOM or rendering.
- `src/player/consumable-system.js` — timed inventory item use; consumes a first-aid kit only on completion and supports explicit interruption without coupling to UI or rendering.
- `src/player/stamina-system.js` — player sprint stamina, delayed regeneration, exhaustion state and validated snapshot restore; independent from DOM and input devices.
- `src/core/game-config.js` — central tuning for movement, flashlight capacity/drain/warning thresholds, battery restoration and stamina rates; inventory battery definitions reuse the shared resource settings.

## Dependency rules

1. Feature modules export explicit factories or functions; avoid hidden global DOM lookups in new modules.
2. The composition root passes dependencies (renderer, camera, scene, DOM elements, callbacks) into modules.
3. Shared tuning values belong in `game-config.js`; avoid duplicate magic values for the same setting.
4. Audio and input modules must expose lifecycle methods so pause, resume, page interruption and restart can release resources safely.
5. World progression and player-character progression must remain separate data domains in preparation for CO-OP persistence.
6. Networking must not be added as a side effect of local gameplay modules; future network transport and authoritative state will be separate modules.
7. Entity AI consumes perception signals; it does not raycast or inspect DOM. Movement receives collision callbacks, visual presentation receives entity transforms, and threat audio stays in the audio module.
8. Navigation builds its static forest grid lazily, uses A* only when a direct route is obstructed, throttles failed retries, and leaves dynamic movement/collision handling to the locomotion module.
9. Entity perception evaluates sight and hearing on a bounded interval, remembers only sensed positions, and forgets them after a configured lifetime. Footstep/jump/landing stimuli are emitted by actual player movement; flashlight exposure is a separate visual stimulus. Host-authoritative perception uses the synchronized player stimuli and preserves the same physical queries.
10. Entity attacks are explicit timed phases (windup, strike, recovery). The composition root supplies transforms and line-of-sight checks; only validated contact applies health damage. In CO-OP the host selects either active player and sends damage to player two as a reliable validated event; the guest never decides its own incoming damage. Visual and audio telegraphs are presentation, not damage authority.
11. Networking stays outside gameplay modules. Protocol v8 validates every envelope, complementary player slots and host-issued player damage events; the session module owns heartbeat and connection lifecycle; the PeerJS adapter owns transport setup and keeps ordered control traffic separate from unordered realtime snapshots. PeerJS IDs are transport addresses, not authenticated player identities. Never treat P2P transport as authoritative anti-cheat or persistent session storage.
12. Target lobby invitations are generated by the host client and carry a short-lived bearer secret alongside the host PeerJS routing ID and session ID. The host validates the secret from incoming connection metadata and admits only one guest. This is not player authentication, a central registry, persistent matchmaking, or anti-cheat. PeerJS Cloud is only a signaling service; direct P2P connectivity can fail on restrictive NAT/firewall combinations without a TURN relay. No Node backend is a required deployment dependency.

## Folder boundaries (actual)

- `src/main.js`: composition root and frame loop, stable browser diagnostic entry.
- `src/core/`: shared tuning, atmosphere, sight and interaction.
- `src/world/`: world generation, regions, collision, geometry and world objects.
- `src/player/`: personal inventory, health, stamina, stealth, distraction and battery pooling.
- `src/campaign/`: story, evidence, quests and puzzle progression.
- `src/entities/`: enemy perception, navigation, behavior and rigged animation.
- `src/audio/`: audio engine, foley, sound cues and acoustics.
- `src/persistence/`: shared save core and separate production/review database adapters.
- `src/network/`: session lifecycle, transport, world contracts and synchronization.
- `src/ui/`: HUD, controls, graphics settings and styles; main-menu launch state, checkpoint preview and separate cinematic camera. The menu uses the existing renderer and shared world/model assets, with capped frames and no gameplay simulation. The shared settings controls move into the title dialog and back into pause; there are no duplicate preference stores.
- `src/tests/`: cross-feature regression tests; feature tests stay with their modules.
- `assets/maps/`: authoritative map input; `assets/source/legacy-entity/`: five original model sources, not downloaded during gameplay.

Root HTML entrypoints remain stable, with relative URLs and no build step. Keep path casing exact on GitHub Pages.

## Rigged 3D assets and animation lifecycle

- `src/entities/rigged-model.js` — promise wrapper for injected Three.js glTF/GLB loaders and a lifecycle-safe animation controller for Blender-exported rigs. It registers named clips, cross-fades actions, supports repeat/one-shot playback, clamps unusually large frame deltas and uncaches the mixer root on disposal.
- The loader/controller does not invent or generate production geometry. Production `src/entities/entity-model.js` loads the approved original 14-clip predator through `src/entities/entity-model-predator.js`, with the prior 5-clip model and procedural presentation as fallbacks. Character, hand and future rigged props remain subject to the same asset contract.

## World geometry and historical foundations

- `src/world/map-projection.js` and `map-layout.js` are used by the live Valley; retain the authoritative PNG `assets/maps/1798619439514.png`.
- `src/world/valley.js` owns the current height/collision/layout queries and `valley-scene.js` renders the corresponding world. The retired standalone greybox terrain preview and earlier entity/terrain experiments had no production imports. Their original state remains in Git history.
- The current `index.html`, `predator-test.html` and `predator-viewer.html` entrypoints are supported. The review entry is intentionally isolated from production IndexedDB.
