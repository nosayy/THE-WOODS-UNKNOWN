window.cabinPuzzlePlace=id=>{
  const points={"cabin-record":[1.1,.75],"cabin-tool":[-1.7,.75],"cabin-case-latch":[1.1,1.7],
    "cabin-case-lid":[1.1,1.7],"cabin-key":[1.1,1.7],"cabin-storeroom-door":[0,.65],"cabin-route-map":[-1.5,-.72]};
  const p=points[id];if(!p)throw Error(id);
  const x=village.x+p[0],z=village.z+p[1];if(isBlocked(x,z))throw Error("Blocked "+id);
  camera.position.set(x,floorAt(x,z)+PLAYER_EYE_HEIGHT,z);hasPreviousSnapshotPosition=false;
  const target=cabinPuzzlePositions[id]??(id==="cabin-record"?cabinRecord.position:cabinStoreDoorPosition);
  camera.lookAt(target.x,target.y,target.z);
  for(let i=0;i<8;i++)updateCabinPuzzleVisual(.1);
  interactionSystem.update(camera.position,true);
  window.renderOnce();
  return interactionSystem.getCurrent()?.id??null;
};
window.cabinPuzzleFacts=()=>({
  state:cabinState.getSnapshot(),angles:cabinPuzzleArt.angles(),keyVisible:cabinKey.visible,toolVisible:cabinPuzzleArt.tool.visible,
  mapVisible:cabinPuzzleArt.route.visible,objective:objectiveText.textContent,
  evidence:evidenceArchive.getSnapshot().discoveredEvidence,
  target:interactionSystem.getCurrent()?.id??null,
});
window.cabinPuzzleCheckpoint=()=>{
  const save={world:createWorldSaveSnapshot(),player:createPlayerSaveSnapshot()};
  const ok=applyCheckpoint(save);
  return {ok,...window.cabinPuzzleFacts()};
};
