// Exposed only by the two-browser harness (never loaded by the normal index).
window.netState=()=>({
  profile:runProfile,tuning:runTuning,cellarSupply:{battery:{...workshopLayout[INTERIOR.cellarBattery].point},medkit:{...workshopLayout[INTERIOR.cellarMedkit].point},art:[cellarArt.battery.position.x+CELLAR.x,cellarArt.medkit.position.x+CELLAR.x]},connected:coopConnected,started:sceneStarted,playing:touchPlaying,paused:!pauseMenu.hidden,
  role:coopController?.getSnapshot().role,session:coopController?.getSnapshot().session?.state,
  world:coopWorldState?.getSnapshot(),pending:[...pendingWorldTargets],remote:remoteSnapshotBuffer.sample(),latest:remoteSnapshotBuffer.latest(),
  cabin:cabinState.getSnapshot(),caseLidReady:cabinPuzzleArt.lidReady(),stones:getStoneState(),stoneSynced:!isStoneGuest()||guestStoneState!==null,stoneGuestFlight:stoneFlights[1].flight,remoteVisible:remotePlayerRoot.visible,puzzle:latestCoopPuzzleSnapshot,revive:latestCoopReviveSnapshot,
  hp:healthSystem.getSnapshot().current,local:camera.position.toArray(),attack:entityAttackSequence.getSnapshot().phase,entityTargetSlot,entityRemote:remoteEntityBuffer.sample(),
  doorBlocked:isBlocked(village.x,village.z+2.45),gateBlocked:isBlocked(tower.x,tower.z+9),
});
window.netFastFrames=()=>{renderer.render=()=>{};};
window.netStep=(n=3)=>{
  clock.getDelta=()=>.05;
  for(let i=0;i<n;i++)window.renderOnce();
};
window.netPlace=(location)=>{
  let x,z;
  if(location==="cabin-out"){x=village.x;z=village.z+3.2;}
  else if(location==="cabin-jamb"){x=(cabinEntryDoorCollider.minX+cabinEntryDoorCollider.maxX)/2;z=(cabinEntryDoorCollider.minZ+cabinEntryDoorCollider.maxZ)/2;}
  else if(location==="field-notebook"){x=notebookStation.x;z=notebookStation.z+1.35;}
  else if(location==="cabin-record"){x=village.x+1.1;z=village.z+.75;}
  else if(LUMEN_ACTIONS[location]){const p=LUMEN_ACTIONS[location];x=p.x;z=UNDERGROUND_Z+p.z;}
  else if(location==="radio"){x=village.x+1.1;z=village.z+1.2;}
  else if(location==="hide-bed"){const s=hideSpots.find(s=>s.id==="hide-podhorie-bed");x=s.entry.x;z=s.entry.z;}
  else if(location==="cabin-key"||location==="cabin-case"){x=village.x+1.1;z=village.z+1.7;}
  else if(location==="cabin-tool"){x=village.x-1.7;z=village.z+.75;}
  else if(location==="cabin-store"){x=village.x;z=village.z+.65;}
  else if(location==="cabin-route"){x=village.x-1.5;z=village.z-.72;}
  else if(location==="relay"){const p=COOP_RELAY_STATIONS[coopController.getSnapshot().localPlayerSlot];x=p.x;z=UNDERGROUND_Z+p.z+p.side*.8;}
  else if(location==="plate"){const p=coopPuzzlePlates.get(coopController.getSnapshot().localPlayerSlot).group.position;x=p.x;z=p.z;}
  else if(location==="combat"){x=0;z=coopController.getSnapshot().role==="guest"?11:5;}
  else if(location==="swap"){x=0;z=coopController.getSnapshot().role==="guest"?5:11;}
  else if(location==="revive"){x=0;z=10+(coopController.getSnapshot().role==="guest"?1:0);}
  else throw Error("Unknown test location");
  if(isBlocked(x,z))throw Error("Blocked test location "+location);
  camera.position.set(x,floorAt(x,z)+PLAYER_EYE_HEIGHT,z);camera.rotation.set(0,0,0,"YXZ");
  hasPreviousSnapshotPosition=false;
};
window.netUse=id=>{
  const target=interactionSystem.update(camera.position,true);
  if(target?.id!==id||!interactionSystem.interact())throw Error("Interaction "+id+" selected "+target?.id);
  if(journalOpen)closeJournal();
};
window.netProbeFarNotebook=()=>commitSharedWorldChange("pickup_collected","field-notebook");
window.netInvalidCase=()=>commitSharedWorldChange("pickup_collected","cabin-key");
window.netInvalid=()=>commitSharedWorldChange("door_state_changed","bunker-lab-door",true);
// Deliberately test host rejection even if a stale guest UI would allow this.
window.netRequestCabinClose=()=>commitSharedWorldChange("door_state_changed","cabin-entry-door",false);
window.netCombat=()=>{
  encounterPacing.reset();roamWaypoint=null;roamRetry=0;
  sceneStarted=touchPlaying=true;
  tracksFollowed=entitySeen=entityGone=stalkStarted=stalkSpawned=true;
  stalkFinished=entityCaught=entityHiddenForReposition=false;entityFeintUsed=true;
  entityAwareness=.9;entityTargetSlot="player-2";
  entityPath=[];entityPathIndex=0;entityPathTargetX=NaN;entityPathTargetZ=NaN;
  entityPathRetry=0;entityPathBlocked=false;
  entityPerception.reset();entityDirector.reset();
  entityAttackSequence.cancel();entityAttackCue.visible=false;
  entityAI.restore({state:"chasing",stateTime:0,lostTargetTime:0});
  entityGroup.position.set(0,floorAt(0,12.3),12.3);entityGroup.lookAt(0,0,11);entityGroup.visible=true;
};
window.netStopCombat=()=>{stalkFinished=true;stalkStarted=stalkSpawned=false;entityAttackSequence.cancel();entityGroup.visible=false;};
window.netDamage=(slot="player-2",count=2)=>{for(let i=0;i<count;i++)coopReviveAuthority.applyDamage(slot,35);};
window.netRevive=()=>handleLocalReviveAction();
window.netBreak=()=>{
  const conn=Object.values(window.testPeer.connections).flat().find(c=>c.label==="twu-control-v6"&&c.open);
  if(!conn)throw Error("No control channel");
  conn.close();
};
window.netAudio=()=>({ready:!!audioEngine.bank?.buffer,plays:audioEngine.bank?.plays??0,...structuredClone(audioEngine.soundStats)});
window.netMove=enabled=>{if(enabled)pressedKeys.add('KeyW');else pressedKeys.delete('KeyW');};

// The campaign route is tested on foot by check-valley-browser. Stage its
// already validated milestones through the authoritative host for a two-player
// vote/epilogue test; no fabricated guest state.
window.netStageLumen=()=>{
 for(const [kind,id,value] of [
  ["pickup_collected","cave-record"],["door_state_changed","cave-stone-gate",true],
  ["pickup_collected","bunker-record"],["pickup_collected","bunker-keycard"],
  ["door_state_changed","bunker-lab-door",true],["pickup_collected","lab-report"]]){
   if(id==="cave-stone-gate"){camera.position.set(-32.2,PLAYER_EYE_HEIGHT,UNDERGROUND_Z-32.6);hasPreviousSnapshotPosition=false;}
   if(!commitHostWorldCommand(coopWorldState.createCommand(kind,id,value),"player-1"))throw Error("Stage failed "+id);
 }
 return true;
};
window.netCircuit=()=>getLumenCircuit();
window.netCircuitInvalid=()=>commitSharedWorldChange("door_state_changed","lumen-module-recovered",true);
window.netPrepareEnding=()=>{
 for(const [kind,id,value] of [
  ["pickup_collected","lumen-transmission"],["area_unlocked","story-mast-return"],["area_unlocked","story-cabin-response"]]){
   if(!commitHostWorldCommand(coopWorldState.createCommand(kind,id,value),"player-1"))throw Error("Stage failed "+id);
 }
 return true;
};
window.netOpenEndingVote=()=>openRadioChoice();
window.netEnding=()=>({open:journalOpen,kind:journalKind,title:journalTitle.textContent,outcome:getRadioChoiceOutcome(getCampaignUnlockedAreas()),meter:cabinRadioMeter.state});

window.netHideFacts=()=>({phase:activeHiding?.phase??null,hidden:activeHiding?.phase==="hidden",spot:activeHiding?.spot.id??null,remoteVisible:remotePlayerRoot.visible,available:mayEnterHide(hideSpots[0]),occupant:remoteHideOccupant(hideSpots[0]),selected:interactionSystem.update(camera.position,true)?.id});

// Support actions exercise real inventory, contextual prompt and network channel.
window.netSupportFacts=()=>({
  ...coopSupport?.snapshot(),counts:Object.fromEntries(SUPPLY_ITEMS.map(id=>[id,inventory.getCount(id)])),
  near:canSupportTransfer(),radio:coopRadioLast,radioText:coopRadioToast.textContent,radioVisible:!coopRadioToast.hidden,
  inventory:inventoryOpen,shareDisabled:inventoryShareButton.disabled,
  shareLabel:inventoryFeedback.textContent,
});
window.netSupportSeed=(item,count)=>inventory.addItem(item,count);
window.netSupportClear=()=>inventory.restore({slots:Array(8).fill(null)});
window.netSupportOpen=()=>{pauseGame();openInventory();};
window.netSupportSelect=item=>{selectedInventorySlot=inventory.getSnapshot().slots.findIndex(s=>s?.itemId===item);if(selectedInventorySlot<0)throw Error("Missing supply");renderInventory();};
window.netSupportResume=()=>resumeGameplayFromInventory();

window.netRelayFacts=()=>({snapshot:latestCoopRelaySnapshot,light:coopRelayArt.root.visible&&coopRelayArt.root.children.at(-1).visible,distance:coopRelayDistance(coopController.getSnapshot().localPlayerSlot),world:coopWorldState?.getSnapshot().doors[COOP_RELAY_CONFIG.puzzleId]===true});
window.netInvalidRelay=()=>commitSharedWorldChange("door_state_changed",COOP_RELAY_CONFIG.puzzleId,true);
window.netSupplyInvalid=id=>commitSharedWorldChange("pickup_collected",id);
window.netSupplyPlace=()=>{
  const p=batteryPickups[0],x=p.x,z=p.z+1.5;
  if(isBlocked(x,z))throw Error("Supply approach blocked");
  camera.position.set(x,floorAt(x,z)+PLAYER_EYE_HEIGHT,z);hasPreviousSnapshotPosition=false;
};
// Simulate a real connection loss just after the host commits, before the
// guest receives its definitive decision. The old channel's result is lost;
// the ordinary reconnect flow must resend it exactly once.
window.netBreakOnSupplyResult=()=>{
  const conn=Object.values(window.testPeer.connections).flat().find(c=>c.label==="twu-control-v6"&&c.open);
  if(!conn)throw Error("No reliable connection");
  const original=conn.send.bind(conn);
  conn.send=message=>{
    if(message.type==="supply_result"&&message.payload.committed){window.netSupplyResultDropped=true;conn.send=original;conn.close();return;}
    original(message);
  };
};
