// Obstacle-aware entity locomotion. Decision-making and world collision stay external.
export function moveEntityTowardTarget({
  x,
  z,
  targetX,
  targetZ,
  delta,
  speed,
  isBlocked,
  moveSide = 1,
  sideClock = 0,
}) {
  if (![x, z, targetX, targetZ, delta, speed, moveSide, sideClock].every(Number.isFinite)
    || typeof isBlocked !== "function" || delta <= 0 || speed < 0) {
    return { x, z, moveSide, sideClock, moved: false };
  }

  const dx = targetX - x;
  const dz = targetZ - z;
  const distance = Math.hypot(dx, dz);
  if (distance <= 0.001 || speed === 0) return { x, z, moveSide, sideClock, moved: false };

  const directionX = dx / distance;
  const directionZ = dz / distance;
  const step = Math.min(speed * delta, distance);
  const directX = x + directionX * step;
  const directZ = z + directionZ * step;

  // Sample the complete segment; at a low frame rate an endpoint alone
  // can jump through a narrow panel even though the path query was clear.
  const sweptClear=(tx,tz)=>{
    const steps=Math.max(1,Math.ceil(Math.hypot(tx-x,tz-z)/.08));
    for(let i=1;i<=steps;i++)if(isBlocked(x+(tx-x)*i/steps,z+(tz-z)*i/steps))return false;
    return true;
  };
  if (sweptClear(directX, directZ)) {
    return { x: directX, z: directZ, moveSide, sideClock, moved: true };
  }

  let nextSide = moveSide;
  let nextSideClock = sideClock - delta;
  if (nextSideClock <= 0) {
    nextSide *= -1;
    nextSideClock = 1.15;
  }

  const sideX = -directionZ * nextSide;
  const sideZ = directionX * nextSide;
  const options = [
    { x: x + (directionX * 0.35 + sideX * 0.94) * step,
      z: z + (directionZ * 0.35 + sideZ * 0.94) * step },
    { x: x + (directionX * 0.35 - sideX * 0.94) * step,
      z: z + (directionZ * 0.35 - sideZ * 0.94) * step },
  ].filter((option) => sweptClear(option.x, option.z));

  // Slide along the free axis at a convex jamb when neither diagonal fits.
  if(!options.length)for(const option of [{x:directX,z},{x,z:directZ}]){
    if(Math.hypot(option.x-x,option.z-z)>.0001&&sweptClear(option.x,option.z))options.push(option);
  }
  if (!options.length) {
    return { x, z, moveSide: nextSide, sideClock: nextSideClock, moved: false };
  }

  options.sort((left, right) =>
    Math.hypot(left.x - targetX, left.z - targetZ)
    - Math.hypot(right.x - targetX, right.z - targetZ));
  return {
    x: options[0].x,
    z: options[0].z,
    moveSide: nextSide,
    sideClock: nextSideClock,
    moved: true,
  };
}

// The host resolves collision against both living bodies, not merely the
// current combat target. An old overlapping save may move outward.
export function blocksPlayerBodyStep({x,z,nextX,nextZ,players=[],radius=.8}){
  return players.some(p=>p&&[p.x,p.z].every(Number.isFinite)
    &&Math.hypot(nextX-p.x,nextZ-p.z)<radius
    &&Math.hypot(nextX-p.x,nextZ-p.z)<=Math.hypot(x-p.x,z-p.z));
}
