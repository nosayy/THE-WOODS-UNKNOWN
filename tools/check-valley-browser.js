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
  for (const track of footprintsGroup.children) {
    const {x,y,z}=track.position;
    if (Math.abs(y-floorAt(x,z)) > .04 || isBlocked(x,z)) throw Error("Track placement invalid "+[x,y,z]);
  }
  for(const [object,minHeight,maxHeight] of [
    [notebook,.95,1.30],[fieldRecording,.9,1.30],[cabinRecord,.5,1.4],[cabinKey,.5,1.4],
    [mastReceiver,-.05,.2],[caveRecord,.5,1.4],[caveWheel,.8,1.8],
    [caveCrystal,.1,1.2],[bunkerKeycard,.5,1.6],[bunkerRecord,.5,1.6],[labReport,.5,1.6],
    [bunkerPowerConsole,.5,1.8],[lumenTerminal,.5,1.8],
  ]) {
    const {x,y,z}=object.getWorldPosition(new THREE.Vector3()), height=y-floorAt(x,z);
    if(height<minHeight || height>maxHeight) throw Error("Story object elevated/buried "+[x,y,z,height]);
  }
  const allSupplies=[...batteryPickups,...firstAidPickups];
  function approaches(pickup){
    const {x,z}=pickup.group.position;
    return [1.05,1.35,1.75,2.1].flatMap(r=>Array.from({length:16},(_,i)=>[x+Math.cos(i*Math.PI/8)*r,z+Math.sin(i*Math.PI/8)*r]))
      .filter(([a,b])=>!isBlocked(a,b)&&supplyReachable(pickup.group,a,b));
  }
  for(const pickup of allSupplies){
    const p=pickup.group.userData.placement;
    if(!p||Math.abs(pickup.group.position.y-supplyHeight(p.kind,p.x,p.z,floorAt,p))>.00001)throw Error('Supply not supported '+JSON.stringify(p));
    if(!approaches(pickup).length)throw Error('Supply not reachable '+JSON.stringify(p));
  }
  const save = { world: createWorldSaveSnapshot(), player: createPlayerSaveSnapshot() };
  if (!applyCheckpoint(save)) throw Error("Restore failed");
  const legacy=structuredClone(save);legacy.world.pickups[0].x+=5;legacy.world.pickups[0].collected=true;
  legacy.world.medkits[0].z+=8;
  legacy.world.pickups.push({x:-2,z:5,collected:false,countsForQuest:false});
  if(!applyCheckpoint(legacy)||!batteryPickups[0].collected||batteryPickups[0].x!==fixedSupplies.batteries[0].x||firstAidPickups[0].z!==fixedSupplies.medkits[0].z)throw Error('Supply checkpoint migration failed');
  const drop=batteryPickups.at(-1);
  if(drop.x!==-2||drop.z!==5||Math.abs(drop.group.position.y-supplyHeight('battery',-2,5,floorAt,null))>1e-6)throw Error('Dropped battery migration failed');
  legacy.world.pickups.at(-1).x=fixedSupplies.batteries[0].x;legacy.world.pickups.at(-1).z=fixedSupplies.batteries[0].z;
  if(!applyCheckpoint(legacy)||isBlocked(drop.x,drop.z)||Math.hypot(drop.x-fixedSupplies.batteries[0].x,drop.z-fixedSupplies.batteries[0].z)>1.7)throw Error('Legacy drop inside crate not recovered');
  if(!applyCheckpoint(save))throw Error('Original supplies restore failed');
  if(!drop.collected||drop.group.parent)throw Error('Restoring an earlier checkpoint duplicated a dropped item');
  for(const [pickup,id,itemId] of [[batteryPickups[0],'battery-0','flashlight-battery'],[firstAidPickups[0],'first-aid-0','first-aid-kit']]){
    const count=()=>inventory.getSnapshot().slots.filter(s=>s?.itemId===itemId).reduce((n,s)=>n+s.quantity,0);
    const before=count(),priorProgress=questManager.getSnapshot().side.progress;
    const spot=approaches(pickup).find(([x,z])=>{
      camera.position.set(x,floorAt(x,z)+PLAYER_EYE_HEIGHT,z);
      return interactionSystem.update(camera.position,true)?.id===id;
    });
    if(!spot||!interactionSystem.interact()||!pickup.collected||count()!==before+1||interactionSystem.interact())throw Error('Supply collection failed '+id);
    if(questManager.getSnapshot().side.progress!==priorProgress+(id==='battery-0'?1:0))throw Error('Supply quest progress wrong '+id);
    if(!applyCheckpoint(save)||pickup.collected||count()!==before)throw Error('Supply collection checkpoint failed '+id);
  }
  interactionSystem.update(camera.position,false);
  // A pre-station checkpoint could contain the player at the old ground prop.
  for(const s of INTRO_STATIONS){
    const legacy={world:structuredClone(save.world),player:structuredClone(save.player)};
    legacy.player.transform.position=[s.x,floorAt(s.x,s.z)+1.68,s.z];
    if(!applyCheckpoint(legacy)||isBlocked(camera.position.x,camera.position.z)||
      Math.hypot(camera.position.x-s.x,camera.position.z-s.z)>1.5)
      throw Error("Intro station legacy checkpoint not resolved "+s.id);
  }
  if(!applyCheckpoint(save))throw Error("Restore failed after intro regression");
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
  const wasStarted=sceneStarted;sceneStarted=true;
  window.renderOnce();sceneStarted=wasStarted;
  return {
    draws: renderer.info.render.calls,
    tracks: hasLineOfSightXZ(tracksEnd.x, tracksEnd.y, entityGroup.position.x, entityGroup.position.z),
    blockedItems: [...batteryPickups, ...firstAidPickups]
      .filter((o) => !approaches(o).length)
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

// Exercise real movement and interaction through the entire campaign.
window.checkCampaign = async (includeInvestigation=false) => {
  const {createGridNavigator} = await import("./entities/entity-navigation.js");
  const {bridges} = await import("./world/valley.js");
  const navigationBlocked=(x,z)=>[[0,0],[.22,0],[-.22,0],[0,.22],[0,-.22]].some(([dx,dz])=>isBlocked(x+dx,z+dz));
  const nav = createGridNavigator({isBlocked:navigationBlocked,worldLimit:540,cellSize:.75,maxExpandedNodes:500000});
  let walkedMeters=0;
  const storyCues=[];
  let trackReturn=false,returnElapsed=0;
  const relaySignals=new Map();
  function expectCue(id) {
    const wasStarted=sceneStarted;
    sceneStarted=touchPlaying=true;
    const before=storySuspense.snapshot().played.length;
    const gameplay=()=>JSON.stringify([cabinState.getSnapshot(),caveState.getSnapshot(),bunkerState.getSnapshot(),getCampaignUnlockedAreas(),healthSystem.getSnapshot(),flashlightCharge,entityPerception.getSnapshot()]);
    const beforeGameplay=gameplay();
    const lamp=()=>id==="cabin-knock"?cabinLight.intensity:id==="lumen-sag"?bunkerLightMaterial.color.g:id==="mast-static"?mastBeaconLight.intensity:1;
    const baseline=id==="cabin-knock"?4.7:lamp();
    let played=false,dimmed=false,normal=false;
    for(let i=0;i<165;i++){
      const frame=updateStorySuspense(.1);
      if(frame.started===id)played=true;
      if(frame.cue===id&&frame.dim<.8&&lamp()<baseline*.85)dimmed=true;
      if(played&&!frame.cue&&frame.dim===1&&Math.abs(lamp()-baseline)<.001)normal=true;
    }
    touchPlaying=false;sceneStarted=wasStarted;
    if(gameplay()!==beforeGameplay)throw Error("Story cue changed gameplay "+id);
    if(!played||storySuspense.snapshot().played.length!==before+1||!normal||(id!=="cave-steps"&&!dimmed))
      throw Error("Story cue failed "+id+" "+JSON.stringify(storySuspense.snapshot()));
    storyCues.push(id);
  }
  let crossings=0;
  const storyHints = [];
  function hint(expected) {
    const actual=objectiveText.textContent;
    if (actual!==expected) throw Error("Story guidance missing " + expected + ": " + actual);
    storyHints.push(actual);
  }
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
    for (let i = 0; i < steps; i++) {
      const dt=distance/steps/3.65;
      updateMovement(dt);
      if(trackReturn){
        returnElapsed+=dt;
        const frame=updateStorySuspense(dt,returnElapsed);
        if(frame.started)storyCues.push(frame.started);
        if(RETURN_CUE_IDS.includes(frame.cue)){
          const box=returnRelays.pieces.get(frame.cue);
          if(box?.group.visible)relaySignals.set(frame.cue,Math.max(relaySignals.get(frame.cue)??0,box.gain));
        }
      }
    }
    pressedKeys.clear();
    touchPlaying = false;
    walkedMeters += distance;
    if (Math.hypot(x - start.x, z - start.z) > 0.01)
      throw Error("Walk blocked at " + [start.x, start.z] + " toward " + [x, z]);
  }
  function travel(x,z) {
    const start=camera.position;
    if (!nav.hasClearPath(start.x,start.z,x,z)) {
      nav.invalidate();
      const path=nav.findPath(start.x,start.z,x,z);
      if (!path.length) throw Error("No campaign route "+[start.x,start.z,x,z]);
      for(const point of path) walk(point.x,point.z);
    }
    walk(x,z);
  }
  function use(id, x, z) {
    if (isBlocked(x, z)) throw Error(id + " standing point blocked");
    if ((z > 400 && x>=-64) || (id.startsWith("cabin-") && id !== "cabin-entry-door")) walk(x, z);
    else travel(x,z);
    const target = interactionSystem.update(camera.position, true);
    if (target?.id !== id || !interactionSystem.interact())
      throw Error(id + " selected " + target?.id + " " + target?.getPrompt().actionLabel);
    events.push(id);
    if(journalOpen&&!journalParagraphs[2].hidden)throw Error("Unrelated repeated text on "+id);
    if (journalOpen && id !== "cabin-radio-choice") closeJournal();
  }
  function investigate(index){
    if(!includeInvestigation)return;
    const site=investigationPositions[index];
    const {x,z}=site.approach;
    const oldReward=JSON.stringify(evidenceArchive.getSnapshot().objectives["field-archivist"]);
    if(index===2){walk(camera.position.x,UNDERGROUND_Z-34.2);walk(x,UNDERGROUND_Z-34.2);walk(x,z);}
    else if(index===3)walk(x,z); // deck footprint is blocked to ground navigation
    else travel(x,z);
    if(index===3?!onDeck(tower,x,z):isBlocked(x,z))throw Error("Investigation approach blocked "+site.id);
    if(!canReadInvestigation(site))throw Error("Investigation approach unavailable "+site.id+" "+camera.position.toArray());
    if(!investigationArt.get(site.id).visible)throw Error("Investigation prop missing "+site.id);
    if(index===3){
      const target=interactionSystem.update(camera.position,true);
      if(target?.id!==site.id||!interactionSystem.interact()||!journalOpen)throw Error("Tower log unreachable");
      events.push(site.id);closeJournal();
    }else use(site.id,x,z);
    if(!evidenceArchive.getSnapshot().discoveredEvidence.includes(site.id)||investigationArt.get(site.id).visible)throw Error("Investigation did not collect "+site.id);
    if(JSON.stringify(evidenceArchive.getSnapshot().objectives["field-archivist"])!==oldReward)throw Error("Optional evidence changed original archivist reward");
    if(index===2)walk(x,UNDERGROUND_Z-34.2);
  }
  // Actual movement on the new fishing landing and both existing crossings.
  const waterSave={world:structuredClone(createWorldSaveSnapshot()),player:structuredClone(createPlayerSaveSnapshot())};
  const pier=FISHER_PIER;
  camera.position.set(pier.pathStartX,floorAt(pier.pathStartX,pier.pathStartZ)+PLAYER_EYE_HEIGHT,pier.pathStartZ);
  if(isBlocked(camera.position.x,camera.position.z))throw Error('Pier trailhead obstructed');
  travel(pier.minX+.5,pier.z);walk(pier.maxX-.6,pier.z);
  if(Math.abs(camera.position.y-(pier.height+PLAYER_EYE_HEIGHT))>.03)throw Error('Pier deck height mismatched');
  // Try moving sideways off the deep-water section; collision must hold.
  camera.lookAt(camera.position.x,camera.position.y,pier.z+4);touchPlaying=true;pressedKeys.add('KeyW');
  for(let i=0;i<80;i++)updateMovement(.02);
  pressedKeys.clear();touchPlaying=false;
  if(!onFishingPier(camera.position.x,camera.position.z))throw Error('Walked off the deep-water pier');
  walk(pier.maxX-.6,pier.z);walk(pier.minX+.5,pier.z);
  const other=bridges[1],from=bridgePoint(other,-14,0),to=bridgePoint(other,14,0);
  camera.position.set(from.x,floorAt(from.x,from.z)+PLAYER_EYE_HEIGHT,from.z);walk(to.x,to.z);
  const waterWalk=Math.round(walkedMeters);walkedMeters=0;
  if(!applyCheckpoint(waterSave))throw Error('Water preview checkpoint failed');
  hint("Preskúmať opustený tábor");
  // Existing open paths, physical tent/hearth and old saves inside new props.
  for(const [x,z] of [[2.35,-25.35],[4.65,-30.25],[3.7,-29.8],[5,-32.5]])if(isBlocked(x,z))throw Error("Camp approach blocked "+[x,z]);
  for(const prop of [INTRO_CAMP.tent,INTRO_CAMP.hearth,INTRO_CAMP.cargo,INTRO_CAMP.stool]){
    if(!isBlocked(prop.x,prop.z))throw Error("Camp solid not blocked");
    const legacy={world:structuredClone(createWorldSaveSnapshot()),player:structuredClone(createPlayerSaveSnapshot())};
    legacy.player.transform.position=[prop.x,floorAt(prop.x,prop.z)+1.68,prop.z];
    if(!applyCheckpoint(legacy)||isBlocked(camera.position.x,camera.position.z)||Math.hypot(camera.position.x-prop.x,camera.position.z-prop.z)>2.5)throw Error("Camp legacy position did not recover");
  }
  camera.position.set(0,floorAt(0,11)+1.68,11);
  const beforeIntro={world:structuredClone(createWorldSaveSnapshot()),player:structuredClone(createPlayerSaveSnapshot())};
  use("field-notebook",2.35,-25.35);
  hint("Zistiť, kam vedú stopy");
  use("field-recording-01",4.65,-30.25);
  if(notebook.parent||fieldRecording.parent)throw Error("Collected field evidence still visible");
  // Restoring an earlier checkpoint must re-enable the notebook interaction.
  if(!applyCheckpoint(beforeIntro)||notebook.parent!==scene||fieldRecording.parent!==scene)
    throw Error("Field evidence did not restore");
  use("field-notebook",2.35,-25.35);
  use("field-recording-01",4.65,-30.25);
  if(notebook.parent||fieldRecording.parent)throw Error("Restored field evidence not collectible");
  events.splice(0,2);
  for (const [x,z] of footprintPairs) travel(x,z);
  travel(tracksEnd.x,tracksEnd.y);
  updateFootprints(1);
  if (!tracksFollowed) throw Error("Tracks not followed");
  hint("Preveriť Podhorie");
  const home = (id, x, z) => use(id, village.x + x, village.z + z);
  travel(village.x,village.z+3.4);
  home("cabin-entry-door", 0, 3.2);
  walk(village.x, village.z + 0.75);
  home("cabin-record", 1.1, 0.75);
  expectCue("cabin-knock");
  hint("Dostať sa do skladu");
  home("cabin-tool",-1.7,.75);
  hint("Dostať sa do skladu");
  home("cabin-case-latch",1.1,1.7);
  home("cabin-case-lid",1.1,1.7);
  for(let i=0;i<8;i++)updateCabinPuzzleVisual(.1);
  home("cabin-key", 1.1, 1.7);
  home("cabin-storeroom-door", 0, 0.65);
  walk(village.x, village.z - 1);
  home("cabin-route-map",-1.5,-.72);
  hint("Preskúmať Jaskyňu tieňov");
  walk(village.x, village.z - 1);
  walk(village.x, village.z + 3.4);
  investigate(0);
  const caveMouth = sites.find((p) => p.id === "shadow-cave");
  const bridge=bridges[0], dx=Math.sin(bridge.angle), dz=-Math.cos(bridge.angle);
  travel(bridge.x+14*dx,bridge.z+14*dz);
  walk(bridge.x-14*dx,bridge.z-14*dz);
  crossings++;
  hint("Preskúmať Jaskyňu tieňov");
  use("shadow-cave-in", caveMouth.x, caveMouth.z - 9);
  if (camera.position.z < 400) throw Error("Cave transition failed");
  const below = (id, x, z) => use(id, x, UNDERGROUND_Z + z);
  // Simulate a v2 checkpoint saved before the mining log had a physical stand.
  const oldStandSave=JSON.parse(JSON.stringify({world:createWorldSaveSnapshot(),player:createPlayerSaveSnapshot()}));
  oldStandSave.player.transform.position=[-17.2,PLAYER_EYE_HEIGHT,UNDERGROUND_Z-32.45];
  if(!applyCheckpoint(oldStandSave)||isBlocked(camera.position.x,camera.position.z)||
      Math.hypot(camera.position.x+17.2,camera.position.z-UNDERGROUND_Z+32.45)>1.5)
    throw Error("Old checkpoint at mining stand not relocated safely");
  below("cave-record", -17.2, -33.25);
  hint("Preniknúť do bunkra");
  investigate(1);
  walk(-32.2, UNDERGROUND_Z - 34.2);
  expectCue("cave-steps");
  below("cave-wheel", -32.2, -32.6);
  walk(-32.2, UNDERGROUND_Z - 34.2);
  below("cave-crystal",-40.2,-34.2);
  walk(-53, UNDERGROUND_Z - 34.2);
  below("bunker-record", -56.3, -36);
  hint("Získať prístup do laboratória");
  below("bunker-keycard", -56.3, -33.5);
  below("bunker-lab-door", -63, -34.2);
  hint("Objasniť výskum projektu LUMEN");
  below("lab-report", -68.7, -36);
  hint("Obnoviť núdzové napájanie");
  investigate(2);
  const facilityLamps=bunker.children.filter(o=>o.isPointLight);
  if(facilityLamps.length!==5||facilityLamps.some(o=>o.intensity!==facilityLighting(false).intensity)||lumenTerminalScreenMaterial.map)throw Error("LUMEN circuit lit before power");
  const action=id=>{const p=LUMEN_ACTIONS[id];below(id,p.x,p.z);};
  travel(LUMEN_ACTIONS["bunker-power-console"].x,UNDERGROUND_Z+LUMEN_ACTIONS["bunker-power-console"].z);
  if(setBunkerPowerRestored()||bunkerState.getSnapshot().powerRestored)throw Error("Power bypass accepted");
  action("lumen-module");
  const circuitSave=JSON.parse(JSON.stringify({world:createWorldSaveSnapshot(),player:createPlayerSaveSnapshot()}));
  action("lumen-module-socket");action("lumen-route-quiet");action("bunker-power-console");
  if(!bunkerState.getSnapshot().powerRestored||getLumenCircuit().route!=="quiet"||facilityLamps.some(o=>Math.abs(o.intensity-facilityLighting(true).intensity*circuitEffects("quiet").lighting)>.001))throw Error("Quiet route failed");
  if(!applyCheckpoint(circuitSave)||!getLumenCircuit().moduleRecovered||getLumenCircuit().moduleMounted||getLumenCircuit().route!==null)throw Error("Module checkpoint restore failed");
  action("lumen-route-bright");action("lumen-module-socket");action("bunker-power-console");
  hint("Zrekonštruovať posledný prenos");
  const expectedLight=facilityLighting(true).intensity*circuitEffects("bright").lighting;
  if(facilityLamps.some(o=>Math.abs(o.intensity-expectedLight)>.001)||lumenTerminalScreenMaterial.map!==lumenScreenMap)throw Error("LUMEN restored circuit did not light");
  expectCue("lumen-sag");
  if(facilityLamps.some(o=>Math.abs(o.intensity-expectedLight)>.001))throw Error("LUMEN power did not restore after story cue");
  below("lumen-terminal", -75.4, -34.2);
  hint("Overiť signál pri strážnej veži");
  below("lumen-facility-out", -71.6, -35.6);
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
  investigate(3);
  walk(tower.x, tower.z + 2.1);
  const ladder = interactionSystem.update(camera.position, true);
  if (ladder?.id !== "watchtower-ladder" || !interactionSystem.interact() || camera.position.y > 2)
    throw Error("Descent failed");
  use("signal-mast-return", tower.x + 6, tower.z - 1);
  hint("Preskúmať nový prenos v Podhorí");
  expectCue("mast-static");
  // Walk the original return path directly, not via a new waypoint. Passive
  // repeaters must be mounted inside pre-existing tree obstacles and animate
  // without changing world milestones, evidence, or adding a required stop.
  const beforeReturn=JSON.stringify(createWorldSaveSnapshot());
  const returnStart=walkedMeters;
  if(returnRelayMounts.length!==2||returnRelayMounts.some(p=>!valley.obstacles.contains(p.x,p.z)))throw Error("Return repeater is not physically secured to its original tree");
  const previousStarted=sceneStarted;sceneStarted=true;trackReturn=true;
  travel(village.x, village.z + 3.4);
  walk(village.x, village.z + 1.2);
  trackReturn=false;sceneStarted=previousStarted;
  const returnDistance=Math.round(walkedMeters-returnStart);
  if(JSON.stringify(createWorldSaveSnapshot())!==beforeReturn)throw Error("Passive return cue changed shared world");
  if(!RETURN_CUE_IDS.every(id=>storyCues.includes(id)&&relaySignals.get(id)>.55))throw Error("Original route missed visible return signal: "+JSON.stringify({storyCues,signals:[...relaySignals],mounts:returnRelayMounts}));
  home("cabin-radio-return", 1.1, 1.2);
  hint("Rozhodnúť o odpovedi na signál");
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
    hint("Spojenie ukončené");
    if(!journalOpen||journalKind!=='ending'||journalTitle.textContent!==campaignEnding(choice).title
      ||journalParagraphs[2].hidden===includeInvestigation)throw Error('Missing distinct ending '+choice);
    if(includeInvestigation!==getCampaignUnlockedAreas().includes(INVESTIGATION_FILED))throw Error("Dossier result was not frozen");
    if(includeInvestigation&&!journalParagraphs[2].textContent.includes("Marta"))throw Error("Dossier conclusion not shown");
    closeJournal();
    // Distinct, persistent physical meter readout, derived from the exact
    // existing decisions. No need to click another interactable or wait.
    const first=cabinRadioMeter.state;
    if(choice==="answer"&&(!first.lit||first.rx<.5||first.tx<.25))throw Error("Answer did not energize both physical radio needles");
    if(choice==="silence"&&(first.lit||first.rx!==-1||first.tx!==-1))throw Error("Silence did not return physical radio needles to zero");
  }
  const evidence=evidenceArchive.getSnapshot().discoveredEvidence;
  if(includeInvestigation){
    if(!INVESTIGATION_IDS.every(id=>evidence.includes(id)))throw Error("Missing investigation sources");
    renderEvidenceArchive();
    if(!evidenceArchiveList.textContent.includes("Overený záchranný protokol")||evidenceArchiveList.querySelectorAll('.evidence-archive-entry[data-evidence-id^="investigation-"]').length!==4||evidenceArchiveProgress.textContent.includes("/"))throw Error("Missing post-ending archive");
  }
  if (!CORE_EVIDENCE_IDS.every(id=>evidence.includes(id))) throw Error("Missing archive evidence "+CORE_EVIDENCE_IDS.filter(id=>!evidence.includes(id)));
  if (!caveState.getSnapshot().crystalFound) throw Error("Mineral not collected");
  const saved=JSON.parse(JSON.stringify({world:createWorldSaveSnapshot(),player:createPlayerSaveSnapshot()}));
  if(!applyCheckpoint(saved)||storySuspense.snapshot().played.length!==6||cabinRadioMeter.state.lit)throw Error("Suspense/physical meter checkpoint restore failed");
  return {events,walkedMeters:Math.round(walkedMeters),crossings,storyHints,evidence,storyCues,waterWalk,returnDistance,returnSignals:[...relaySignals]};
};

window.checkSounds = async (preview = false) => {
  const {createValleyAudio, relativePan} = await import("./audio/valley-audio.js");
  if (relativePan(1,0,0,-1) !== 1 || relativePan(1,0,0,1) !== -1)
    throw Error("Listener orientation reversed");
  if(!await audioEngine.start()) throw Error("Audio failed to start");
  const peaks = {}, samples = [];
  for (const kind of ["hinge","timber","ladder","cable","gate","drip","relay","breath","pulse","story-knock","story-steps","story-relay","story-static"]) {
    const rate = 24000;
    const ctx = new OfflineAudioContext(2, 3 * rate, rate);
    const foley = createValleyAudio(ctx,ctx.destination,audioEngine.effectNoiseBuffer??audioEngine.noiseBuffer);
    foley.update(["drip","gate"].includes(kind) ? "cave" : "forest",0,0,false);
    foley.effect(kind,kind==="timber" ? 1 : kind==="story-knock" ? -1 : kind==="hinge" ? -.55 : 0);
    const out = await ctx.startRendering();
    const left = out.getChannelData(0), right = out.getChannelData(1);
    let peak = 0, last = 0;
    for(let i=0;i<left.length;i++){
      peak = Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));
      if(Math.abs(left[i])+Math.abs(right[i])>.0001) last=i;
    }
    if(!(peak>.001 && peak<1)) throw Error(kind+" peak "+peak);
    if(kind==="timber" && left.some(v=>Math.abs(v)>.0001)) throw Error("Stereo leakage");
    if(kind==="story-knock" && right.some(v=>Math.abs(v)>.0001)) throw Error("Story cue pan reversed");

    peaks[kind] = peak.toFixed(3);
    if(preview) for(let i=0;i<Math.min(last+.4*rate,left.length);i++)
      samples.push(left[i], right[i]);
  }
  // Measure the actual delayed wet send with a repeatable, short input.
  // Random-drip length is not a reliable echo detector near the noise floor.
  const echoCtx=new OfflineAudioContext(2,24000,24000);
  const echoFoley=createValleyAudio(echoCtx,echoCtx.destination,audioEngine.effectNoiseBuffer??audioEngine.noiseBuffer);
  echoFoley.update("cave",0,0,false);
  const pulse=echoCtx.createOscillator(),pulseGain=echoCtx.createGain();
  pulse.frequency.value=900;pulseGain.gain.setValueAtTime(0,0);pulseGain.gain.setValueAtTime(.18,.35);pulseGain.gain.setValueAtTime(0,.38);pulse.connect(pulseGain);echoFoley.route(pulseGain);
  pulse.start(0);pulse.stop(.99);
  const echo=await echoCtx.startRendering(),leftEcho=echo.getChannelData(0),rightEcho=echo.getChannelData(1);
  let echoPeak=0;
  for(let i=Math.round(.43*24000);i<Math.round(.72*24000);i++)echoPeak=Math.max(echoPeak,Math.abs(leftEcho[i]),Math.abs(rightEcho[i]));
  if(!(echoPeak>.001&&echoPeak<.18))throw Error("Cave reflection missing: "+echoPeak);
  peaks.echo=echoPeak.toFixed(3);
  // Set the target before the bank is guaranteed ready and wait for the real
  // crossfade, not a guessed network/decode duration.
  audioEngine.updateWaterAmbience(waterAmbienceGain(0));
  await audioEngine.recordedAmbienceReady;
  await new Promise(resolve=>setTimeout(resolve,800));
  const waterLevel=audioEngine.recordedWater?audioEngine.recordedWaterGain.gain.value/1.6:audioEngine.waterGain.gain.value;
  if(waterLevel<.14||waterLevel>.19)throw Error('Water ambience did not fade in');
  audioEngine.updateWaterAmbience(waterAmbienceGain(20));
  await new Promise(resolve=>setTimeout(resolve,1000));
  if(Math.max(audioEngine.waterGain.gain.value,audioEngine.recordedWaterGain?.gain.value??0)>.008)throw Error('Water ambience did not fade out');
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
  const { buildHouse } = await import("./world/architecture.js");
  for (const kind of ["story", "valley-outpost", "fishers-camp", "hut187"]) {
    const planes = [];
    buildHouse((type,x,y,z,width,height,depth,color,yaw,tilt) => {
      if ((type === "arch-roof-base" || type === "arch-roof-base-metal") && width > 3 && depth > 5 && tilt) {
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

window.debugCabinState=()=>({inCabin:inCabinFrontRoom(),open:cabinState.getSnapshot().entryDoorOpen,entityOutside:entityGroup.position.z>village.z+3});

window.debugStoryPreview=()=>{
  const id=storyPreview?.id;
  const previous=JSON.stringify({played:storySuspense.snapshot(),areas:getCampaignUnlockedAreas(),health:healthSystem.getSnapshot(),bunker:bunkerState.getSnapshot(),cabin:cabinState.getSnapshot()});
  let started=false,restored=false;
  for(let i=0;i<35;i++){
    const f=updateStorySuspense(.1);
    started ||= f.started===id;
    restored ||= started&&!f.cue&&f.dim===1;
  }
  const after=JSON.stringify({played:storySuspense.snapshot(),areas:getCampaignUnlockedAreas(),health:healthSystem.getSnapshot(),bunker:bunkerState.getSnapshot(),cabin:cabinState.getSnapshot()});
  return {id,started,restored,unchanged:previous===after};
};

window.debugNaturalPatrol=()=>encounterPacing.snapshot().remaining>=17&&entityAI.getSnapshot().state==="retreating"&&entityGroup.visible;

window.debugCaveArt=()=>({x:camera.position.x,z:camera.position.z,blocked:isBlocked(camera.position.x,camera.position.z),flashlight:flashlightOn,cave:caveState.getSnapshot(),bunker:bunkerState.getSnapshot(),areas:getCampaignUnlockedAreas()});
