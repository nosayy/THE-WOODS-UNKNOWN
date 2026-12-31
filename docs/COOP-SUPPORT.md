> Replay profiles subsequently require protocol v8 on both peers; older v7 clients must reload. The original v7 support-marker behavior below is retained for optional presentation within the current protocol.

# CO-OP support / emergency relay

Independent extension of the architecture review build. Existing story IDs,
checkpoint schema, single-player route, and v7 network protocol remain intact.

## In-game
- Both living players approach within 2.65 m on the same level with clear line
  of sight. The contextual **PODAŤ ZÁSOBY** action opens the player's backpack;
  select a battery or medkit and **DAŤ SPOLUHRÁČOVI 1**. One item moves, it is
  not copied. The receiving backpack must have room. The old local-only ground
  drop remains available in solo but is disabled in CO-OP to avoid divergent
  pickup IDs.
- The mobile radio uses the previously unused sixth action cell; desktop can
  press R then 1–6. Six fixed practical calls support coordinating distraction,
  danger, hiding, regrouping and supplies. A call reaches the other actual
  connected player with a radio sound and approximate distance. No microphone,
  real-world messaging, voice service, new network server or account needed.
- Optional LUMEN auxiliary power: after the core emergency generator is powered,
  each player holds their own physical breaker (A and B at opposite ends of the
  bunker corridor) for 2.4 seconds. Leaving range or disconnect cancels an
  unsolved hold. Success powers the wall-mounted guide lights and one nearest
  dynamic light; the flag is synchronized through the existing world snapshot
  and persisted with the existing save format. This is not a campaign gate.

## Transaction model
The host is the sole commit authority, one transaction at a time. Guest donor
stock is removed to an escrow before voting ready; recipient capacity is
reserved while other inventory operations are locked. The guest sends a bounded
eight-slot inventory view so the host can validate stock/capacity independently.
The host validates range, living players and item IDs again before commit.
A committed/rejected result is memoized by command ID, retried on reconnect,
and guest application is idempotent. Host cannot award the same item on a replay;
a declined escrow is returned. Checkpoints are blocked with unresolved transfers.
Expired unprepared requests leave both inventory states unchanged.

The game remains a peer-to-peer client-owned inventory game, not a fully trusted
dedicated server: a modified client can falsify its original inventory view.
The reliable-control transaction is safe for legitimate clients during the
existing reconnect grace period, not a distributed durable transaction across
a full process/device reload or expired room. No save scheme or reset is forced.

## Compatibility
Both upgraded clients advertise their capability in the existing bounded
hello displayName using [TWU8]. New support actions are omitted when connected
to an older v7 client; standard play remains possible and the inventory shows a
reload hint. New optional visualPhase/attackClip/attackTime fields are stripped
from realtime entity snapshots sent to old peers. No protocol number change.

## Verification
- node --test: all 313 tests at time of verification.
- tools/check-coop-browser.py ... --relay: actual two mobile Chromium pages
  using local relay (not public WebRTC/NAT). Both handoff directions, recipient
  full, radio, paired gate, existing puzzle, hiding, attack and revive,
  optional separated LUMEN dual switch, split choice ending and reconnect.
- tools/check-coop-browser.py ... --relay --support-only focuses transfer
  and reconnect fault injection.
- Actual two-phone Android/P2P Internet test remains a device validation step.
