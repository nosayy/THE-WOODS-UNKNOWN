window.measureValley = (capture = false) => {
  if (!isTouchDevice) throw Error("Touch profile required");
  // Render the gameplay camera, not the independent main-menu presentation.
  sceneStarted=true;touchPlaying=false;
  const results = [];
  // Render the same dry weather, flashlight flicker and water time on every
  // device/CI speed; real user gameplay still uses the normal Three clock.
  const previousDelta=clock.getDelta,previousElapsed=clock.elapsedTime;
  clock.getDelta=()=>1/60;clock.elapsedTime=4;
  try{
  const west=bridgePoint(bridges[0],14,0),south=bridgePoint(bridges[1],14,0);
  for (const [view, x, z, dx, dz, dy] of [
    ["trail", 0, 11, 0, -12, -1],
    ["camp-arrival", 0.8, -16.8, 3.2, -11.2, .15],
    ["camp-wide", -.5, -24.2, 8, -5.3, .15],
    ["camp-tent", 5.3, -27.1, 3, -.55, -.22],
    ["camp-hearth", 5.6, -29.8, 2.6, -1.45, -.85],
    ["camp-supplies",10.5,-30.8,0,-2,-1],
    ["medical-supplies",15,-26.2,0,-1.8,-.9],
    ["intro-fork", 1.4, -19.5, 1, -8, 0],
    ["intro-notebook", 2.35, -24.4, 0, -2.1, -.33],
    ["intro-recorder", 4.65, -28.9, 0, -2.5, -.33],
    ["forest", 216, 34, 4, -12, -1],
    ["river-west",west.x,west.z,bridges[0].x-west.x,bridges[0].z-west.z,-.5],
    ["river-south",south.x,south.z,bridges[1].x-south.x,bridges[1].z-south.z,-.5],
    ["river-deck",bridges[0].x,bridges[0].z,-4,-7,-.8],
    ["fisher-pier",FISHER_PIER.minX+1,FISHER_PIER.z,12,0,-.55],
    ["lake-surface",FISHER_PIER.maxX-1,FISHER_PIER.z,6,9,-.85],
    ["village", village.x, village.z + 12, 0, -12, 0],
    ["tower", tower.x, tower.z, 0, 12, -4],
    ["cave", -18, 485.8, -12, 0, -0.5],
    ["mineral", -21, 485.8, -6, 0, -1.1],
    ["sample", -37.5, 485.8, -4, 0, -1.1],
    ["miner-record", -17.2, 486.6, 0, 3, -1.3],
    ["bunker-entry", -46, 485.8, -12, 0, 0],
    ["bunker-office", -53.6, 485.8, -4, 2, -.3],
    ["bunker-gate", -59.3, 485.8, -8, 0, 0],
    ["lumen-lab", -66, 485.8, -10, 0, 0],
    ["lumen-console", -75.4, 485.1, 0, -2.0, -.2],
    ["lumen-module", -68.7, 487.5, 0, 1.2, -.55],
    ["lumen-quiet", -71.6, 484.1, 0, -1.3, -.37],
    ["lumen-bright", -71.6, 487.75, 0, 1.0, -.38],
    ["lumen-socket", -74.7, 484.5, 0, -1.2, -.36],
    ["lumen-powered", -66, 485.8, -10, 0, 0],
    ["lumen-screen", -75.5, 485.8, -1.5, 0, .05],
    ["shadow-mouth", sites.find(s=>s.id==="shadow-cave").x, sites.find(s=>s.id==="shadow-cave").z+8, 0,-12,0],
    ["mine-mouth", sites.find(s=>s.id==="mine-cavern").x, sites.find(s=>s.id==="mine-cavern").z+8, 0,-12,0],
  ]) {
    const y = floorAt(x, z) + 1.68;
    camera.position.set(x, y, z);
    camera.lookAt(x + dx, y + dy, z + dz);
    if(view==="lumen-powered")setBunkerPowerVisual(true);
    bunker.updateWorldMatrix(true,true);
    window.renderOnce();
    const { triangles, calls } = renderer.info.render;
    results.push({
      view,
      torch: Math.round(flashlight.intensity),
      triangles,
      calls,
      image: capture ? renderer.domElement.toDataURL("image/jpeg", 0.92) : null,
    });
  }
  }finally{
    clock.getDelta=previousDelta;clock.elapsedTime=previousElapsed;
    setBunkerPowerVisual(bunkerState.getSnapshot().powerRestored);
  }
  return results;
};

// Render the passive return props and physical receiver in their actual world
// positions. These are isolated visual fixtures, not a second story path.
window.measureReturnSignals=(capture=false)=>{
 const previousWorld=persistedCoopWorldSnapshot,previousDelta=clock.getDelta,previousElapsed=clock.elapsedTime;
 const base=createCampaignWorldDefaults(),rows=[];
 const areas=['story-last-transmission','story-mast-return'];
 sceneStarted=true;touchPlaying=false;clock.getDelta=()=>1/60;clock.elapsedTime=4;
 function record(view,x,z,target,dy=0){
  if(isBlocked(x,z))throw Error('Signal preview standing point blocked '+view);
  camera.position.set(x,floorAt(x,z)+PLAYER_EYE_HEIGHT,z);camera.lookAt(target.x,target.y+dy,target.z);
  window.renderOnce();const {calls,triangles}=renderer.info.render;
  rows.push({view,calls,triangles,image:capture?renderer.domElement.toDataURL('image/jpeg',.92):null});
 }
 try{
  persistedCoopWorldSnapshot={...base,unlockedAreas:areas};
  for(const row of returnRelayMounts){
   let point=null;
   for(const a of [0,.45,-.45,.8,-.8]){
    const yaw=row.yaw+a,x=row.x+Math.sin(yaw)*2.4,z=row.z+Math.cos(yaw)*2.4;
    if(!isBlocked(x,z)){point={x,z};break;}
   }
   if(!point)throw Error('No safe repeater inspection point');
   record(row.id,point.x,point.z,{x:row.x,y:row.y+1.42,z:row.z});
  }
  for(const outcome of ['answer','silence','discord']){
   persistedCoopWorldSnapshot={...base,unlockedAreas:[...areas,'story-cabin-response',`story-radio-outcome-${outcome}`,'story-radio-decision']};
   setCabinRadioChoiceVisual(outcome);
   record('radio-'+outcome,village.x+.95,village.z+1.2,{x:cabinRadioWorldPosition.x,y:1.21,z:cabinRadioWorldPosition.z});
  }
 }finally{persistedCoopWorldSnapshot=previousWorld;clock.getDelta=previousDelta;clock.elapsedTime=previousElapsed;}
 return rows;
};
