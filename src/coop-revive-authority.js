import { createCoopReviveSystem } from "./coop-revive-system.js";

const SLOTS = Object.freeze(["player-1", "player-2"]);
const otherSlot = (slot) => slot === "player-1" ? "player-2" : "player-1";

function distance2D(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length < 2 || b.length < 2
    || !a.slice(0, 2).every(Number.isFinite) || !b.slice(0, 2).every(Number.isFinite)) return Infinity;
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

// Host-only coordinator. Callbacks are the only way state leaves this module.
export function createCoopReviveAuthority({
  role = "host",
  now = () => Date.now(),
  onState = () => {},
  onReject = () => {},
} = {}) {
  const system = createCoopReviveSystem({ now, onChange: (snapshot, event) => onState(snapshot, event) });
  const positions = new Map(SLOTS.map((slot) => [slot, null]));
  const moving = new Map(SLOTS.map((slot) => [slot, false]));

  function updatePlayer(slot, position, isMoving = false) {
    if (!SLOTS.includes(slot) || !Array.isArray(position) || position.length < 2
      || !position.slice(0, 2).every(Number.isFinite)) return false;
    positions.set(slot, position.slice(0, 2));
    moving.set(slot, Boolean(isMoving));
    return true;
  }

  function applyDamage(slot, amount, nowMs = now()) {
    if (role !== "host") return { ok: false, reason: "not_authority" };
    return system.damage(slot, amount, nowMs);
  }

  function handleRequest(senderSlot, payload, nowMs = now()) {
    if (role !== "host") return { ok: false, reason: "not_authority" };
    if (!SLOTS.includes(senderSlot) || !payload || !["begin", "cancel"].includes(payload.action)
      || !SLOTS.includes(payload.targetSlot) || payload.targetSlot !== otherSlot(senderSlot)) {
      return { ok: false, reason: "invalid_request" };
    }
    if (payload.action === "cancel") {
      const active = system.snapshot().revive;
      if (!active || active.reviverSlot !== senderSlot || active.targetSlot !== payload.targetSlot) {
        return { ok: false, reason: "not_revive_owner" };
      }
      const cancelled = system.cancelRevive("requested");
      return { ok: cancelled, reason: cancelled ? undefined : "no_revive_in_progress" };
    }
    const distance = distance2D(positions.get(senderSlot), positions.get(payload.targetSlot));
    const result = system.requestRevive({
      requesterSlot: senderSlot,
      targetSlot: payload.targetSlot,
      distance,
      requesterMoving: moving.get(senderSlot),
    }, nowMs);
    if (!result.ok) onReject(senderSlot, result.reason);
    return result;
  }

  function restore(snapshot) {
    if (role !== "host") return false;
    return system.restore(snapshot);
  }

  function update(nowMs = now()) {
    if (role !== "host") return { ok: false, reason: "not_authority" };
    const active = system.snapshot().revive;
    if (!active) {
      system.expire(nowMs);
      return { ok: true, ...system.snapshot() };
    }
    const reviverPosition = positions.get(active.reviverSlot);
    const targetPosition = positions.get(active.targetSlot);
    // A reconnect may restore the revive snapshot before the first player
    // position packets arrive. Unknown positions must not look like separation.
    if (!reviverPosition || !targetPosition) {
      system.expire(nowMs);
      return { ok: true, ...system.snapshot() };
    }
    const distance = distance2D(reviverPosition, targetPosition);
    return system.update(nowMs, {
      reviverDistance: distance,
      targetDistance: distance,
      reviverMoving: moving.get(active.reviverSlot),
    });
  }

  return Object.freeze({ snapshot: system.snapshot, restore, updatePlayer, applyDamage, handleRequest, update });
}
