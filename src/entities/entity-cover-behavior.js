// Chooses a reachable-looking, occluded waypoint around the last remembered position.
// It deliberately receives memory coordinates only: it never reads the live player position.
export function getEntityCoverWaypoint({
  entityX,
  entityZ,
  memoryX,
  memoryZ,
  isBlocked = () => false,
  lineOfSight = () => true,
  canApproach = () => true,
  radius = 5.2,
  samples = 16,
} = {}) {
  if (![entityX, entityZ, memoryX, memoryZ, radius].every(Number.isFinite)
    || radius < 2 || radius > 12
    || !Number.isInteger(samples) || samples < 8 || samples > 64
    || typeof isBlocked !== "function" || typeof lineOfSight !== "function" || typeof canApproach !== "function") {
    return null;
  }

  const dx = entityX - memoryX;
  const dz = entityZ - memoryZ;
  const baseAngle = Math.atan2(dz, dx);
  let best = null;
  let bestScore = Infinity;

  for (let index = 0; index < samples; index += 1) {
    const angle = baseAngle + (index / samples) * Math.PI * 2;
    const x = memoryX + Math.cos(angle) * radius;
    const z = memoryZ + Math.sin(angle) * radius;
    if (isBlocked(x, z) || lineOfSight(memoryX, memoryZ, x, z) || !canApproach(x,z)) continue;

    const entityDistance = Math.hypot(x - entityX, z - entityZ);
    const score = entityDistance + Math.abs(radius - 5.2) * 0.15;
    if (score < bestScore) {
      best = { x, z, side: Math.sin(angle - baseAngle) >= 0 ? "left" : "right" };
      bestScore = score;
    }
  }

  return best ? Object.freeze(best) : null;
}
