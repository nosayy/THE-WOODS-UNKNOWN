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
  const missed = sites.filter(
    ({ x, z, id }) =>
      !queue.some(([a, b]) => (x - a) ** 2 + (z + (id === "valley-outpost" ? 4 : 1) - b) ** 2 < 6),
  );
  let poses = [];
  for (const phase of ["watching", "stalking", "chasing", "attacking"]) {
    entityAnimationBridge.update({ phase, elapsed: 0.4, swayTime: 0.5, delta: 0.05 });
    poses.push([phase, entityGroup.userData.animationRig.arms[0].pivot.rotation.x]);
  }
  const gates = [
    [-16, UNDERGROUND_Z - 35.7],
    [-42, UNDERGROUND_Z - 36],
    [-72, UNDERGROUND_Z - 36],
    ...sites
      .filter((p) => ["shadow-cave", "mine-cavern", "lumen-facility"].includes(p.id))
      .map((p) => [p.x, p.z - (p.kind === "cave" ? 9 : 3.8)]),
  ];
  const destinations = [
    notebook.position,
    fieldRecording.position,
    tracksEnd,
    cabinEntryDoorPosition,
    mastReceiver.position,
    ...Array.from(coopPuzzlePlates.values(), (p) => p.group.position),
  ];
  for (const { x, z, y } of destinations)
    if (!queue.some(([a, b]) => (x - a) ** 2 + ((z ?? y) - b) ** 2 < 6)) missed.push({ x, z, y });
  const save = { world: createWorldSaveSnapshot(), player: createPlayerSaveSnapshot() };
  if (!applyCheckpoint(save)) throw Error("Restore failed");
  for (const item of [
    caveRecord,
    caveWheel,
    caveCrystal,
    bunkerKeycard,
    bunkerRecord,
    labReport,
    lumenTerminal,
  ]) {
    if (item.getWorldPosition(new THREE.Vector3()).z < 400) throw Error("Underground item lost parent");
  }
  for (const [toggle, x, z] of [
    [setCaveGateVisual, -34.8, UNDERGROUND_Z - 34.2],
    [setBunkerLabDoorVisual, -64, UNDERGROUND_Z - 34.2],
    [setCoopGateOpen, tower.x, tower.z + 9],
    [(open) => setCabinDoorVisual("entry", open), village.x, village.z + 2.45],
  ]) {
    if (!isBlocked(x, z)) throw Error("Closed gate passable at " + x);
    toggle(true);
    if (isBlocked(x, z)) throw Error("Open gate blocked at " + x);
    toggle(false);
  }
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
    sight: [
      hasLineOfSightXZ(0, 0, 0, -12),
      hasLineOfSightXZ(village.x, village.z + 4, village.x, village.z + 1),
    ],
  };
};
