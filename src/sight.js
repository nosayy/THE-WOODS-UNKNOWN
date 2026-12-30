const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
export function clearSight(colliders, PLAYER_RADIUS, fromX, fromZ, toX, toZ, include = () => true) {
  const segmentX = toX - fromX;
  const segmentZ = toZ - fromZ;
  const segmentLengthSquared = segmentX * segmentX + segmentZ * segmentZ;
  if (segmentLengthSquared < 0.001) return true;
  return !colliders.some((collider) => {
    if (!include(collider)) return false;
    if (collider.type === "box") {
      let near = 0;
      let far = 1;
      for (const [origin, direction, minimum, maximum] of [
        [fromX, segmentX, collider.minX, collider.maxX],
        [fromZ, segmentZ, collider.minZ, collider.maxZ],
      ]) {
        if (Math.abs(direction) < 0.000001) {
          if (origin < minimum || origin > maximum) {
            near = 2;
            break;
          }
          continue;
        }
        let first = (minimum - origin) / direction;
        let second = (maximum - origin) / direction;
        if (first > second) [first, second] = [second, first];
        near = Math.max(near, first);
        far = Math.min(far, second);
      }
      return near <= far && far >= 0 && near <= 1;
    }
    if (collider.type !== "circle") return false;
    const projection = clamp(
      ((collider.x - fromX) * segmentX + (collider.z - fromZ) * segmentZ) / segmentLengthSquared,
      0,
      1,
    );
    const nearestX = fromX + segmentX * projection;
    const nearestZ = fromZ + segmentZ * projection;
    const dx = collider.x - nearestX;
    const dz = collider.z - nearestZ;
    return dx * dx + dz * dz < (collider.radius - PLAYER_RADIUS * 0.35) ** 2;
  });
}
