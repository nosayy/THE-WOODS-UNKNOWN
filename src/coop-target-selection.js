// Deterministic target selection for a host-simulated co-op entity.
// Sight-cone preference is optional; line-of-sight remains a separate world query.
const PLAYER_SLOTS = new Set(["player-1", "player-2"]);

function validPosition(position) {
  return Array.isArray(position) && position.length === 2 && position.every(Number.isFinite);
}

export function selectEntityTarget({
  entityPosition,
  players,
  lineOfSight = () => true,
  isPreferredTarget = null,
  currentTargetSlot = null,
  lockedTargetSlot = null,
  switchMargin = 1.25,
  maxDistance = Infinity,
  threatWeight = 2.5,
} = {}) {
  if (!validPosition(entityPosition) || !Array.isArray(players)
    || typeof lineOfSight !== "function"
    || (isPreferredTarget !== null && typeof isPreferredTarget !== "function")
    || (lockedTargetSlot !== null && !PLAYER_SLOTS.has(lockedTargetSlot))
    || !(switchMargin >= 0) || !(maxDistance > 0)
    || !Number.isFinite(threatWeight) || threatWeight < 0 || threatWeight > 8) return null;

  const candidates = [];
  const seenSlots = new Set();
  for (const player of players) {
    if (!player || !PLAYER_SLOTS.has(player.slot) || seenSlots.has(player.slot)
      || player.active === false || (lockedTargetSlot !== null && player.slot !== lockedTargetSlot)
      || !validPosition(player.position)) continue;
    seenSlots.add(player.slot);
    const [x, z] = player.position;
    const distance = Math.hypot(x - entityPosition[0], z - entityPosition[1]);
    if (distance > maxDistance) continue;
    const visible = (isPreferredTarget === null || Boolean(isPreferredTarget(player.slot, [x, z])))
      && Boolean(lineOfSight(entityPosition[0], entityPosition[1], x, z));
    const threat = Number.isFinite(player.threat) ? Math.max(0, Math.min(1, player.threat)) : 0;
    candidates.push({ slot: player.slot, position: [x, z], distance, visible, threat, score: distance - threat * threatWeight });
  }

  if (candidates.length === 0) return null;
  const visibleCandidates = candidates.filter((candidate) => candidate.visible);
  const pool = visibleCandidates.length ? visibleCandidates : candidates;
  pool.sort((a, b) => a.score - b.score || a.distance - b.distance || a.slot.localeCompare(b.slot));
  let selected = pool[0];

  if (currentTargetSlot && selected.slot !== currentTargetSlot) {
    const current = pool.find((candidate) => candidate.slot === currentTargetSlot);
    if (current && current.score <= selected.score + switchMargin) selected = current;
  }

  return Object.freeze({
    slot: selected.slot,
    position: Object.freeze([...selected.position]),
    distance: selected.distance,
    visible: selected.visible,
    threat: selected.threat,
    score: selected.score,
  });
}
