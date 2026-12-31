// Real movement and ordinary button actions in deliberately varied routes.
// A checkpoint resets between routes, never during a traversal. No evidence,
// monster positions, quest flags or invulnerability are injected during play.
window.checkNonlinearRoutes=async(only=null)=>{
 const {createGridNavigator}=await import('./entities/entity-navigation.js');
 const nav=createGridNavigator({isBlocked:(x,z)=>[[0,0],[.22,0],[-.22,0],[0,.22],[0,-.22]].some(([dx,dz])=>isBlocked(x+dx,z+dz)),worldLimit:540,cellSize:.75,maxExpandedNodes:500000});
 const base=structuredClone({world:createWorldSaveSnapshot(),player:createPlayerSaveSnapshot()});
 const render=renderer.render;renderer.render=()=>{};
 const frame=(n=1,dt=.05)=>{for(let i=0;i<n;i++){clock.getDelta=()=>{clock.elapsedTime+=dt;return dt;};window.renderOnce();}};
 const stats=()=>({quest:questManager.getSnapshot().main.stageId,notebook:notebookCollected,tracks:tracksFollowed,
  evidence:[...evidenceArchive.getSnapshot().discoveredEvidence].sort(),hp:healthSystem.getSnapshot().current,batteries:inventory.getCount('flashlight-battery'),
  player:[camera.position.x,camera.position.z],entity:[entityGroup.position.x,entityGroup.position.z],active:stalkStarted&&stalkSpawned&&entityGroup.visible});
 let metres=0,frames=0;
 function reset(){
  releaseAllTouchInputs();pressedKeys.clear();journalOpen=false;journalOverlay.hidden=true;inventoryOpen=false;inventoryOverlay.hidden=true;pauseMenu.hidden=true;
  if(!applyCheckpoint(base))throw Error('Fresh fixture cannot restore');
  nav.invalidate();setCrouching(false,true);setFlashlightEnabled(false);touchPlaying=true;entityCaught=false;deathOverlay.hidden=true;verticalVelocity=0;isGrounded=true;
  metres=frames=0;frame(4);
 }
 function walk(x,z,{local=false}={}){
  const start=camera.position.clone();let last=camera.position.clone(),stalls=0,n=0;
  let path=local||nav.hasClearPath(start.x,start.z,x,z)?[{x,z}]:nav.findPath(start.x,start.z,x,z);
  if(!path.length)throw Error('No walkable route '+JSON.stringify([start.x,start.z,x,z]));
  let index=0;
  while(Math.hypot(camera.position.x-x,camera.position.z-z)>(local?.10:.42)){
   if(entityCaught||healthSystem.getSnapshot().current<=0)throw Error('Player died before route completed');
   if(++n>8500)throw Error('Route exhausted movement frame budget');
   const p=camera.position;
   while(index<path.length-1&&Math.hypot(p.x-path[index].x,p.z-path[index].z)<(local?.10:.35))index++;
   const next=path[index]??{x,z};const d=Math.hypot(p.x-next.x,p.z-next.z);
   camera.lookAt(next.x,p.y,next.z);pressedKeys.add('KeyW');
   // The test runner uses ordinary movement, includes predator updates and
   // chooses sprint as any player might when the creature begins a chase.
   const sprint=!local&&entityAI.getSnapshot().state==='chasing'&&d>3&&staminaSystem.canSprint();
   if(sprint)pressedKeys.add('ShiftLeft');
   const count=local?1:Math.max(1,Math.min(18,Math.floor(d/(sprint?.30:.1825))));
   const dt=local?Math.min(.05,d/3.65):.05;
   frame(count,dt);frames+=count;pressedKeys.delete('KeyW');pressedKeys.delete('ShiftLeft');
   if(isBlocked(p.x,p.z))throw Error('Player entered collider '+JSON.stringify([p.x,p.z]));
   if(!stalkStarted||!stalkSpawned||!entityGroup.visible)throw Error('Threat disabled during exploration');
   const moved=Math.hypot(p.x-last.x,p.z-last.z);metres+=moved;last=p.clone();stalls=moved<.015?stalls+1:0;
   if(stalls>10){
    if(local)throw Error('Blocked local doorway '+[p.x,p.z,x,z]);
    path=nav.findPath(p.x,p.z,x,z);index=0;
    if(!path.length||stalls>40)throw Error('Blocked travel '+[p.x,p.z,x,z]);
   }
  }
 }
 const near=(id,offsets=[[0,1.35],[0,-1.35],[1.35,0],[-1.35,0]],{local=false}={})=>{
  const p=interactionSystem.positionOf(id);if(!p)throw Error('Missing target '+id);
  const options=offsets.map(([x,z])=>({x:p.x+x,z:p.z+z})).filter(q=>!isBlocked(q.x,q.z)&&(local||![[.22,0],[-.22,0],[0,.22],[0,-.22]].some(([x,z])=>isBlocked(q.x+x,q.z+z))));
  if(!options.length)throw Error('No clear target approach '+id);
  for(const q of options){
   if(!local&&!nav.hasClearPath(camera.position.x,camera.position.z,q.x,q.z)&&!nav.findPath(camera.position.x,camera.position.z,q.x,q.z).length)continue;
   walk(q.x,q.z,{local});camera.lookAt(p.x,camera.position.y,p.z);frame(2);
   if(interactionSystem.getCurrent()?.id===id)return;
  }
  throw Error('Wrong contextual target for '+id+': '+interactionSystem.getCurrent()?.id);
 };
 const touch=(id,expectDisabled=false)=>{
  if(interactionSystem.getCurrent()?.id!==id)throw Error('Expected contextual action '+id);
  if(expectDisabled){if(!interactionButton.disabled)throw Error('Locked target offered action '+id);interactionButton.click();return;}
  if(interactionButton.disabled)throw Error('Unexpected lock '+id);
  interactionButton.click();
  if(journalOpen)journalCloseButton.click();
  frame(2);
 };
 const note=()=>{near('field-notebook');touch('field-notebook');};
 const rec=()=>{near('field-recording-01',[[0,-1.35],[0,1.35],[1.4,0],[-1.4,0]]);touch('field-recording-01');};
 const battery=id=>{near(id);touch(id);};
 const camp=()=>walk(0,11);
 const tracks=()=>{
  const points=[[tracksEnd.x,tracksEnd.y+1.4],[tracksEnd.x-1.5,tracksEnd.y],[tracksEnd.x,tracksEnd.y-1.8]].filter(([x,z])=>!isBlocked(x,z));
  if(!points.length)throw Error('No tracks approach');walk(...points[0]);frame(2);
 };
 const drop=()=>{
  // Bring the battery to clear ground first; use the actual bag/drop buttons.
  camp();camera.lookAt(0,camera.position.y,8);pauseGame();inventoryButton.click();
  const slot=inventory.getSnapshot().slots.findIndex(s=>s?.itemId==='flashlight-battery');if(slot<0)throw Error('Battery missing before drop');
  inventorySlotsElement.children[slot].click();inventoryDropButton.click();
  if(inventory.getCount('flashlight-battery')!==0)throw Error('Drop failed');
  const index=batteryPickups.findIndex((p,i)=>i>=fixedBatteries&&!p.collected);if(index<0)throw Error('Dropped pickup missing');
  inventoryCloseButton.click();resumeButton.click();frame(3);
  const pickup=batteryPickups[index];if(interactionSystem.getCurrent()?.id!==`battery-${index}`){walk(pickup.x,pickup.z);frame(2);}
  touch(`battery-${index}`);if(inventory.getCount('flashlight-battery')!==1)throw Error('Drop/pickup duplication');
 };
 const cabin=()=>{
  walk(village.x,village.z+4.2);walk(village.x,village.z+3.2);frame(1);
  touch('cabin-entry-door');nav.invalidate();walk(village.x,village.z+.75,{local:true});walk(village.x+1.1,village.z+.75,{local:true});frame(2);
  touch('cabin-record');walk(village.x,village.z+.75,{local:true});walk(village.x,village.z+3.2,{local:true});
 };
 const lockedLumen=()=>{
  const link=createPassageLinks({sites,cave:caveState,bunker:bunkerState}).find(l=>l.id==='lumen-facility'&&l.inbound);
  near('lumen-facility-in',[[0,0],[0,1],[0,-1],[1,0],[-1,0]]);touch('lumen-facility-in',true);
  if(link.unlocked()||camera.position.z>400)throw Error('Premature LUMEN transition');
 };
 const checkpoint=async()=>{
  const settle=async()=>{for(let i=0;i<200&&checkpointWriting;i++)await new Promise(resolve=>setTimeout(resolve,10));if(checkpointWriting)throw Error("Checkpoint write did not settle");};
  await settle();
  const expected=stats(),saved=structuredClone({world:createWorldSaveSnapshot(),player:createPlayerSaveSnapshot()});
  if(!validateCheckpoint(saved))throw Error('Legitimate route produced invalid save');
  pauseGame();saveCheckpointButton.click();await settle();
  const committed=await saveSystem.load({validate:validateCheckpoint});
  if(!committed||JSON.stringify(committed.player.transform.position)!==JSON.stringify(saved.player.transform.position))throw Error("Explicit save did not persist the current position: "+JSON.stringify({expected,committed:committed?.player.transform.position}));
  resumeButton.click();camp();await settle();const loaded=await saveSystem.load({validate:validateCheckpoint});
  if(!loaded||!applyCheckpoint(loaded))throw Error('Route checkpoint did not reload');
  const actual=stats();for(const key of ['quest','notebook','tracks','evidence','batteries','player'])if(JSON.stringify(actual[key])!==JSON.stringify(expected[key]))throw Error('Save changed '+key+': '+JSON.stringify({expected:expected[key],actual:actual[key],loaded:loaded.player.transform.position}));
  frame(4);if(!stats().active)throw Error('Restore disabled predator');
 };
 const plans=[
  ['skip both / ordinary loop',()=>{camp();near('field-notebook');camp();},[],false,false],
  ['notebook then return',()=>{note();camp();},['field-notebook'],true,false],
  ['recording before notebook / return',()=>{rec();camp();},['field-recording-01'],false,false],
  ['notebook then recorder',()=>{note();rec();},['field-notebook','field-recording-01'],true,false],
  ['recorder then notebook',()=>{rec();note();},['field-notebook','field-recording-01'],true,false],
  ['battery before notebook',()=>{battery('battery-0');note();},['field-notebook'],true,false],
  ['second battery before recorder',()=>{battery('battery-1');rec();},['field-recording-01'],false,false],
  ['drop battery and retrieve',()=>{battery('battery-0');drop();},[],false,false],
  ['visit tracks before any evidence',()=>{tracks();camp();},[],false,false],
  ['later cabin record then return to notebook',()=>{cabin();note();},['cabin-record','field-notebook'],true,false],
  ['premature locked LUMEN',()=>{lockedLumen();},[],false,false],
  ['recording and supplies before checkpoint',async()=>{rec();battery('battery-0');await checkpoint();},['field-recording-01'],false,false],
 ];
 const rows=[];
 try{
  for(const [name,route,evidence,notebookExpected,tracksExpected] of plans){
   if(only&&name!==only)continue;
   try{
    reset();await route();const row=stats();
    if(!row.active||row.notebook!==notebookExpected||row.tracks!==tracksExpected||JSON.stringify(row.evidence)!==JSON.stringify([...evidence].sort()))throw Error('Fabricated or missing evidence '+JSON.stringify(row));
    rows.push({name,pass:true,metres:Math.round(metres),frames,...row});
   }catch(error){rows.push({name,pass:false,error:String(error),metres,frames,state:stats()});}
   console.log('NONLINEAR',JSON.stringify(rows.at(-1)));
  }
  return rows;
 }finally{renderer.render=render;releaseAllTouchInputs();pressedKeys.clear();}
};
