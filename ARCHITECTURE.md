# THE WOODS: UNKNOWN — Architecture

## Current prototype boundary

The game world remains local single-player, but the intro lobby can now create/redeem invitations and establish a PeerJS data-channel handshake. The handshake assigns two logical player slots; remote character rendering and gameplay-state synchronization are not implemented. The approved target model is one shared world/story progression with separately persisted player characters and their individual progression/inventory.

## Runtime composition

- `src/main.js` — application composition root. Creates the Three.js renderer, scene, camera and world; connects gameplay systems; owns the animation loop and top-level lifecycle.
- `src/audio.js` — procedural audio engine. Owns Web Audio graph, ambient sound, footsteps and entity-stalking sound cues.
- `src/entity-ai.js` — finite-state decision model for the forest entity; owns state transitions, timers, alert levels and validated checkpoint snapshots, but receives perception as input.
- `src/entity-movement.js` — obstacle-aware locomotion toward a target; receives world collision queries and returns a movement result without owning AI decisions or Three.js scene state.
- `src/entity-navigation.js` — lazy cached walkability grid and bounded A* path search for the procedural forest; smooths waypoints using the supplied collision query and has no Three.js or DOM dependency.
- `src/entity-perception.js` — throttled sight-cone, flashlight exposure, hearing events and last-known-position memory; receives line-of-sight queries and player stimuli without depending on Three.js or DOM.
- `src/entity-attack.js` — deterministic windup, active contact and recovery timing; validates range, front arc and line of sight before emitting a one-time damage event, without depending on Three.js or DOM.
- `src/entity-presentation.js` — entity animation and visibility presentation; contains no target selection, navigation or audio logic.
- `src/network-protocol.js` — version 2 allow-listed co-op messages; the hello handshake requires complementary `player-1`/`player-2` slots and validates message envelope, identifiers, payload and size.
- `src/network-session.js` — transport-neutral host/guest handshake, slot assignment, heartbeat, timeout, replay/order checks and connection lifecycle; accepts a PeerJS-like data connection without importing PeerJS.
- `src/network-peerjs.js` — isolated PeerJS adapter for reliable JSON control-channel connections; Peer constructor and ICE/STUN/TURN settings are injected by the lobby composition.
- `src/lobby-api.js` — browser-side HTTP client for creating, redeeming, checking and revoking invitation codes; owner tokens are held in memory only.
- `src/coop-controller.js` — coordinates host/guest invite lifecycle, bounded incoming-connection queue, PeerJS setup and network handshake; does not own game rendering or world state.
- `server/invite-service.js` — Node.js invitation domain service; generates 60-bit one-time codes, hashes codes and owner tokens at rest, enforces expiry and one guest slot.
- `server/server.js` — dependency-free Node HTTP endpoints with bounded JSON bodies, per-IP rate limits, no-store responses and optional exact-origin CORS; exposes claimed guest identity only through an owner-token-protected status endpoint.
- `src/control-settings.js` — control preference persistence, validation and UI binding. It receives Three.js and DOM dependencies explicitly; it does not own the game loop.
- `src/game-config.js` — shared gameplay tuning values and control preference defaults/ranges.
- `src/quest-system.js` — data-driven main/side quest definitions and in-memory progress transitions; it reports snapshots to the UI through a callback.
- `src/interaction-system.js` — proximity-based interactable registry, nearest-target selection, availability checks and one shared action dispatch path.
- `src/inventory-system.js` — item definitions and player-owned slot/stack state; independent from DOM and rendering. Persistence is deferred to the save system.
- `src/save-system.js` — versioned IndexedDB checkpoint repository; commits world and player records in one transaction, validates checksums and retains the last valid pair as a backup.
- `src/health-system.js` — player health model with typed damage, healing, condition thresholds and snapshot restore; reports changes without depending on the DOM or rendering.
- `src/consumable-system.js` — timed inventory item use; consumes a first-aid kit only on completion and supports explicit interruption without coupling to UI or rendering.
- `src/stamina-system.js` — player sprint stamina, delayed regeneration, exhaustion state and validated snapshot restore; independent from DOM and input devices.
- `src/game-config.js` — central tuning for movement, flashlight capacity/drain/warning thresholds, battery restoration and stamina rates; inventory battery definitions reuse the shared resource settings.

## Dependency rules

1. Feature modules export explicit factories or functions; avoid hidden global DOM lookups in new modules.
2. The composition root passes dependencies (renderer, camera, scene, DOM elements, callbacks) into modules.
3. Shared tuning values belong in `game-config.js`; avoid duplicate magic values for the same setting.
4. Audio and input modules must expose lifecycle methods so pause, resume, page interruption and restart can release resources safely.
5. World progression and player-character progression must remain separate data domains in preparation for CO-OP persistence.
6. Networking must not be added as a side effect of local gameplay modules; future network transport and authoritative state will be separate modules.
7. Entity AI consumes perception signals; it does not raycast or inspect DOM. Movement receives collision callbacks, visual presentation receives entity transforms, and threat audio stays in the audio module.
8. Navigation builds its static forest grid lazily, uses A* only when a direct route is obstructed, throttles failed retries, and leaves dynamic movement/collision handling to the locomotion module.
9. Entity perception evaluates sight and hearing on a bounded interval, remembers only sensed positions, and forgets them after a configured lifetime. Footstep/jump/landing stimuli are emitted by actual player movement; flashlight exposure is a separate visual stimulus. Multiplayer sharing is deferred until networking exists.
10. Entity attacks are explicit timed phases (windup, strike, recovery). The composition root supplies transforms and line-of-sight checks; only validated contact applies health damage. Visual and audio telegraphs are presentation, not damage authority.
11. Networking stays outside gameplay modules. Protocol v2 validates every envelope and complementary player slots; the session module owns heartbeat and connection lifecycle; the PeerJS adapter owns transport setup. PeerJS IDs are transport addresses, not authenticated player identities. Never treat P2P transport as authoritative anti-cheat or persistent session storage.
12. Lobby invitations are issued and consumed by the server, not generated in the browser. The current invitation service uses single-process in-memory state and is for development/prototype use; production requires a shared atomic store and shared rate limiter. An invitation proves possession of a short-lived join code, not a player's account identity.

## Planned module boundaries

- `world/`: world generation, regions, collision queries and world objects.
- `player/`: movement, camera/input mapping and player-character state.
- `gameplay/`: inventory and survival systems; interaction dispatch currently lives in `src/interaction-system.js`, while quest state lives in `src/quest-system.js`. Both can move into this boundary as the folder structure grows.
- `entity/`: enemy perception, navigation, behavior and encounter state.
- `persistence/`: shared world save and per-player character saves.
- `network/`: session lifecycle, transport, authority and synchronization.
- `ui/`: HUD, menus, prompts and accessibility.

These directories are planned boundaries, not claims that those systems already exist.
