window.checkValley = () => {
  const queue = [[0, 10]],
    seen = new Set([10]);
  for (let i = 0; i < queue.length; i++) {
    const [x, z] = queue[i];
    for (const [a, b] of [
      [x + 2, z],
      [x - 2, z],
      [x, z + 2],
      [x, z - 2],
    ]) {
      let key = a * 1000 + b;
      if (!seen.has(key) && !isBlocked(a, b) && !isBlocked((a + x) / 2, (b + z) / 2)) {
        seen.add(key);
        queue.push([a, b]);
      }
    }
  }
  const missed = sites.filter(({ x, z }) => !queue.some(([a, b]) => (x - a) ** 2 + (z + 1 - b) ** 2 < 6));
  let poses = [];
  for (const phase of ["watching", "stalking", "chasing", "attacking"]) {
    entityAnimationBridge.update({ phase, elapsed: 0.4, swayTime: 0.5, delta: 0.05 });
    poses.push([phase, entityGroup.userData.animationRig.arms[0].pivot.rotation.x]);
  }
  const gates = [
    [-16, -35.7],
    [-42, -36],
    [-72, -36],
    ...sites
      .filter((p) => ["shadow-cave", "mine-cavern", "lumen-facility"].includes(p.id))
      .map((p) => [p.x, p.z - (p.kind === "cave" ? 9 : 3.8)]),
  ];
  const save = { world: createWorldSaveSnapshot(), player: createPlayerSaveSnapshot() };
  window.renderOnce();
  return {
    draws: renderer.info.render.calls,
    tracks: hasLineOfSightXZ(tracksEnd.x, tracksEnd.y, entityGroup.position.x, entityGroup.position.z),
    blockedItems: [...batteryPickups, ...firstAidPickups]
      .filter((o) => isBlocked(o.x, o.z))
      .map((o) => [o.x, o.z]),
    valid: validateCheckpoint(save),
    restore: applyCheckpoint(save),
    poses,
    cells: queue.length,
    missed,
    blockedGates: gates.filter((a) => isBlocked(...a)),
    sight: [hasLineOfSightXZ(0, 0, 0, -12), hasLineOfSightXZ(0, -33, 0, -36)],
  };
};
