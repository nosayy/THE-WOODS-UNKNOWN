// Visual presentation for the forest entity. No AI decisions or audio ownership.
export function updateEntityAnimation(entity, { elapsed, swayTime = 0, strength, phase = "stalking" } = {}) {
  if (!entity || !Number.isFinite(elapsed) || !Number.isFinite(swayTime)) return;
  const rig = entity.userData?.animationRig;
  const breath = Math.sin(elapsed * 1.35);
  const gaitSpeed = phase === "chasing" ? 5.2 : 3.1;
  const gait = Math.sin(elapsed * gaitSpeed);
  const secondaryGait = Math.sin(elapsed * gaitSpeed + Math.PI);

  if (phase === "watching") {
    entity.position.y = Math.sin(elapsed * 1.15) * 0.035;
    // Gameplay or the host owns yaw. Only animate local joints.
    if (rig) {
      rig.head.rotation.y = Math.sin(swayTime * 0.55) * 0.045;
      rig.head.rotation.x = Math.sin(swayTime * 0.7) * 0.018;
      rig.arms.forEach(({ pivot, side }) => {
        pivot.rotation.x = Math.sin(swayTime * 0.9 + side) * 0.018;
        pivot.rotation.z = side * -0.13;
      });
      rig.legs.forEach(({ pivot }) => {
        pivot.rotation.x = 0;
        pivot.rotation.z = 0;
      });
    }
    return;
  }

  if (phase === "attacking") {
    const strike = strength ?? (1 + Math.sin(elapsed * 8.5)) / 2;
    entity.position.y = Math.max(0, strike) * 0.035;
    if (rig) {
      rig.head.rotation.x = -0.08 - Math.max(0, strike) * 0.12;
      rig.head.rotation.y = 0;
      rig.arms.forEach(({ pivot, side }) => {
        pivot.rotation.x = -0.48 - Math.max(0, strike) * 0.34;
        pivot.rotation.z = side * (-0.13 + Math.max(0, strike) * 0.08);
      });
      rig.legs.forEach(({ pivot, side }) => {
        pivot.rotation.x = 0;
        pivot.rotation.z = side * -0.025;
      });
    }
    return;
  }

  if (phase === "stalking" || phase === "chasing") {
    const movementIntensity = phase === "chasing" ? 0.14 : 0.105;
    entity.position.y = Math.sin(elapsed * (phase === "chasing" ? 3.8 : 2.2)) * 0.025;
    if (rig) {
      rig.head.rotation.x = Math.sin(elapsed * 1.1) * 0.018;
      rig.head.rotation.y = Math.sin(elapsed * 0.72) * 0.025;
      rig.arms.forEach(({ pivot, side }) => {
        pivot.rotation.x = (side === -1 ? gait : secondaryGait) * movementIntensity;
        pivot.rotation.z = side * -0.13;
      });
      rig.legs.forEach(({ pivot, side }) => {
        pivot.rotation.x = (side === -1 ? secondaryGait : gait) * movementIntensity * 0.72;
        pivot.rotation.z = 0;
      });
    }
    return;
  }

  entity.position.y = breath * 0.012;
  if (rig) {
    rig.head.rotation.x = breath * 0.01;
    rig.arms.forEach(({ pivot, side }) => {
      pivot.rotation.x = breath * 0.012;
      pivot.rotation.z = side * -0.13;
    });
  }
}

export function updateEntityVisibility(entity, { facing = 0, hasCover = false, forceVisible = false } = {}) {
  if (!entity) return false;
  entity.visible = Boolean(forceVisible || (facing > 0.32 && !hasCover));
  return entity.visible;
}
