// Test-hook only: teleport to a dry exterior starting point, then walk around
// the existing solid building and between the three controls via real movement.
window.fieldStationRows=()=>fieldStations.map(row=>{
 const art=fieldStationArt.objects.get(row.station.id),correct=row.actions[row.station.correct];
 return {id:row.station.id,inspect:row.inspect.id,correct:correct.id,wrong:row.actions[1-row.station.correct].id,
 swapped:Boolean(row.swapped),x:correct.position.x,expectedX:row.origin.x+(art.correct===0?1.16:-1.16),
 mapped:art.station.options[art.correct]===row.station.options[row.station.correct],seed:runProfile.seed};
});
window.fieldStationStart=id=>{
 const row=fieldStations.find(r=>r.station.id===id);
 if(!row)throw Error('Unknown field station '+id);
 const x=row.origin.x+4.75,z=row.origin.z+4.25;
 if(isBlocked(x,z))throw Error('Station route start blocked '+id);
 camera.position.set(x,floorAt(x,z)+PLAYER_EYE_HEIGHT,z);camera.rotation.order="YXZ";camera.lookAt(x,camera.position.y,z-1);
 hasPreviousSnapshotPosition=false;
 return camera.position.toArray();
};
window.fieldStationWalk=({id,target,first=false})=>{
 const row=fieldStations.find(r=>r.station.id===id);
 const t=[row.inspect,...row.actions].find(t=>t.id===target);
 if(!t)throw Error('Unknown field target '+target);
 const render=renderer.render;renderer.render=()=>{};
 let walked=0;
 function walk(x,z){
  const p=camera.position,d=Math.hypot(x-p.x,z-p.z);if(d<.02)return;
  if(isBlocked(x,z))throw Error('Station approach blocked '+[id,x,z]);
  const n=Math.max(1,Math.ceil(d/.15)),dt=d/n/3.65;
  camera.lookAt(x,p.y,z);pressedKeys.add('KeyW');
  try{for(let i=0;i<n;i++){
   clock.getDelta=()=>{clock.elapsedTime+=dt;return dt;};window.renderOnce();
   if(isBlocked(camera.position.x,camera.position.z))throw Error('Walk entered collision '+id);
  }}finally{pressedKeys.delete('KeyW');}
  walked+=d;
  if(Math.hypot(camera.position.x-x,camera.position.z-z)>.15)throw Error('Walk failed '+[id,x,z,camera.position.x,camera.position.z]);
 }
 try{
  if(first)walk(row.origin.x+4.75,row.origin.z-4.25);
  walk(t.position.x,t.position.z);
  camera.lookAt(row.position.x,camera.position.y,row.position.z);window.renderOnce();
 }finally{renderer.render=render;}
 const selected=interactionSystem.update(camera.position,true)?.id;
 return {id,target,selected,walked,position:camera.position.toArray(),hp:healthSystem.getSnapshot().current};
};
window.fieldStationFacts=()=>({found:fieldFound().filter(id=>FIELD_EVIDENCE_IDS.includes(id)),all:fieldFound(),
 selected:interactionSystem.update(camera.position,!journalOpen&&!inventoryOpen&&!evidenceArchiveOpen)?.id??null,objective:evidenceArchive.getSnapshot().objectives['field-archivist'],
 visual:Object.fromEntries([...fieldStationArt.objects].map(([id,obj])=>[id,{visible:obj.root.visible,angle:obj.levers[obj.correct].rotation.x}])),
 diagnosis:fieldDiagnosis(fieldFound()),journal:journalOpen});
window.fieldStationFrame=()=>{window.renderOnce();return fieldStationFacts();};
window.fieldStationSaveRoundtrip=()=>{
 const save=structuredClone({world:createWorldSaveSnapshot(),player:createPlayerSaveSnapshot()});
 if(!applyCheckpoint(save))throw Error('Field station save rejected');
 return fieldStationFacts();
};
// A separately staged chapter-end checkpoint only sets the prerequisite
// already tested by the campaign harness; real radio buttons decide the result.
window.fieldEndingStage=()=>{
  const state=createCampaignWorldDefaults();
  state.unlockedAreas=['forest-trail','story-cabin-record','story-cave-record','story-bunker-record','story-lab-access','story-lab-report','story-power-restored','story-last-transmission','story-mast-return','story-cabin-response'];
  persistedCoopWorldSnapshot=state;
  setSignalMastResponseVisual(true);setCabinRadioResponseVisual(true);
  camera.position.set(village.x+1.1,floorAt(village.x+1.1,village.z+1.2)+PLAYER_EYE_HEIGHT,village.z+1.2);
  camera.lookAt(cabinRadioWorldPosition);hasPreviousSnapshotPosition=false;
  const selected=interactionSystem.update(camera.position,true)?.id;
  return {selected,save:structuredClone({world:createWorldSaveSnapshot(),player:createPlayerSaveSnapshot()})};
};
window.fieldEndingRestore=save=>{const restored=applyCheckpoint(save);interactionSystem.update(camera.position,false);return restored;};
window.fieldEndingFacts=()=>({outcome:getRadioChoiceOutcome(getCampaignUnlockedAreas()),beacon:mastBeaconMaterial.color.getHex(),intensity:mastBeaconLight.intensity,
  title:journalTitle.textContent,detail:journalParagraphs[2].textContent,world:getCampaignUnlockedAreas(),kind:journalKind});
window.fieldEndingMast=()=>{
 camera.position.set(mastReceiver.position.x+1.1,PLAYER_EYE_HEIGHT,mastReceiver.position.z);camera.lookAt(mastReceiver.position);
 return interactionSystem.update(camera.position,true)?.id;
};
window.fieldEmergencySetup=()=>{
 camera.position.set(-25,PLAYER_EYE_HEIGHT,UNDERGROUND_Z-34.2);camera.lookAt(-16,PLAYER_EYE_HEIGHT,UNDERGROUND_Z-34.2);
 hasPreviousSnapshotPosition=false;isGrounded=true;verticalVelocity=0;
 healthSystem.restore({max:100,current:25});staminaSystem.restore({max:100,current:0});
 flashlightCharge=.002;setFlashlightEnabled(true);
 clock.getDelta=()=>.05;window.renderOnce();
 return {charge:flashlightCharge,on:flashlightOn,hp:healthSystem.getSnapshot().current,stamina:staminaSystem.getSnapshot().current,markers:emergencyRoute.count,markersVisible:emergencyRoute.visible};
};
window.fieldEmergencyWalk=()=>{
 const render=renderer.render;renderer.render=()=>{};
 let walked=0;
 function walk(x,z){const p=camera.position,d=Math.hypot(x-p.x,z-p.z),n=Math.max(1,Math.ceil(d/.15)),dt=d/n/3.65;
  camera.lookAt(x,p.y,z);pressedKeys.add('KeyW');
  try{for(let i=0;i<n;i++){clock.getDelta=()=>{clock.elapsedTime+=dt;return dt;};window.renderOnce();if(isBlocked(p.x,p.z))throw Error('Emergency escape entered collision');}}
  finally{pressedKeys.delete('KeyW');}
  if(Math.hypot(p.x-x,p.z-z)>.15)throw Error('Emergency route failed '+[p.x,p.z,x,z]);walked+=d;
 }
 try{walk(-16,UNDERGROUND_Z-34.2);walk(-16,UNDERGROUND_Z-35.7);}finally{renderer.render=render;}
 window.renderOnce();return {walked,hp:healthSystem.getSnapshot().current,stamina:staminaSystem.getSnapshot().current,charge:flashlightCharge,selected:interactionSystem.update(camera.position,true)?.id};
};
// A legacy save can be behind a closed slab because the old host accepted a
// raw false gate command. Bring back exactly that state, not a teleport bypass.
window.fieldLegacyGate=()=>{
 const save=structuredClone({world:createWorldSaveSnapshot(),player:createPlayerSaveSnapshot()});
 save.world.story.cave={recordRead:true,gateOpen:false,crystalFound:false};
 save.world.story.coopWorldSnapshot.doors['cave-stone-gate']=false;
 save.world.story.coopWorldSnapshot.collectedPickups=Array.from(new Set([...save.world.story.coopWorldSnapshot.collectedPickups,'cave-record']));
 save.player.transform.position=[CAVE_GATE_CONTROLS.rear.x,PLAYER_EYE_HEIGHT,UNDERGROUND_Z+CAVE_GATE_CONTROLS.rear.z];
 if(!applyCheckpoint(save))throw Error('Legacy closed gate save rejected');
 camera.lookAt(-34.8,camera.position.y,UNDERGROUND_Z-34.2);interactionSystem.update(camera.position,false);window.renderOnce();
 return {selected:interactionSystem.update(camera.position,true)?.id,blocked:isBlocked(-34.8,UNDERGROUND_Z-34.2),
  available:interactionSystem.getCurrent()?.getPrompt().disabled===false,gate:caveState.getSnapshot(),releaseVisible:caveRearRelease.visible};
};
window.fieldLegacyGateFacts=()=>({gate:caveState.getSnapshot(),blocked:isBlocked(-34.8,UNDERGROUND_Z-34.2),
  mineExit:createPassageLinks({sites,cave:caveState,bunker:bunkerState}).find(r=>r.id==='mine-cavern'&&!r.inbound).unlocked()});
