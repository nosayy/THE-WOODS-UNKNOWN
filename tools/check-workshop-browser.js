window.workshopPlace=({id,enabled})=>{
 let target=workshopLayout[id]??(id==='workshop-cellar-in'?{point:cellarHatch,radius:.82}:id==='workshop-cellar-out'?{point:CELLAR.ladder,radius:1.55}:id==='ranger-attic-in'?{point:atticEntry,radius:1.05}:id==='ranger-attic-out'?{point:ATTIC.ladder,radius:1.4}:null);
 let points=[],seen=new Set(),clear=0;
 for(let r=0;r<=target.radius;r+=.15)for(let k=0;k<24;k++){
   let a=k*Math.PI/12;points.push({x:target.point.x+r*Math.cos(a),z:target.point.z+r*Math.sin(a)});
 }
 for(const p of points){
   if(isBlocked(p.x,p.z))continue;clear++;
   camera.position.set(p.x,floorAt(p.x,p.z)+PLAYER_EYE_HEIGHT,p.z);
   camera.lookAt(target.point.x,camera.position.y,target.point.z);
   isGrounded=true;entityGroup.visible=false;stalkFinished=true;stalkStarted=false;
   const selected=interactionSystem.update(camera.position,true)?.id;seen.add(selected);if(selected===id&&interactionButton.disabled!==enabled)return {id,disabled:interactionButton.disabled,button:interactionButton.textContent,pos:p};
 }
 return {id:null,seen:[...seen],clear,point:target.point};
};
window.workshopFacts=()=>({
 state:workshopFlags(),rear:isBlocked(workshopOrigin.x,workshopOrigin.z-3),
 front:isBlocked(workshopOrigin.x,workshopOrigin.z+2.35),
 cart:workshopArt.cart.position.x,drawer:workshopArt.drawer.position.z,cupboard:workshopArt.leaves[0].position.x,
 note:workshopArt.note.visible,lamp:workshopArt.lamp.intensity,
 journal:journalOpen,kind:journalKind,notebook:notebookCollected,quest:questManager.getSnapshot().main.stageId,
 cellar:inCellar(camera.position.x,camera.position.z),attic:inAttic(camera.position.x,camera.position.z),player:camera.position.toArray(),items:inventory.getSnapshot().slots,
});
window.workshopRefresh=()=>{
 for(let i=0;i<60;i++)workshopStep(1/60);
 workshopArt.nearby(camera.position.x,camera.position.z);
 return workshopFacts();
};
window.workshopWalk=direction=>{
 const x=workshopOrigin.x,z=workshopOrigin.z;
 camera.position.set(x,floorAt(x,z)+PLAYER_EYE_HEIGHT,z);
 camera.lookAt(x,camera.position.y,z+(direction==='rear'?-1:1));
 isGrounded=true;verticalVelocity=0;setCrouching(false,true);
 pressedKeys.add('KeyW');for(let i=0;i<180;i++)updateMovement(1/60);pressedKeys.clear();
 return {x:camera.position.x,z:camera.position.z,offset:camera.position.z-z,blocked:isBlocked(camera.position.x,camera.position.z)};
};
window.workshopRestore=()=>{
 const world=createWorldSaveSnapshot(),player=createPlayerSaveSnapshot();
 const before=workshopFlags();
 const ok=applyCheckpoint({world,player});
 return {ok,before,after:workshopFlags(),facts:workshopFacts()};
};
window.workshopWindowFacts=()=>{
 const cases=[
  {id:'workshop',x:workshopOrigin.x+2.68,y:1.93,z:workshopOrigin.z+3.45,wall:workshopOrigin.z+3},
  {id:'story',x:village.x+1.43,y:2.16,z:village.z+2.95,wall:village.z+2.38},
 ];
 const results=[];
 for(const a of cases){
  camera.position.set(a.x,a.y,a.z);camera.lookAt(a.x,a.y,a.z-1);window.renderOnce();
  const ray=new THREE.Raycaster(new THREE.Vector3(a.x,a.y,a.z),new THREE.Vector3(0,0,-1),0,1.15);
  scene.updateMatrixWorld(true);
  // Restrict the probe to visible meshes. A detached skinned actor or
  // a sprite without a raycaster camera cannot represent the window wall.
  const surfaces=[];
  scene.traverseVisible(node=>{if(node.isMesh&&!node.isSkinnedMesh)surfaces.push(node);});
  // A window now includes a dirt-mapped glass pane. Probe opacity at
  // the ray UV. Opaque frame, plank or wall hits must still fail the test.
  const surfacesHit=ray.intersectObjects(surfaces,false);
  const hits=surfacesHit.filter(({object,uv,face})=>{
    const mat=Array.isArray(object.material)?object.material[face.materialIndex]:object.material;
    const image=mat.map?.image;
    if(!mat.transparent||mat.depthWrite||!mat.map?.isDataTexture||!image?.data||!uv)return true;
    const x=Math.min(image.width-1,Math.floor(uv.x*image.width));
    const y=Math.min(image.height-1,Math.floor(uv.y*image.height));
    const opacity=image.data[4*(x+y*image.width)+3]/255*mat.opacity;
    return !(opacity<.15);
  });
  results.push({id:a.id,collision:isBlocked(a.x,a.wall),visible:!hits.length,panes:surfacesHit.length-hits.length,hits:hits.slice(0,4).map(h=>({distance:h.distance,name:h.object.name,type:h.object.type}))});
 }
 return results;
};
window.shelterWalk=id=>{
 const layout=id==='cellar'?CELLAR:ATTIC;
 const p=layout.arrival;camera.position.set(p.x,floorAt(p.x,p.z)+PLAYER_EYE_HEIGHT,p.z);
 camera.lookAt(p.x,camera.position.y,p.z+1);isGrounded=true;verticalVelocity=0;setCrouching(false,true);
 pressedKeys.add('KeyW');for(let i=0;i<180;i++)updateMovement(1/60);pressedKeys.clear();
 return {offset:camera.position.z-p.z,inside:id==='cellar'?inCellar(camera.position.x,camera.position.z):inAttic(camera.position.x,camera.position.z),blocked:isBlocked(camera.position.x,camera.position.z)};
};
window.workshopPhoto=name=>{
 const before=camera.position.clone(),q=camera.quaternion.clone();
 const choices={
  workshop:[workshopOrigin.x,1.68,workshopOrigin.z+2.34,workshopOrigin.x,1.15,workshopOrigin.z-1.6],
  cellar:[CELLAR.x,1.68,CELLAR.z-1.8,CELLAR.x,1.12,CELLAR.z+1.3],
  attic:[ATTIC.x,1.68,ATTIC.z-1.3,ATTIC.x,1.20,ATTIC.z+1.3]
 };
 camera.position.set(...choices[name].slice(0,3));camera.lookAt(...choices[name].slice(3));window.renderOnce();
 const metrics={calls:renderer.info.render.calls,triangles:renderer.info.render.triangles};
 const image=renderer.domElement.toDataURL('image/jpeg',.91);
 camera.position.copy(before);camera.quaternion.copy(q);
 return {metrics,image};
};

window.workshopShelterSafety=()=>({
 cellarBlockedSight:!hasLineOfSightXZ(-75,CELLAR.z,CELLAR.arrival.x,CELLAR.arrival.z),
 atticBlockedSight:!hasLineOfSightXZ(CELLAR.arrival.x,CELLAR.arrival.z,ATTIC.arrival.x,ATTIC.arrival.z),
 interiorClearSight:hasLineOfSightXZ(CELLAR.arrival.x,CELLAR.arrival.z,CELLAR.x,CELLAR.z),
 cellarRefuge:isHumanShelter(CELLAR.arrival.x,CELLAR.arrival.z),atticRefuge:isHumanShelter(ATTIC.arrival.x,ATTIC.arrival.z),
 originalBunkerNotRefuge:!isHumanShelter(-68,UNDERGROUND_Z-34.2),
});

window.workshopShelterJump=()=>{
 camera.position.set(CELLAR.arrival.x,PLAYER_EYE_HEIGHT,CELLAR.arrival.z);
 setCrouching(false,true);stanceEyeHeight=PLAYER_EYE_HEIGHT;isGrounded=true;verticalVelocity=0;
 let peak=camera.position.y;pressedKeys.add('Space');for(let i=0;i<60;i++){updateMovement(1/60);peak=Math.max(peak,camera.position.y);}pressedKeys.clear();
 return {peak,grounded:isGrounded};
};
window.workshopCellarFacts=()=>{
 cellarArt.update(camera.position.x,camera.position.z,workshopFlags());
 const mesh=(m)=>({x:m.position.x+CELLAR.x,z:m.position.z+CELLAR.z,visible:m.visible});
 return {profile:runProfile,battery:mesh(cellarArt.battery),medkit:mesh(cellarArt.medkit),batteryTarget:{...workshopLayout[INTERIOR.cellarBattery].point},medkitTarget:{...workshopLayout[INTERIOR.cellarMedkit].point},flags:workshopFlags(),inventory:inventory.getSnapshot().slots};
};
window.workshopSaveSeed=()=>saveSystem.save({world:createWorldSaveSnapshot(),player:createPlayerSaveSnapshot()});
