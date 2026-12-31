// Regression for one real battery repeatedly dropped/picked through the
// runtime interaction registry, plus recovery of an oversized old checkpoint.
window.checkBatteryPool=async()=>{
 const stand=[[0,11],[0,15],[2,11],[0,6],[10,10],[20,10],[24,22]].find(([x,z])=>!isBlocked(x,z)&&!isBlocked(x,z-1.1)&&hasLineOfSightXZ(x,z,x,z-1.1));
 if(!stand)throw Error("No safe regression standing point");
 const [x,z]=stand,startCount=batteryPickups.length;
 const base=structuredClone({world:createWorldSaveSnapshot(),player:createPlayerSaveSnapshot()});
 inventory.restore({slots:Array(8).fill(null)});inventory.addItem("flashlight-battery",1);
 function inspect(cycle){
  let geo=new Set(),mats=new Set(),registry=0;
  for(let i=0;i<batteryPickups.length;i++){
   batteryPickups[i].group.traverse(o=>{if(o.geometry)geo.add(o.geometry.uuid);if(o.material)mats.add(o.material.uuid)});
   if(interactionSystem.positionOf("battery-"+i))registry++;
  }
  const snapshot={world:createWorldSaveSnapshot(),player:createPlayerSaveSnapshot()};
  return {cycle,pickups:batteryPickups.length,collected:batteryPickups.filter(p=>p.collected).length,active:batteryPickups.filter(p=>!p.collected).length,geometries:geo.size,materials:mats.size,registry,inventory:inventory.getCount("flashlight-battery"),valid:validateCheckpoint(snapshot)};
 }
 const rows=[inspect(0)];
 sceneStarted=true;touchPlaying=true;
 for(let i=1;i<=100;i++){
  camera.position.set(x,floorAt(x,z)+PLAYER_EYE_HEIGHT,z);camera.lookAt(x,camera.position.y,z-3);
  selectedInventorySlot=inventory.getSnapshot().slots.findIndex(s=>s?.itemId==="flashlight-battery");
  dropSelectedInventoryItem();
  const index=batteryPickups.findIndex((p,j)=>j>=fixedBatteries&&!p.collected);
  if(index<0||inventory.getCount("flashlight-battery")!==0)throw Error("Drop failed "+i);
  const p=batteryPickups[index];camera.position.set(p.x,floorAt(p.x,p.z)+PLAYER_EYE_HEIGHT,p.z);
  const selected=interactionSystem.update(camera.position,true);
  if(selected?.id!=="battery-"+index||!interactionSystem.interact())throw Error("Pickup failed "+i);
  if(inventory.getCount("flashlight-battery")!==1)throw Error("Inventory changed "+i);
  if([1,41,55,100].includes(i))rows.push(inspect(i));
 }
 for(const r of rows.slice(1)){
  if(r.pickups!==startCount+1||r.registry!==r.pickups||r.geometries!==rows[0].geometries+3||r.materials!==rows[0].materials+3||!r.valid||r.inventory!==1||r.active!==rows[0].active)
   throw Error("Pool growth or invalid checkpoint "+JSON.stringify(r));
 }
 // Recreate old checksum-valid saves with 55 spent rows and two live drops.
 const legacy=structuredClone(base);
 legacy.world.pickups.push(...Array.from({length:55},(_,i)=>({x:x+i*.01,z:z-1.1,collected:true,countsForQuest:false})));
 legacy.world.pickups.push({x:x,z:z-1.1,collected:false,countsForQuest:false},{x:x+.7,z:z-1.1,collected:false,countsForQuest:false});
 if(validateCheckpoint(legacy))throw Error("Oversized fixture must be invalid before recovery");
 if(!applyCheckpoint(legacy))throw Error("Existing oversized checkpoint did not recover");
 const recovered=inspect(101),live=batteryPickups.slice(fixedBatteries).filter(p=>!p.collected);
 if(live.length!==2||live[0].x!==x||live[1].x!==x+.7||!recovered.valid||recovered.pickups!==startCount+2)
  throw Error("Recovery lost active battery "+JSON.stringify({recovered,live:live.map(p=>[p.x,p.z])}));
 const migrated={world:createWorldSaveSnapshot(),player:createPlayerSaveSnapshot()};
 await saveSystem.save(migrated);const loaded=await saveSystem.load();
 if(!validateCheckpoint(loaded)||!applyCheckpoint(loaded))throw Error("Recovered checkpoint could not reload");
 return {rows,recovered,oldRows:legacy.world.pickups.length,reloaded:true};
};
