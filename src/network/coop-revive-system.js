export const COOP_REVIVE_CONFIG = Object.freeze({
  bleedoutMs: 60_000,
  reviveDurationMs: 5_000,
  revivedHealth: 35,
});

const PLAYER_SLOTS = Object.freeze(["player-1", "player-2"]);

function validSlot(slot) {
  return PLAYER_SLOTS.includes(slot);
}

export function createCoopReviveSystem({
  bleedoutMs = COOP_REVIVE_CONFIG.bleedoutMs,
  reviveDurationMs = COOP_REVIVE_CONFIG.reviveDurationMs,
  revivedHealth = COOP_REVIVE_CONFIG.revivedHealth,
  now = () => Date.now(),
  onChange = () => {},
} = {}) {
  const safeBleedout = Number.isFinite(bleedoutMs) && bleedoutMs > 0 ? bleedoutMs : COOP_REVIVE_CONFIG.bleedoutMs;
  const safeDuration = Number.isFinite(reviveDurationMs) && reviveDurationMs > 0 ? reviveDurationMs : COOP_REVIVE_CONFIG.reviveDurationMs;
  const safeHealth = Number.isFinite(revivedHealth) && revivedHealth > 0 && revivedHealth <= 100
    ? revivedHealth : COOP_REVIVE_CONFIG.revivedHealth;
  const players = new Map(PLAYER_SLOTS.map((slot) => [slot, {
    slot, health: 100, status: "active", downedAt: null, bleedoutAt: null,
  }]));
  let activeRevive = null;

  function snapshot() {
    return Object.freeze({
      players: PLAYER_SLOTS.map((slot) => Object.freeze({ ...players.get(slot) })),
      revive: activeRevive ? Object.freeze({ ...activeRevive }) : null,
    });
  }

  function notify(type, detail = {}) {
    onChange(snapshot(), Object.freeze({ type, ...detail }));
  }

  function expire(nowMs = now()) {
    let changed = false;
    for (const player of players.values()) {
      if (player.status === "downed" && player.bleedoutAt <= nowMs) {
        player.status = "dead";
        player.health = 0;
        player.downedAt = null;
        player.bleedoutAt = null;
        changed = true;
        if (activeRevive?.targetSlot === player.slot) activeRevive = null;
      }
    }
    if (changed) notify("bleedout");
    return changed;
  }

  function damage(slot, amount, nowMs = now()) {
    if (!validSlot(slot) || !Number.isFinite(amount) || amount <= 0) return { ok: false, reason: "invalid_input" };
    expire(nowMs);
    const player = players.get(slot);
    if (player.status !== "active") return { ok: false, reason: "not_active", ...snapshot() };
    player.health = Math.max(0, player.health - amount);
    if (player.health === 0) {
      player.status = "downed";
      player.downedAt = nowMs;
      player.bleedoutAt = nowMs + safeBleedout;
      notify("downed", { playerSlot: slot });
    } else {
      notify("damaged", { playerSlot: slot, amount });
    }
    return { ok: true, ...snapshot() };
  }

  function beginRevive(reviverSlot, targetSlot, nowMs = now()) {
    if (!validSlot(reviverSlot) || !validSlot(targetSlot) || reviverSlot === targetSlot) {
      return { ok: false, reason: "invalid_players" };
    }
    expire(nowMs);
    const reviver = players.get(reviverSlot);
    const target = players.get(targetSlot);
    if (reviver.status !== "active") return { ok: false, reason: "reviver_unavailable" };
    if (target.status !== "downed") return { ok: false, reason: "target_not_downed" };
    if (activeRevive) return { ok: false, reason: "revive_in_progress" };
    activeRevive = { reviverSlot, targetSlot, startedAt: nowMs, completesAt: nowMs + safeDuration };
    notify("revive_started", { reviverSlot, targetSlot });
    return { ok: true, ...snapshot() };
  }

  function requestRevive({ requesterSlot, targetSlot, distance, requesterMoving = false } = {}, nowMs = now()) {
    if (!validSlot(requesterSlot) || !validSlot(targetSlot) || requesterSlot === targetSlot) {
      return { ok: false, reason: "invalid_players" };
    }
    if (!Number.isFinite(distance) || distance > 2.4) return { ok: false, reason: "out_of_range" };
    if (requesterMoving) return { ok: false, reason: "reviver_moving" };
    return beginRevive(requesterSlot, targetSlot, nowMs);
  }

  function cancelRevive(reason = "cancelled") {
    if (!activeRevive) return false;
    const previous = activeRevive;
    activeRevive = null;
    notify("revive_cancelled", { ...previous, reason });
    return true;
  }

  function completeRevive(nowMs = now()) {
    if (!activeRevive) return { ok: false, reason: "no_revive_in_progress" };
    expire(nowMs);
    if (!activeRevive) return { ok: false, reason: "target_expired" };
    if (nowMs < activeRevive.completesAt) return { ok: false, reason: "revive_incomplete" };
    const target = players.get(activeRevive.targetSlot);
    if (target.status !== "downed") return { ok: false, reason: "target_not_downed" };
    const revivedSlot = target.slot;
    target.status = "active";
    target.health = safeHealth;
    target.downedAt = null;
    target.bleedoutAt = null;
    activeRevive = null;
    notify("revived", { playerSlot: revivedSlot, health: safeHealth });
    return { ok: true, playerSlot: revivedSlot, health: safeHealth, ...snapshot() };
  }

  function update(nowMs = now(), { reviverDistance = 0, targetDistance = 0, reviverMoving = false } = {}) {
    expire(nowMs);
    if (!activeRevive) return { ok: true, ...snapshot() };
    if (reviverMoving || !Number.isFinite(reviverDistance) || !Number.isFinite(targetDistance)
      || reviverDistance > 2.4 || targetDistance > 2.4) {
      cancelRevive(reviverMoving ? "movement" : "out_of_range");
      return { ok: false, reason: "revive_interrupted", ...snapshot() };
    }
    if (nowMs >= activeRevive.completesAt) return completeRevive(nowMs);
    return { ok: true, ...snapshot() };
  }

  function restore(value) {
    if (!value || !Array.isArray(value.players) || value.players.length !== 2) return false;
    const next = new Map();
    for (const slot of PLAYER_SLOTS) {
      const player = value.players.find((item) => item?.slot === slot);
      if (!player || !["active", "downed", "dead"].includes(player.status)
        || !Number.isFinite(player.health) || player.health < 0 || player.health > 100
        || player.status === "active" && player.health <= 0
        || player.status !== "active" && player.health !== 0
        || (player.status === "downed" && (!Number.isFinite(player.downedAt) || !Number.isFinite(player.bleedoutAt) || player.bleedoutAt <= player.downedAt))
        || (player.status !== "downed" && (player.downedAt !== null || player.bleedoutAt !== null))) return false;
      next.set(slot, { ...player });
    }
    let nextRevive = null;
    if (value.revive !== null && value.revive !== undefined) {
      const revive = value.revive;
      if (!revive || !validSlot(revive.reviverSlot) || !validSlot(revive.targetSlot)
        || revive.reviverSlot === revive.targetSlot
        || !Number.isFinite(revive.startedAt) || !Number.isFinite(revive.completesAt)
        || revive.completesAt <= revive.startedAt
        || next.get(revive.reviverSlot)?.status !== "active"
        || next.get(revive.targetSlot)?.status !== "downed") return false;
      nextRevive = { reviverSlot: revive.reviverSlot, targetSlot: revive.targetSlot,
        startedAt: revive.startedAt, completesAt: revive.completesAt };
    }
    players.clear();
    for (const [slot, player] of next) players.set(slot, player);
    activeRevive = nextRevive;
    notify("restored");
    return true;
  }

  return Object.freeze({ snapshot, damage, beginRevive, requestRevive, completeRevive, cancelRevive, expire, update, restore });
}
