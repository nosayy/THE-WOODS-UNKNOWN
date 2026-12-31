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
  originX = entityX,
  originZ = entityZ,
  canApproach = () => true,
} = {}) {
  if (![entityX, entityZ, memoryX, memoryZ, memoryAge, originX, originZ].every(Number.isFinite) || typeof canApproach !== "function"
    || memoryAge < 0 || !["sight", "movement", "footstep", "sprint", "jump", "landing", "interaction", "impact", "quiet-step", "door", "gate", "lumen-power"].includes(source)) {
    return null;
  }
  const phase = source==="impact"&&memoryAge<=9?SEARCH_PHASES[0]:SEARCH_PHASES.find((entry) => memoryAge <= entry.until);
  if (!phase) return null;

  const dx = memoryX - originX;
  const dz = memoryZ - originZ;
  const length = Math.hypot(dx, dz);
  const forwardX = length > 0.001 ? dx / length : 0;
  const forwardZ = length > 0.001 ? dz / length : 1;
  const lateralX = -forwardZ;
  const lateralZ = forwardX;
  const sourceScale = source === "sight" ? 1 : 0.78;

  const x = memoryX + (forwardX * phase.forward + lateralX * phase.lateral) * sourceScale;
  const z = memoryZ + (forwardZ * phase.forward + lateralZ * phase.lateral) * sourceScale;
  // Keep the intended sweep direction, reducing its extent if it ends in a
  // collider. Do not invent a position from the current, unseen player.
  for(const fraction of [1,.75,.5,.25,0]){
    const tx=memoryX+(x-memoryX)*fraction,tz=memoryZ+(z-memoryZ)*fraction;
    if(canApproach(tx,tz))return Object.freeze({x:tx,z:tz,phase:phase.phase});
  }
  // A noise can originate inside a collider (e.g. a thrown stone hitting a
  // wall). Try an adjacent reachable approach instead of running at the wall.
  for(const radius of [1,2.2])for(const offset of [0,Math.PI/2,-Math.PI/2,Math.PI]){
    const heading=Math.atan2(entityX-memoryX,entityZ-memoryZ)+offset;
    const tx=memoryX+Math.sin(heading)*radius,tz=memoryZ+Math.cos(heading)*radius;
    if(canApproach(tx,tz))return Object.freeze({x:tx,z:tz,phase:"approach"});
  }
  return null;
}
