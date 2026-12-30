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
      !queue.some(
        ([a, b]) =>
          (x - a) ** 2 + (z + (id === "valley-outpost" || id === "watchtower" ? 4 : 1) - b) ** 2 < 6,
      ),
  );
  let poses = [];
  for (const phase of ["watching", "stalking", "chasing", "attacking"]) {
    // Test the procedural fallback independently of asynchronous imported rig loading.
    updateEntityAnimation(entityGroup, { phase, elapsed: 0.4, swayTime: 0.5 });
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

// Exercise proximity selection and real actions, skipping walks between landmarks.
window.checkCampaign = () => {
  const events = [];
  function walk(x, z) {
    touchPlaying = true;
    pressedKeys.add("KeyW");
    const start = camera.position;
    const distance = Math.hypot(x - start.x, z - start.z);
    const steps = Math.max(1, Math.ceil(distance / 0.09));
    if (distance < 0.001) {
      pressedKeys.clear();
      touchPlaying = false;
      return;
    }
    camera.lookAt(x, start.y, z);
    for (let i = 0; i < steps; i++) updateMovement(distance / steps / 3.65);
    pressedKeys.clear();
    touchPlaying = false;
    if (Math.hypot(x - start.x, z - start.z) > 0.01)
      throw Error("Walk blocked at " + [start.x, start.z] + " toward " + [x, z]);
  }
  function use(id, x, z) {
    if (isBlocked(x, z)) throw Error(id + " standing point blocked");
    if (z > 400 || (id.startsWith("cabin-") && id !== "cabin-entry-door")) walk(x, z);
    else camera.position.set(x, floorAt(x, z) + PLAYER_EYE_HEIGHT, z);
    const target = interactionSystem.update(camera.position, true);
    if (target?.id !== id || !interactionSystem.interact())
      throw Error(id + " selected " + target?.id + " " + target?.getPrompt().actionLabel);
    events.push(id);
    if (journalOpen && id !== "cabin-radio-choice") closeJournal();
  }
  use("field-notebook", 2.35, -26);
  camera.position.set(tracksEnd.x, PLAYER_EYE_HEIGHT, tracksEnd.y);
  updateFootprints(1);
  if (!tracksFollowed) throw Error("Tracks not followed");
  const home = (id, x, z) => use(id, village.x + x, village.z + z);
  home("cabin-entry-door", 0, 3.2);
  walk(village.x, village.z + 0.75);
  home("cabin-record", 1.1, 0.75);
  home("cabin-key", 1.1, 1.7);
  home("cabin-storeroom-door", 0, 0.65);
  walk(village.x, village.z - 1);
  walk(village.x, village.z + 3.4);
  const caveMouth = sites.find((p) => p.id === "shadow-cave");
  use("shadow-cave-in", caveMouth.x, caveMouth.z - 9);
  if (camera.position.z < 400) throw Error("Cave transition failed");
  const below = (id, x, z) => use(id, x, UNDERGROUND_Z + z);
  below("cave-record", -17.2, -33);
  walk(-32.2, UNDERGROUND_Z - 34.2);
  below("cave-wheel", -32.2, -32.6);
  walk(-32.2, UNDERGROUND_Z - 34.2);
  walk(-53, UNDERGROUND_Z - 34.2);
  below("bunker-record", -56.3, -36);
  below("bunker-keycard", -56.3, -33.5);
  below("bunker-lab-door", -63, -34.2);
  below("lab-report", -68.7, -36);
  below("bunker-power-console", -74, -34.2);
  below("lumen-terminal", -76, -34.2);
  below("lumen-facility-out", -72, -36);
  if (camera.position.z > 400) throw Error("Facility transition failed");
  use("watchtower-ladder", tower.x, tower.z + 4.1);
  const deckSave = JSON.parse(
    JSON.stringify({ world: createWorldSaveSnapshot(), player: createPlayerSaveSnapshot() }),
  );
  camera.position.set(0, PLAYER_EYE_HEIGHT, 11);
  if (
    !applyCheckpoint(deckSave) ||
    camera.position.y < 13 ||
    !onDeck(tower, camera.position.x, camera.position.z)
  )
    throw Error("Deck restore failed");
  if (hasLineOfSightXZ(tower.x, tower.z + 4, tower.x, tower.z + 2)) throw Error("Attack crosses deck floor");
  walk(tower.x, tower.z - 2);
  walk(tower.x, tower.z + 2.1);
  const ladder = interactionSystem.update(camera.position, true);
  if (ladder?.id !== "watchtower-ladder" || !interactionSystem.interact() || camera.position.y > 2)
    throw Error("Descent failed");
  use("signal-mast-return", tower.x + 6, tower.z - 1);
  camera.position.set(village.x, PLAYER_EYE_HEIGHT, village.z + 3.4);
  walk(village.x, village.z + 1.2);
  home("cabin-radio-return", 1.1, 1.2);
  home("cabin-radio-choice", 1.1, 1.2);
  const before = JSON.stringify({ world: createWorldSaveSnapshot(), player: createPlayerSaveSnapshot() });
  for (const choice of ["answer", "silence"]) {
    if (choice === "silence") {
      if (!applyCheckpoint(JSON.parse(before))) throw Error("Radio restore failed");
      home("cabin-radio-choice", 1.1, 1.2);
    }
    if (
      !submitRadioChoice(choice) ||
      getRadioChoiceOutcome(getCampaignUnlockedAreas()) !== choice ||
      !getCampaignUnlockedAreas().includes("story-radio-decision")
    )
      throw Error("Missing " + choice);
  }
  return events;
};

window.checkSounds = async (preview = false) => {
  const {createValleyAudio, relativePan} = await import("./valley-audio.js");
  if (relativePan(1,0,0,-1) !== 1 || relativePan(1,0,0,1) !== -1)
    throw Error("Listener orientation reversed");
  if(!await audioEngine.start()) throw Error("Audio failed to start");
  const peaks = {}, samples = [];
  for (const kind of ["hinge","timber","ladder","cable","gate","drip","relay","breath","pulse"]) {
    const rate = 24000;
    const ctx = new OfflineAudioContext(2, 3 * rate, rate);
    const foley = createValleyAudio(ctx,ctx.destination,audioEngine.noiseBuffer);
    foley.update(["drip","gate"].includes(kind) ? "cave" : "forest",0,0,false);
    foley.effect(kind,kind==="timber" ? 1 : kind==="hinge" ? -.55 : 0);
    const out = await ctx.startRendering();
    const left = out.getChannelData(0), right = out.getChannelData(1);
    let peak = 0, last = 0;
    for(let i=0;i<left.length;i++){
      peak = Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));
      if(Math.abs(left[i])+Math.abs(right[i])>.0001) last=i;
    }
    if(!(peak>.001 && peak<1)) throw Error(kind+" peak "+peak);
    if(kind==="timber" && left.some(v=>Math.abs(v)>.0001)) throw Error("Stereo leakage");
    if(kind==="drip" && last<.48*rate) throw Error("Missing cave reflections");
    peaks[kind] = peak.toFixed(3);
    if(preview) for(let i=0;i<Math.min(last+.4*rate,left.length);i++)
      samples.push(left[i], right[i]);
  }
  audioEngine.setMuted(true);
  await new Promise(resolve=>setTimeout(resolve,650));
  if(audioEngine.master.gain.value>.002) throw Error("Mute failed");
  await audioEngine.setPaused(true);
  if(audioEngine.context.state!=="suspended" || audioEngine.active) throw Error("Pause failed");
  audioEngine.setMuted(false);
  await audioEngine.setPaused(false);
  if(audioEngine.context.state!=="running" || !audioEngine.active) throw Error("Resume failed");
  await audioEngine.setPaused(true);
  return {peaks,samples};
};

window.checkRoofs = async () => {
  const { buildHouse } = await import("./world-v2/architecture.js");
  for (const kind of ["story", "valley-outpost", "fishers-camp", "hut187"]) {
    const planes = [];
    buildHouse((type,x,y,z,width,height,depth,color,yaw,tilt) => {
      if (type === "plank" && width > 3 && depth > 5 && tilt) {
        const rise = -Math.sign(x) * Math.sin(tilt) * width / 2;
        if (rise <= 0 || Math.abs(Math.abs(x) - Math.cos(tilt)*width/2) > .05)
          throw Error("Inverted or detached roof on " + kind);
        planes.push(y + rise);
      }
    },0,0,kind);
    if (planes.length !== 2 || Math.abs(planes[0]-planes[1]) > .01)
      throw Error("Mismatched ridge on " + kind);
  }
};
