const SEARCH_PHASES = Object.freeze([
  { until: 1.4, forward: 0, lateral: 0, phase: "last-known" },
  { until: 2.8, forward: 1.8, lateral: 2.6, phase: "sweep-left" },
  { until: 4.2, forward: 1.8, lateral: -2.6, phase: "sweep-right" },
  { until: 6.5, forward: -2.2, lateral: 0, phase: "check-back" },
]);

export function getEntitySearchTarget({
  entityX,
  entityZ,
  memoryX,
  memoryZ,
  memoryAge,
  source = "sight",
} = {}) {
  if (![entityX, entityZ, memoryX, memoryZ, memoryAge].every(Number.isFinite)
    || memoryAge < 0 || !["sight", "movement", "footstep", "sprint", "jump", "landing", "interaction", "impact", "quiet-step", "door", "gate", "lumen-power"].includes(source)) {
    return null;
  }
  if(source==="impact"&&memoryAge<=9)
    return Object.freeze({x:memoryX,z:memoryZ,phase:"last-known"});
  const phase = SEARCH_PHASES.find((entry) => memoryAge <= entry.until);
  if (!phase) return null;

  const dx = memoryX - entityX;
  const dz = memoryZ - entityZ;
  const length = Math.hypot(dx, dz);
  const forwardX = length > 0.001 ? dx / length : 0;
  const forwardZ = length > 0.001 ? dz / length : 1;
  const lateralX = -forwardZ;
  const lateralZ = forwardX;
  const sourceScale = source === "sight" ? 1 : 0.78;

  return Object.freeze({
    x: memoryX + (forwardX * phase.forward + lateralX * phase.lateral) * sourceScale,
    z: memoryZ + (forwardZ * phase.forward + lateralZ * phase.lateral) * sourceScale,
    phase: phase.phase,
  });
}
