// Injected only by the isolated browser test; never shipped in the runtime entry point.
window.checkCombat = () => {
  let elapsed=0;
  const rows=[];
  const place=(px,pz,ex,ez,state="chasing")=>{
    sceneStarted=touchPlaying=true;
    journalOpen=inventoryOpen=false;
    flashlightOn=false;
    healthSystem.restore({current:100,max:100});
    tracksFollowed=entitySeen=entityGone=stalkStarted=stalkSpawned=true;
    stalkFinished=entityCaught=entityHiddenForReposition=false;
    entityFeintUsed=true;
    entityAwareness=.9;
    entityPath=[];entityPathIndex=0;entityPathTargetX=NaN;entityPathTargetZ=NaN;
    entityPathRetry=0;entityPathBlocked=false;
    entityPerception.reset();entityDirector.reset();entityWatchBehavior.reset();entityGlimpse.reset();
    entityAttackSequence.cancel();entityAttackCue.visible=false;
    entityAI.restore({state,stateTime:0,lostTargetTime:0});
    camera.position.set(px,floorAt(px,pz)+PLAYER_EYE_HEIGHT,pz);
    camera.lookAt(px+(px-ex),camera.position.y,pz+(pz-ez));
    entityGroup.position.set(ex,floorAt(ex,ez),ez);
    entityGroup.lookAt(px,entityGroup.position.y,pz);
    entityGroup.visible=true;
    entityAnimationBridge.setController(importedEntity.controller);
  };
  function step(noise=false){
    elapsed+=.05;
    if(noise)entityPerception.emitNoise({x:camera.position.x,z:camera.position.z,loudness:1,kind:"sprint"});
    const before=entityGroup.position.clone();
    updateEntity(.05,elapsed);
    if(isBlocked(entityGroup.position.x,entityGroup.position.z))throw Error("Entity entered collider "+entityGroup.position.toArray());
    const moved=before.distanceTo(entityGroup.position);
    return {moved,phase:entityAttackSequence.getSnapshot().phase,clip:importedEntity.controller.activeName,hp:healthSystem.getSnapshot().current,state:entityAI.getSnapshot().state};
  }
  // With no sensory stimulus or remembered position, the model must stand still.
  place(0,11,0,6,"listening");
  entityGroup.rotation.y=Math.PI;
  let still;
  for(let i=0;i<24;i++)still=step();
  rows.push({scenario:"no stimulus",...still});
  // Closed cabin must block attacks. Open the same door and the entity can enter.
  place(village.x,village.z+1.25,village.x,village.z+4.3);
  setCabinDoorVisual("entry",false);
  for(let i=0;i<80;i++)step(i%10===0);
  rows.push({scenario:"closed cabin",hp:healthSystem.getSnapshot().current,z:entityGroup.position.z-village.z});
  setCabinDoorVisual("entry",true);
  let firstAttack=null,hit=null,recovery=null;
  for(let i=0;i<260;i++){
    const r=step(i%10===0);
    if(!firstAttack&&r.phase==="windup")firstAttack=r;
    if(!hit&&r.hp<100)hit=r;
    if(!recovery&&r.phase==="recovery")recovery=r;
    if(hit&&!stalkStarted)break;
  }
  rows.push({scenario:"opened cabin",firstAttack,hit,recovery,hp:healthSystem.getSnapshot().current});
  // Player physically backs away during the warning window.
  place(0,11,0,9.7);
  let windup=false,maxDistance=0;
  for(let i=0;i<70;i++){
    const r=step();
    if(r.phase==="windup")windup=true;
    if(windup&&r.phase==="windup"){
      pressedKeys.add("KeyW");updateMovement(.05);pressedKeys.clear();
      maxDistance=Math.max(maxDistance,Math.hypot(camera.position.x-entityGroup.position.x,camera.position.z-entityGroup.position.z));
    }
    if(windup&&!stalkStarted)break;
  }
  rows.push({scenario:"dodge",windup,hp:healthSystem.getSnapshot().current,maxDistance});
  return rows;
};
