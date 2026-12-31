window.hidePlace=(id)=>{
 const spot=hideSpots.find(s=>s.id===id);
 activeHiding=null;lockerDoor.rotation.y=0;
 for(const b of [crouchButton,jumpButton,sprintButton,flashlightButton])b.disabled=false;
 if(isBlocked(spot.entry.x,spot.entry.z)||!isBlocked(spot.x,spot.z))throw Error("Invalid shelter volume "+id);
 camera.position.set(spot.entry.x,floorAt(spot.entry.x,spot.entry.z)+PLAYER_EYE_HEIGHT,spot.entry.z);
 camera.lookAt(spot.x,camera.position.y,spot.z);
 entityGroup.visible=false;stalkFinished=true;stalkStarted=false;setCrouching(false,true);setFlashlightEnabled(true);
 return interactionSystem.update(camera.position,true)?.id;
};
window.hideFacts=()=>({pos:camera.position.toArray(),state:activeHiding?.phase??null,spot:activeHiding?.spot.id??null,torch:flashlightOn,hp:healthSystem.getSnapshot().current,crouch:crouching,button:interactionButton.textContent,blocked:isBlocked(camera.position.x,camera.position.z),door:lockerDoor.rotation.y});
window.hideFrames=(n,key)=>{
 if(key)pressedKeys.add(key);
 for(let i=0;i<n;i++){updateMovement(.05);updateNearbyInteraction(i*.05);}
 pressedKeys.clear();return hideFacts();
};
window.hideThreat=(id,near=true)=>{
 const spot=hideSpots.find(s=>s.id===id);
 const lx=spot.entry.x-spot.look.x*.1,lz=spot.entry.z-spot.look.z*.1;
 if(near){
  entityGroup.position.set(lx,floorAt(lx,lz),lz);entityGroup.visible=true;stalkStarted=true;stalkFinished=false;
  entityAI.restore({state:"chasing",stateTime:0,lostTargetTime:0});entityGroup.lookAt(camera.position.x,entityGroup.position.y,camera.position.z);
 }else{entityGroup.visible=false;stalkStarted=false;stalkFinished=true;}
 updateNearbyInteraction(0);
 return {canSee:hasEntityVisualSight(lx,lz,camera.position.x,camera.position.z,crouching),exitBlocked:interactionButton.disabled,selected:interactionSystem.getCurrent()?.id??null,playing:touchPlaying,started:sceneStarted,mayEnter:mayEnterHide(spot),entityState:entityAI.getSnapshot().state};
};
window.hideHunt=()=>{
 const spot=activeHiding.spot,hp=healthSystem.getSnapshot().current;
 tracksFollowed=entitySeen=entityGone=stalkStarted=stalkSpawned=true;stalkFinished=false;
 encounterPacing.reset();roamWaypoint=null;roamRetry=0;entityPerception.reset();entityAttackSequence.cancel();
 const p=entityGroup.position;let moved=0,attacks=0;
 for(let i=0;i<100;i++){
   const before=p.clone();updateEntity(.05,i*.05);
   moved+=Math.hypot(p.x-before.x,p.z-before.z);
   if(entityAttackSequence.getSnapshot().phase!=="idle")attacks++;
 }
 return {hpBefore:hp,hpAfter:healthSystem.getSnapshot().current,attacks,moved,sameSpot:activeHiding?.spot===spot};
};
window.hideScreenshot=()=>{window.renderOnce();return renderer.domElement.toDataURL("image/jpeg",.92);}
