// Audit every timber interior using actual collision/movement and renderer.
window.checkInteriors=async(capture=false)=>{
 const {villageOffsets,inTimberBuilding}=await import('./world/valley.js');
 const rows=[],saves={world:createWorldSaveSnapshot(),player:createPlayerSaveSnapshot()};
 const cabins=[...sites.filter(s=>['hut','settlement'].includes(s.kind)),...villageOffsets.map(([dx,dz],i)=>({id:'podhorie-'+(i+1),x:village.x+dx,z:village.z+dz}))];
 const prior=touchPlaying;touchPlaying=true;setCabinDoorVisual('entry',true);setCabinDoorVisual('storeroom',true);
 for(const {id,x,z} of cabins){
   // Spawn only outside each building; enter and exit using the normal game movement.
   camera.position.set(x,floorAt(x,z+4.5)+PLAYER_EYE_HEIGHT,z+4.5);camera.lookAt(x,camera.position.y,z);
   isGrounded=true;entityGroup.visible=false;
   const frames=(n,key)=>{pressedKeys.add(key);for(let i=0;i<n;i++)updateMovement(1/60);pressedKeys.clear();};
   let initial=camera.position.z;
   const views=[];
   const shot=(name,dx,dz,dy)=>{camera.lookAt(camera.position.x+dx,camera.position.y+dy,camera.position.z+dz);const started=sceneStarted,playing=touchPlaying;sceneStarted=true;touchPlaying=false;window.renderOnce();sceneStarted=started;touchPlaying=playing;const {calls,triangles}=renderer.info.render;views.push({name,calls,triangles,image:capture?renderer.domElement.toDataURL('image/jpeg',.91):null});};
   shot('entrance',0,-1,-.05);
   // No debug teleport after entering: movement/collision determines success.
   frames(72,'KeyW');const entered=inTimberBuilding(camera.position.x,camera.position.z),depth=initial-camera.position.z;
   shot('room',-.58,-1,-.16);shot('room-right',.67,-1,-.15);
   camera.lookAt(x,camera.position.y,camera.position.z-1);frames(150,'KeyS');
   const exited=camera.position.z>z+3.4;
   rows.push({id,x,z,entered,exited,depth,views});
 }
 touchPlaying=prior;applyCheckpoint(saves);return rows;
};
