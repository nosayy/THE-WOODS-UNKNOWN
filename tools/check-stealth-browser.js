// Test entry points only injected by the browser harness, never shipped.
window.checkStanceMovement=()=>{
  const start=camera.position.clone();
  const base=floorAt(start.x,start.z);
  pressedKeys.add("KeyW");pressedKeys.add("ShiftLeft");pressedKeys.add("Space");
  for(let i=0;i<8;i++)updateMovement(.05);
  pressedKeys.clear();
  const delta=Math.hypot(camera.position.x-start.x,camera.position.z-start.z);
  return {crouching,eye:camera.position.y-floorAt(camera.position.x,camera.position.z),
    distance:delta,grounded:isGrounded,base};
};
window.checkCoverScenario=()=>{
  const x=camera.position.x,z=camera.position.z,ex=entityGroup.position.x,ez=entityGroup.position.z;
  const facts={crouching,atCover:Math.abs(x-supplyCoverX)<.01&&Math.abs(z-(supplyCoverZ-.83))<.01,
    solid:isBlocked(supplyCoverX,supplyCoverZ),
    standing:hasEntityVisualSight(ex,ez,x,z,false),hidden:!hasEntityVisualSight(ex,ez,x,z,true),
    canSeeAfterFlank:hasEntityVisualSight(x,z-.45,x,z,true)};
  for(let i=0;i<4;i++)updateEntity(.05,clock.elapsedTime+.05*i);
  facts.perceived=entityPerception.getSnapshot().canSeePlayer;
  if(!facts.standing){
    facts.coords=[x,z,ex,ez,supplyCover];
    facts.intersections=colliders.filter(c=>!c.lowCover&&!clearSight([c],PLAYER_RADIUS,ex,ez,x,z));
    facts.valleyBlocks=Array.from({length:20},(_,i)=>[ex+(x-ex)*i/20,ez+(z-ez)*i/20]).filter(([a,b])=>valley.obstacles.contains(a,b));
    facts.terrain=[floorAt(x,z),floorAt(ex,ez),supplyCover.top];
  }
  facts.state=entityAI.getSnapshot().state;
  return facts;
};
window.checkStanceRise=()=>{
  for(let i=0;i<8;i++)updateMovement(.05);
  return {crouching,eye:camera.position.y-floorAt(camera.position.x,camera.position.z)};
};

window.checkCoverRestore=()=>{
  const save={world:createWorldSaveSnapshot(),player:createPlayerSaveSnapshot()};
  save.player.transform.position=[supplyCoverX,supplyCoverY+1.68,supplyCoverZ];
  const ok=applyCheckpoint(save);
  return {ok,blocked:isBlocked(camera.position.x,camera.position.z),distance:Math.hypot(camera.position.x-supplyCoverX,camera.position.z-supplyCoverZ)};
};
