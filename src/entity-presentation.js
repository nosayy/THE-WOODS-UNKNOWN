// Visual presentation for the forest entity. No AI decisions or audio ownership.
export function updateEntityAnimation(entity, { elapsed, swayTime = 0, phase = "stalking" } = {}) {
  if (!entity || !Number.isFinite(elapsed) || !Number.isFinite(swayTime)) return;
  if (phase === "watching") {
    entity.position.y = Math.sin(elapsed * 1.15) * 0.035;
    entity.rotation.y += Math.sin(swayTime * 0.8) * 0.0008;
    return;
  }
  if (phase === "stalking") {
    entity.position.y = Math.sin(elapsed * 2.2) * 0.045;
  }
}

export function updateEntityVisibility(entity, { facing = 0, hasCover = false, forceVisible = false } = {}) {
  if (!entity) return false;
  entity.visible = Boolean(forceVisible || (facing > 0.32 && !hasCover));
  return entity.visible;
}
