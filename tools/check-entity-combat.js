// Injected only by the isolated browser test; never shipped in the runtime entry point.
window.checkCombat = () => {
  let elapsed=0;
  const rows=[];
  const place=(px,pz,ex,ez,state="chasing")=>{
    if(typeof encounterPacing!=="undefined"){encounterPacing.reset();roamWaypoint=null;roamRetry=0;}
    if(typeof resetPredatorBehavior==="function")resetPredatorBehavior();
    entityPassageTrail=null;
    sceneStarted=touchPlaying=true;
    journalOpen=inventoryOpen=false;
    flashlightOn=false;
    healthSystem.restore({current:100,max:100});
    tracksFollowed=entitySeen=entityGone=stalkStarted=stalkSpawned=true;
    stalkFinished=entityCaught=entityHiddenForReposition=false;
    entityFeintUsed=true;
    entityAwareness=.9;
    localSnapshotVelocity.set(0,0,0);
    entityPath=[];entityPathIndex=0;entityPathTargetX=NaN;entityPathTargetZ=NaN;
    entityPathRetry=0;entityPathBlocked=false;
    entityPerception.reset();entityDirector.reset();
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
    const clip=importedEntity.controller.activeName;
    const time=importedEntity.mixer.clipAction(importedEntity.clips.find(c=>c.name===clip)).time;
    return {moved,phase:entityAttackSequence.getSnapshot().phase,clip,frame:time*30,hp:healthSystem.getSnapshot().current,state:entityAI.getSnapshot().state};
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
    if(hit&&(entityAI.getSnapshot().state==="retreating"||!stalkStarted))break;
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
  // Reproduce the reported issue: follow a monster instead of fleeing it.
  place(0,11,0,7,"dormant");
  tracksFollowed=true;entitySeen=entityGone=stalkStarted=stalkSpawned=false;
  entityGroup.visible=false;entitySwayTime=0;
  let revealed=false,flips=0,maxJump=0,distanceMoved=0,previousVisible=false,runInPlace=0;
  for(let i=0;i<240;i++){
    const before=entityGroup.position.clone();
    camera.lookAt(entityGroup.position.x,camera.position.y,entityGroup.position.z);
    const r=step();
    const moved=Math.hypot(entityGroup.position.x-before.x,entityGroup.position.z-before.z);
    maxJump=Math.max(maxJump,moved);distanceMoved+=moved;
    if(entityGroup.visible)revealed=true;
    if(revealed&&previousVisible&&!entityGroup.visible)flips++;
    if(r.clip==="Run"&&moved<.001)runInPlace++;
    previousVisible=entityGroup.visible;
    if(Math.hypot(camera.position.x-entityGroup.position.x,camera.position.z-entityGroup.position.z)>3){
      pressedKeys.add("KeyW");updateMovement(.05);pressedKeys.clear();
    }
  }
  rows.push({scenario:"follow after first reveal",revealed,flips,maxJump,distanceMoved,runInPlace,hp:healthSystem.getSnapshot().current});
  const pausePosition=entityGroup.position.clone(),pauseRemaining=encounterPacing.snapshot().remaining;
  journalOpen=true;
  for(let i=0;i<60;i++)step();
  journalOpen=false;
  rows.push({scenario:"journal pause",positionUnchanged:pausePosition.distanceTo(entityGroup.position)<.001,pacingUnchanged:pauseRemaining===encounterPacing.snapshot().remaining});
  place(0,11,0,9.7);
  let attacked=false,released=false,postJump=0,postFlips=0,postDamage=0,postMoved=0,prevVisible=true;
  for(let i=0;i<520;i++){
    const before=entityGroup.position.clone(), hp=healthSystem.getSnapshot().current;
    camera.lookAt(entityGroup.position.x,camera.position.y,entityGroup.position.z);
    const r=step();
    if(r.hp<100)attacked=true;
    if(attacked&&(r.state==="retreating"||!stalkStarted))released=true;
    if(released){
      const moved=Math.hypot(entityGroup.position.x-before.x,entityGroup.position.z-before.z);
      postJump=Math.max(postJump,moved);postMoved+=moved;
      if(prevVisible&&!entityGroup.visible)postFlips++;
      if(r.hp<hp)postDamage+=hp-r.hp;
      if(Math.hypot(camera.position.x-entityGroup.position.x,camera.position.z-entityGroup.position.z)>3){
        pressedKeys.add("KeyW");updateMovement(.05);pressedKeys.clear();
      }
    }
    prevVisible=entityGroup.visible;
  }
  rows.push({scenario:"release after attack",attacked,released,postJump,postFlips,postDamage,postMoved,hp:healthSystem.getSnapshot().current});
  const checkpoint=JSON.parse(JSON.stringify({world:createWorldSaveSnapshot(),player:createPlayerSaveSnapshot()}));
  const remain=encounterPacing.snapshot().remaining;
  encounterPacing.reset();
  rows.push({scenario:"release checkpoint",restored:applyCheckpoint(checkpoint)&&Math.abs(encounterPacing.snapshot().remaining-remain)<1e-8});
  // The torch and staring cannot reduce chase to a harmless idle shuffle.
  place(0,11,0,4,"chasing");setFlashlightEnabled(true);
  camera.lookAt(0,camera.position.y,4);
  let minChase=99,maxChaseSpeed=0,lightWindup=false;
  for(let i=0;i<80;i++){
    const r=step();maxChaseSpeed=Math.max(maxChaseSpeed,r.moved/.05);
    minChase=Math.min(minChase,Math.hypot(camera.position.x-entityGroup.position.x,camera.position.z-entityGroup.position.z));
    if(r.phase==="windup"){lightWindup=true;break;}
  }
  rows.push({scenario:"flashlight pursuit",minChase,maxChaseSpeed,lightWindup});
  // Momentum in clear, flat forest activates a real second attack. The
  // primary bite and leap must not be visual-only or duplicate health hits.
  place(0,11,0,4,"chasing");setFlashlightEnabled(false);
  let pounceWindup=null,pounceHit=null,pounceMaxStep=0;
  for(let i=0;i<130;i++){
    const r=step();pounceMaxStep=Math.max(pounceMaxStep,r.moved);
    if(!pounceWindup&&r.phase==="windup")pounceWindup=r;
    if(!pounceHit&&r.hp<100)pounceHit=r;
    if(pounceHit&&r.state==="retreating")break;
  }
  rows.push({scenario:"open momentum pounce",windup:pounceWindup,hit:pounceHit,maxStep:pounceMaxStep,hp:healthSystem.getSnapshot().current});
  // Remembered sound behind closed cabin should trigger a real outside
  // window approach, never point to a live player position or hit through wall.
  place(village.x,village.z+1.25,village.x,village.z+4.3,"investigating");
  cabinState.setDoor("entry",false);setCabinDoorVisual("entry",false);
  let windowPoint=null,searchClipSeen=false;
  for(let i=0;i<100;i++){
    const r=step(i===0);
    if(predatorWindowCheck)windowPoint=predatorWindowCheck.point;
    if(r.clip==="Search")searchClipSeen=true;
  }
  rows.push({scenario:"closed window investigation",windowPoint,searchClipSeen,hp:healthSystem.getSnapshot().current});
  // Deliberately close in during a quiet window: an exposed player cannot
  // walk into the creature and exploit a forced retreat forever.
  place(0,11,0,7,"retreating");encounterPacing.release(30);
  let provokedWindup=false,provokedDamage=false,minDistance=99,provokedMotion=0;
  for(let i=0;i<170;i++){
    camera.lookAt(entityGroup.position.x,camera.position.y,entityGroup.position.z);
    const previous=camera.position.clone();
    if(Math.hypot(previous.x-entityGroup.position.x,previous.z-entityGroup.position.z)>1.65){
      pressedKeys.add("KeyW");pressedKeys.add("ShiftLeft");updateMovement(.05);
      pressedKeys.clear();
    }
    localSnapshotVelocity.copy(camera.position).sub(previous).multiplyScalar(20);
    const r=step();provokedMotion+=r.moved;
    minDistance=Math.min(minDistance,Math.hypot(camera.position.x-entityGroup.position.x,camera.position.z-entityGroup.position.z));
    if(r.phase==="windup")provokedWindup=true;
    if(r.hp<100){provokedDamage=true;break;}
  }
  localSnapshotVelocity.set(0,0,0);
  rows.push({scenario:"provoked during retreat",provokedWindup,provokedDamage,minDistance,provokedMotion,hp:healthSystem.getSnapshot().current});
  place(0,11,0,9.7,"listening");
  camera.lookAt(0,camera.position.y,9.7);
  for(let i=0;i<20;i++){pressedKeys.add("KeyW");updateMovement(.05);pressedKeys.clear();}
  const bodyDistance=Math.hypot(camera.position.x-entityGroup.position.x,camera.position.z-entityGroup.position.z);
  rows.push({scenario:"body clearance",bodyDistance,playerZ:camera.position.z});
  // A real witnessed transition through the cave entrance must remain a
  // threat without spawning the creature on top of the player.
  const link=createPassageLinks({sites,cave:caveState,bunker:bunkerState}).find(l=>l.id==="shadow-cave"&&l.inbound);
  const from=link.from,to=link.to;
  const ex=from.x,ez=from.z+2.6;
  if(isBlocked(ex,ez))throw Error("Portal test approach blocked");
  place(from.x,from.z,ex,ez,"chasing");
  moveBetweenLevels(to.x,to.z,Math.PI/2);
  const witnessed=!!entityPassageTrail;
  // Move away using ordinary movement after the actual transition.
  camera.lookAt(to.x-4,camera.position.y,to.z);
  for(let i=0;i<32;i++){pressedKeys.add("KeyW");updateMovement(.05);pressedKeys.clear();}
  let crossedAt=null,nearBeforeCross=99,entryHP=100;
  for(let i=0;i<220;i++){
    const before=entityGroup.position.clone();const r=step(i%12===0);
    if(before.z<400&&entityGroup.position.z>400){
      crossedAt=i*.05;nearBeforeCross=Math.hypot(before.x-from.x,before.z-from.z);entryHP=r.hp;break;
    }
  }
  rows.push({scenario:"witnessed passage",witnessed,crossedAt,nearBeforeCross,entryHP});
  // Closing a solid door on either body creates an impossible collision
  // state. Normal interaction must deny it, not clip/teleport an occupant.
  cabinState.setDoor("entry",true);setCabinDoorVisual("entry",true);
  const doorX=(cabinEntryDoorCollider.minX+cabinEntryDoorCollider.maxX)/2,doorZ=(cabinEntryDoorCollider.minZ+cabinEntryDoorCollider.maxZ)/2;
  place(village.x,village.z+1.25,doorX,doorZ,"chasing");
  const refuseOccupied=!setCabinDoorOpen("entry",false);
  rows.push({scenario:"occupied closing door",refused:refuseOccupied,entityBlocked:isBlocked(doorX,doorZ)});
  cabinState.setDoor("entry",true);setCabinDoorVisual("entry",true);
  place(village.x,village.z+1.25,village.x,village.z+2.98,"chasing");
  let doorWindup=false,closedBeforeContact=false;
  for(let i=0;i<80;i++){
    const r=step();
    if(!doorWindup&&r.phase==="windup"){
      doorWindup=true;closedBeforeContact=setCabinDoorOpen("entry",false);
    }
  }
  rows.push({scenario:"close door during windup",windup:doorWindup,closed:closedBeforeContact,hp:healthSystem.getSnapshot().current});
  // Real combat warning in ordinary vs accessibility presentation.
  const preference=(id,value)=>{
    const el=document.getElementById(id);el.checked=value;
    el.dispatchEvent(new Event("change",{bubbles:true}));
  };
  const measureCue=(contrast,reduced)=>{
    preference("accessibility-high-contrast",contrast);
    preference("accessibility-reduced-flashes",reduced);
    place(0,11,0,9.7);
    for(let i=0;i<80;i++){
      const r=step();
      if(r.phase==="windup")return {visible:entityAttackCue.visible,opacity:entityAttackCueMaterial.opacity,clip:r.clip};
    }
    throw Error("No physical attack warning in accessibility cue test");
  };
  const normal=measureCue(false,false),accessible=measureCue(true,true);
  preference("accessibility-high-contrast",false);
  preference("accessibility-reduced-flashes",false);
  if(normal.visible||!accessible.visible||Math.abs(accessible.opacity-.72)>.001||normal.clip!==accessible.clip)
    throw Error("Unnatural or inaccessible warning presentation "+JSON.stringify({normal,accessible}));
  rows.push({scenario:"restraint and accessible cue",normal,accessible});
  return rows;
};
