// Real local relay snapshots verify a participant is physically at each station.
window.netFieldPlace=({id,role,torch=true})=>{
 const row=fieldStations.find(r=>r.station.id===id);
 const t=role==='light'?row.inspect.position:row.actions[row.station.correct].position;
 if(isBlocked(t.x,t.z))throw Error('Field station approach blocked '+id);
 camera.position.set(t.x,t.y,t.z);camera.rotation.order="YXZ";camera.lookAt(row.position.x,t.y,row.position.z);isGrounded=true;verticalVelocity=0;hasPreviousSnapshotPosition=false;
 setFlashlightEnabled(torch);
 return camera.position.toArray();
};
window.netFieldFacts=id=>{
 const row=fieldStations.find(r=>r.station.id===id),picked=fieldFound();
 const active=interactionSystem.update(camera.position,true);
 return {found:picked,ready:localFieldPairReady(row),selected:active?.id??null,disabled:active?.getPrompt().disabled??true,
   lens:fieldStationArt.objects.get(id).lensMaterial.color.getHex()};
};
window.netFieldRequest=id=>commitSharedWorldChange('pickup_collected',id);
window.netCaveGateStage=()=>{
 camera.position.set(-17.2,PLAYER_EYE_HEIGHT,UNDERGROUND_Z-33.4);hasPreviousSnapshotPosition=false;
 return commitHostWorldCommand(coopWorldState.createCommand('pickup_collected','cave-record'),'player-1');
};
window.netCaveGatePlace=rear=>{
 const t=rear?CAVE_GATE_CONTROLS.rear:{x:-32.2,z:-32.6};
 camera.position.set(t.x,PLAYER_EYE_HEIGHT,UNDERGROUND_Z+t.z);camera.rotation.set(0,0,0,'YXZ');hasPreviousSnapshotPosition=false;
 return camera.position.toArray();
};
window.netCaveGateRequest=open=>commitSharedWorldChange('door_state_changed','cave-stone-gate',open);
window.netCaveGateFacts=()=>({gate:caveState.getSnapshot().gateOpen,blocked:isBlocked(-34.8,UNDERGROUND_Z-34.2),selected:interactionSystem.update(camera.position,true)?.id,world:coopWorldState?.getSnapshot().doors['cave-stone-gate']});
window.netFieldVariants=()=>fieldStations.map(row=>{
 const art=fieldStationArt.objects.get(row.station.id);
 return {id:row.station.id,seed:runProfile.seed,swapped:Boolean(row.swapped),
   angleIndex:art.correct,target:row.actions[row.station.correct].position.x};
});
