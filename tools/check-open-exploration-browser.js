// Exercise real gameplay frames with normal movement, no quest grants or AI
// state injection. The browser harness only removes expensive GPU submission.
window.openExploration=async()=>{
  const {createGridNavigator}=await import("./entities/entity-navigation.js");
  const nav=createGridNavigator({isBlocked:(x,z)=>[[0,0],[.22,0],[-.22,0],[0,.22],[0,-.22]].some(([dx,dz])=>isBlocked(x+dx,z+dz)),worldLimit:540,cellSize:.75,maxExpandedNodes:500000});
  const base=structuredClone({world:createWorldSaveSnapshot(),player:createPlayerSaveSnapshot()});
  const stats=()=>({quest:questManager.getSnapshot().main.stageId,notebook:notebookCollected,tracks:tracksFollowed,started:stalkStarted,spawned:stalkSpawned,visible:entityGroup.visible,state:entityAI.getSnapshot().state,hp:healthSystem.getSnapshot().current,player:[camera.position.x,camera.position.z],entity:[entityGroup.position.x,entityGroup.position.z]});
  const frame=(n=1,dt=.05)=>{
    for(let i=0;i<n;i++){clock.getDelta=()=>{clock.elapsedTime+=dt;return dt;};window.renderOnce();}
  };
  renderer.render=()=>{};
  const start=stats();
  frame(100);
  const patrol=stats();
  if(!patrol.started||!patrol.spawned||!patrol.visible||patrol.state==="dormant"||Math.hypot(patrol.entity[0]-start.entity[0],patrol.entity[1]-start.entity[1])<.5)
    throw Error("Predator not patrolling when intro skipped: "+JSON.stringify({start,patrol}));
  if(patrol.notebook||patrol.tracks||patrol.quest!=="find_notebook")throw Error("Patrol fabricated quest progress");
  const travelTo=(x,z,maxFrames=3000)=>{
    let steps=0;
    while(steps<maxFrames&&!entityCaught&&Math.hypot(camera.position.x-x,camera.position.z-z)>.65){
      const p=camera.position;
      const path=nav.hasClearPath(p.x,p.z,x,z)?[{x,z}]:nav.findPath(p.x,p.z,x,z);
      if(!path.length)throw Error("Skip route unavailable "+[p.x,p.z,x,z]);
      const next=path.find(q=>Math.hypot(q.x-p.x,q.z-p.z)>.4)??{x,z};
      camera.lookAt(next.x,p.y,next.z);pressedKeys.add("KeyW");
      const length=Math.hypot(next.x-p.x,next.z-p.z);
      const n=Math.max(1,Math.min(16,Math.floor(length/.1825)));
      frame(n);steps+=n;pressedKeys.delete("KeyW");
      if(isBlocked(camera.position.x,camera.position.z))throw Error("Player stepped into collider");
      if(!stalkStarted||!entityGroup.visible)throw Error("Predator vanished on skip route");
      if(healthSystem.getSnapshot().current<100)break;
    }
    return steps;
  };
  // Follow an alternate route to the settlement. Do not select any of the
  // notebook, audio log, footprints or story interactions along the way.
  const steps=travelTo(village.x,village.z+4.2);
  const bypass=stats();
  if(bypass.notebook||bypass.tracks||bypass.quest!=="find_notebook")throw Error("Skip route changed intro evidence");
  if(steps<80||!bypass.started||!bypass.visible)throw Error("Bypass regression did not exercise movement");
  if(Math.hypot(bypass.player[0]-village.x,bypass.player[1]-(village.z+4.2))>.75)throw Error("Alternate route did not reach Podhorie");
  // Deliberately read the later cabin record before the introductory note.
  // This must not grant nonexistent evidence or disable the roaming threat.
  travelTo(village.x,village.z+3.2);
  if(interactionSystem.update(camera.position,true)?.id!=="cabin-entry-door"||!interactionSystem.interact())
    throw Error("Out-of-order cabin door not usable");
  // Narrow furnished interiors use the actual player collision radius, not
  // the extra outdoor A* clearance margin (which can falsely reject a door).
  const walkLocal=(x,z)=>{
    const p=camera.position,d=Math.hypot(x-p.x,z-p.z);
    const n=Math.max(1,Math.ceil(d/.09));
    camera.lookAt(x,p.y,z);pressedKeys.add("KeyW");frame(n,d/n/3.65);pressedKeys.delete("KeyW");
    if(Math.hypot(x-p.x,z-p.z)>.1)throw Error("Physical interior route blocked "+[p.x,p.z,x,z]);
  };
  walkLocal(village.x,village.z+.75);
  walkLocal(village.x+1.1,village.z+.75);
  if(interactionSystem.update(camera.position,true)?.id!=="cabin-record"||!interactionSystem.interact()||!journalOpen)
    throw Error("Out-of-order cabin record not usable");
  closeJournal();frame(3);
  const outOfOrder={...stats(),evidence:evidenceArchive.getSnapshot().discoveredEvidence};
  if(outOfOrder.notebook||outOfOrder.tracks||!outOfOrder.started||!outOfOrder.evidence.includes("cabin-record")||outOfOrder.evidence.includes("field-notebook"))
    throw Error("Later record corrupted intro progress: "+JSON.stringify(outOfOrder));
  // Existing dormant checkpoints should wake the predator on the first frame
  // without rewriting evidence or the player's coordinates.
  if(!applyCheckpoint(base))throw Error("Initial checkpoint did not restore");
  const restoredBefore=stats();frame(45);const restored=stats();
  if(!restored.started||!restored.visible||restored.notebook||restored.tracks||restored.quest!=="find_notebook")throw Error("Old dormant checkpoint disabled threat");
  // Approach the live patrol without ever taking the quest; real positions
  // and movement/noise cause the threat, not forced attack states.
  let distanceTravelled=0,attackSeen=false,firstDamage=0;
  for(let i=0;i<36&&!entityCaught&&healthSystem.getSnapshot().current===100;i++){
    const target=entityGroup.position.clone(),p=camera.position.clone();
    const d=Math.hypot(p.x-target.x,p.z-target.z);
    if(d>2.65){
      const stop={x:target.x+(p.x-target.x)/d*1.7,z:target.z+(p.z-target.z)/d*1.7};
      if(!isBlocked(stop.x,stop.z))travelTo(stop.x,stop.z,120);
    }else{
      // Do not look at the predator: the former first-reveal gate required gaze.
      camera.lookAt(p.x+(p.x-target.x),p.y,p.z+(p.z-target.z));
      frame(50);
    }
    distanceTravelled+=p.distanceTo(camera.position);
    attackSeen ||= entityAttackSequence.getSnapshot().phase!=="idle"||entityAI.getSnapshot().state==="attacking";
    firstDamage=100-healthSystem.getSnapshot().current;
  }
  const encounter=stats();
  if(firstDamage<=0||!encounter.started||encounter.notebook||encounter.tracks)throw Error("Skipping the intro still avoids attacks: "+JSON.stringify({encounter,distanceTravelled,attackSeen,firstDamage}));
  return {start,patrol,bypass,steps,outOfOrder,restoredBefore,restored,encounter,distanceTravelled,attackSeen,firstDamage};
};
