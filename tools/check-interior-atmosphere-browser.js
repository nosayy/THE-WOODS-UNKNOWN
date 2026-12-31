window.atmosphereProof=async (id, point='near')=>{
 const r=atmosphericRooms.find(r=>r.id===id);
 if(!r)throw Error('missing room '+id);
 const target=interactionSystem.positionOf('ambient-inspect-'+id);
 const options=[[-1.45,-.75],[-1.45,-.62],[-.65,-1.45],[-.75,-1.14],[-1.1,-.72],[-1.95,-.91]];
 let selected=null;
 for(const [x,z] of options){
  if(isBlocked(r.x+x,r.z+z)||Math.hypot(r.x+x-target.x,r.z+z-target.z)>1.05)continue;
  camera.position.set(r.x+x,1.68,r.z+z);
  if(interactionSystem.update(camera.position,true)?.id==='ambient-inspect-'+id){selected=[x,z];break;}
 }
 if(!selected)throw Error('No reachable optional interaction for '+id);
 camera.lookAt(r.x-1.45,1.05,r.z-1.72);
 entityGroup.visible=false;
 interiorAtmosphere.update(camera,40,null);
 const p=interiorAtmosphere.debug();
 audioEngine.updateInteriorAcoustics(p.room,p.rain);
 const current=interactionSystem.update(camera.position,true);
 return {p,selected:current?.id??null,blocked:isBlocked(camera.position.x,camera.position.z),audio:audioEngine.interiorAcoustics?.debug()};
};
window.atmosphereDamage=()=>{
 const r=atmosphericRooms.find(r=>r.id==='hut1200');
 camera.position.set(r.x,1.68,r.z);
 interiorAtmosphere.update(camera,40,{x:r.x+r.halfX+.6,z:r.z-.7,visible:false});
 const before=interiorAtmosphere.debug();
 interiorAtmosphere.update(camera,40.5,{x:r.x+r.halfX+.6,z:r.z-.7,visible:true});
 const after=interiorAtmosphere.debug();
 return {before,after};
};
window.atmosphereProgress=()=>({notebookCollected,evidence:evidenceArchive.getSnapshot().discoveredEvidence,quest:questManager.getSnapshot(),kind:journalKind,overlay:journalOpen});
window.atmosphereRain=()=>{
 camera.position.set(3.0,1.68,-17);camera.lookAt(3.4,1.1,-28.9);
 const outside=interiorAtmosphere.update(camera,40,null);audioEngine.updateInteriorAcoustics(outside.room,outside.rain);
 return {state:interiorAtmosphere.debug(),audio:audioEngine.interiorAcoustics?.debug()};
};
window.atmosphereRender=(id)=>{
 const r=atmosphericRooms.find(r=>r.id===id);
 camera.position.set(r.x+(id==='village-0'?-1.25:0),1.68,r.z+(id==='village-0'?.3:2.08));
 camera.lookAt(r.x+(id==='village-0'?-3.1:-1.55),1.55,r.z+(id==='village-0'?.3:-1.5));
 entityGroup.visible=false;
 // Keep the genuine scene/floor/lighting; test snapshot at forced rain time.
 window.renderOnce();interiorAtmosphere.update(camera,40,null);renderer.render(scene,camera);
 const mirror=scene.children.flatMap(g=>g.children).find(g=>g.isReflector);
 return {calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,state:interiorAtmosphere.debug(),mirror:mirror?.getRenderTarget()?.width??null,image:renderer.domElement.toDataURL('image/jpeg',.92)};
};
