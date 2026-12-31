// Audit-only deterministic control driver. No gameplay mutations, teleport, quest grants,
// forced predator state or health edits. The normal frame callback runs for every interval;
// only GPU rendering is skipped. Route waypoints come from the validated campaign harness.
window.auditLiveRoute=async(policy='adaptive',includeInvestigation=true)=>{
 const {createGridNavigator}=await import('./entities/entity-navigation.js');
 const {bridges}=await import('./world/valley.js');
 const nav=createGridNavigator({isBlocked:(x,z)=>[[0,0],[.22,0],[-.22,0],[0,.22],[0,-.22]].some(([dx,dz])=>isBlocked(x+dx,z+dz)),worldLimit:540,cellSize:.75,maxExpandedNodes:500000});
 const frames=[],trace=[],events=[],damage=[],stateTime={},zoneTime={},attackPhases={},attackTransitions=[],seenCells=new Set();
 let seconds=0,walked=0,repeated=0,activeTime=0,movingTime=0,threatTime=0,safeTime=0,nearTime=0,pausedTime=0,blockedTime=0,lastSample=-1,lastHp=healthSystem.getSnapshot().current,stage='spawn',lastCell=null,nearest=Infinity,completed=false,error=null,frameCount=0;
 let lastPhase='idle',lastState=null,cellRepeated=false,undergroundTime=0,entityUndergroundTime=0,bothUndergroundTime=0,sameLayerTime=0,batteryDrainPaused=0,lastCharge=flashlightCharge,firstEncounter=null,chaseIntervals=[],quietIntervals=[],chaseStart=null,quietStart=null,modalProbes=[],listenAt=25,listenCount=0,controlStop=false;
 const facts=()=>({t:+seconds.toFixed(2),stage,objective:objectiveText.textContent,quest:questManager.getSnapshot().main.stageId,player:camera.position.toArray().map(x=>+x.toFixed(3)),entity:entityGroup.position.toArray().map(x=>+x.toFixed(3)),distance:+Math.hypot(camera.position.x-entityGroup.position.x,camera.position.z-entityGroup.position.z).toFixed(2),visible:entityGroup.visible,state:entityAI.getSnapshot().state,phase:entityAttackSequence.getSnapshot().phase,health:healthSystem.getSnapshot().current,battery:+flashlightCharge.toFixed(3),torch:flashlightOn,stamina:+staminaSystem.getSnapshot().current.toFixed(2),safe:safePredatorRefuge(camera.position.x,camera.position.z),paused:!pauseMenu.hidden||journalOpen||inventoryOpen||evidenceArchiveOpen||!touchPlaying,progress:walked,profile:runProfile,area:audioEngine.zone,pressure:encounterPacing.snapshot()});
 const mark=(kind,detail={})=>{const f={kind,...facts(),...detail};events.push(f);console.log('AUDIT '+JSON.stringify(f));};
 const initial=facts();
 const draw=renderer.render.bind(renderer);renderer.render=()=>{};
 let nextShot=0;
 const capture=(tag,f)=>{const r=renderer.info.render;frames.push({...f,tag,calls:r.calls,triangles:r.triangles,image:renderer.domElement.toDataURL('image/jpeg',.91)});};
 const step=(dt=.05,walking=false)=>{
  const before=camera.position.clone();
  const shot=seconds>=nextShot; if(shot){renderer.render=draw;renderer.info.reset();}
  clock.getDelta=()=>{clock.elapsedTime+=dt;return dt;};window.renderOnce();seconds+=dt;frameCount++;
  if(shot){capture('route',facts());nextShot=seconds+14;renderer.render=()=>{};}
  const f=facts(),d=Math.hypot(camera.position.x-before.x,camera.position.z-before.z);
  if(d<1){walked+=d;const cell=Math.floor(camera.position.x/2)+','+Math.floor(camera.position.z/2);if(cell!==lastCell){cellRepeated=seenCells.has(cell);seenCells.add(cell);lastCell=cell;}if(cellRepeated)repeated+=d;} // jumps from passage transitions excluded
  const active=!f.paused&&!entityCaught;if(active){activeTime+=dt;if(d>.001)movingTime+=dt;if(walking&&d<.001)blockedTime+=dt;stateTime[f.state]=(stateTime[f.state]||0)+dt;zoneTime[f.area]=(zoneTime[f.area]||0)+dt;
    const underground=camera.position.z>400,predatorBelow=entityGroup.position.z>400;if(underground)undergroundTime+=dt;if(predatorBelow)entityUndergroundTime+=dt;if(underground&&predatorBelow)bothUndergroundTime+=dt;
    const same=(underground===predatorBelow);if(same)sameLayerTime+=dt;
    const chase=same&&f.visible&&['chasing','attacking'].includes(f.state);if(chase){threatTime+=dt;if(chaseStart===null)chaseStart=f.t;if(firstEncounter===null)firstEncounter=f;}else if(chaseStart!==null){chaseIntervals.push([chaseStart,f.t]);chaseStart=null;}
    if(f.pressure.releasing){if(quietStart===null)quietStart=f.t;}else if(quietStart!==null){quietIntervals.push([quietStart,f.t]);quietStart=null;}
    if(f.visible&&same){nearest=Math.min(nearest,f.distance);if(f.distance<18)nearTime+=dt;}if(f.safe)safeTime+=dt;
  }else {pausedTime+=dt;batteryDrainPaused+=Math.max(0,lastCharge-flashlightCharge);}lastCharge=flashlightCharge;
  if(f.health!==lastHp){damage.push({...f,delta:f.health-lastHp});console.log('AUDIT DAMAGE '+JSON.stringify(damage.at(-1)));lastHp=f.health;}
  if(f.phase!==lastPhase){attackPhases[f.phase]=(attackPhases[f.phase]||0)+1;attackTransitions.push({...f,clip:predatorAttackClip,hit:entityAttackSequence.getSnapshot().hit,playerSpeed:Math.hypot(localSnapshotVelocity.x,localSnapshotVelocity.z),entityFootY:floorAt(entityGroup.position.x,entityGroup.position.z),playerFootY:floorAt(camera.position.x,camera.position.z)});lastPhase=f.phase;}
  if(f.state!==lastState){trace.push({kind:'state',...f});lastState=f.state;}
  if(seconds-lastSample>=5){trace.push({kind:'sample',...f});lastSample=seconds;}
  if(entityCaught||f.health<=0)throw Error('Player died during '+stage+' at '+f.t+'s');
 };
 const wait=(s)=>{pressedKeys.clear();for(let i=0;i<Math.ceil(s/.05);i++)step(.05);};
 function walk(x,z){
  const start=camera.position.clone();let stagnant=0,frames=0;
  while(Math.hypot(x-camera.position.x,z-camera.position.z)>.025){
   if(++frames>10000)throw Error('Path time bound '+stage+' '+[x,z]);
   const p=camera.position.clone(),distance=Math.hypot(x-p.x,z-p.z);
   const danger=['chasing','attacking'].includes(entityAI.getSnapshot().state)&&entityGroup.visible&&Math.hypot(p.x-entityGroup.position.x,p.z-entityGroup.position.z)<14;
   if(policy==='control'&&!controlStop&&danger&&Math.hypot(p.x-entityGroup.position.x,p.z-entityGroup.position.z)<3){controlStop=true;mark('control-stop');wait(3);mark('control-resume');}
   if(policy==='cautious'&&walked>=listenAt&&!danger){wait(4);listenCount++;listenAt=walked+25;}
   const sprint=(policy==='adaptive'||policy==='cautious')&&danger&&staminaSystem.canSprint()&&distance>1;
   camera.lookAt(x,p.y,z);pressedKeys.add('KeyW');if(sprint)pressedKeys.add('ShiftLeft');else pressedKeys.delete('ShiftLeft');
   step(Math.min(.05,distance/(sprint?6.1:3.65)),true);
   if(Math.hypot(camera.position.x-p.x,camera.position.z-p.z)<.001)stagnant++;else stagnant=0;
   if(stagnant>40)throw Error('Blocked for 2s toward '+[x,z]+' from '+camera.position.toArray());
  }
  pressedKeys.clear();
 }
 function travel(x,z){const p=camera.position;if(!nav.hasClearPath(p.x,p.z,x,z)){nav.invalidate();const path=nav.findPath(p.x,p.z,x,z);if(!path.length)throw Error('Route unavailable '+[p.x,p.z,x,z]);for(const q of path)walk(q.x,q.z);}walk(x,z);}
 function use(id,x,z,local=false){
  stage=id;if(local)walk(x,z);else travel(x,z);
  const target=interactionSystem.update(camera.position,true);
  if(target?.id!==id||!interactionSystem.interact())throw Error('Cannot interact '+id+' selected '+target?.id+' '+target?.getPrompt().actionLabel);
  mark('interaction',{id});
  if(journalOpen&&id!=='cabin-radio-choice'){if(policy==='pause'&&id==='field-notebook'){const before=facts();wait(60);modalProbes.push({modal:'journal',before,after:facts()});}else wait(policy==='cautious'?12:1);closeJournal();}
  if(id!=='cabin-radio-choice')wait(.15);
 }
 function hint(expected){if(objectiveText.textContent!==expected)throw Error('Objective mismatch expected '+expected+' got '+objectiveText.textContent);}
 function investigate(index){if(!includeInvestigation)return;const s=investigationPositions[index];const {x,z}=s.approach;if(index===2){walk(camera.position.x,UNDERGROUND_Z-34.2);walk(x,UNDERGROUND_Z-34.2);walk(x,z);}else if(index===3)walk(x,z);else travel(x,z);use(s.id,x,z,true);if(index===2)walk(x,UNDERGROUND_Z-34.2);}
 try{
  mark('start');wait(1);
  use('field-notebook',2.35,-25.35);hint('Zistiť, kam vedú stopy');
  if(policy==='pause'){pauseButton.click();let before=facts();wait(60);modalProbes.push({modal:'pause',before,after:facts()});inventoryButton.click();before=facts();wait(60);modalProbes.push({modal:'inventory',before,after:facts()});completed=true;throw Error('PROBE_COMPLETE');}
  use('field-recording-01',4.65,-30.25);
  stage='footprints';for(const [x,z] of footprintPairs)travel(x,z);travel(tracksEnd.x,tracksEnd.y);wait(.5);
  if(!tracksFollowed)throw Error('Tracks not followed naturally');hint('Preveriť Podhorie');mark('tracks');
  const home=(id,x,z)=>use(id,village.x+x,village.z+z,id!=='cabin-entry-door');
  stage='Podhorie approach';travel(village.x,village.z+3.4);home('cabin-entry-door',0,3.2);walk(village.x,village.z+.75);
  home('cabin-record',1.1,.75);wait(3.5);home('cabin-tool',-1.7,.75);home('cabin-case-latch',1.1,1.7);home('cabin-case-lid',1.1,1.7);wait(.8);home('cabin-key',1.1,1.7);home('cabin-storeroom-door',0,.65);walk(village.x,village.z-1);home('cabin-route-map',-1.5,-.72);hint('Preskúmať Jaskyňu tieňov');
  walk(village.x,village.z-1);walk(village.x,village.z+3.4);investigate(0);
  const caveMouth=sites.find(p=>p.id==='shadow-cave'),bridge=bridges[0],dx=Math.sin(bridge.angle),dz=-Math.cos(bridge.angle);
  stage='bridge';travel(bridge.x+14*dx,bridge.z+14*dz);walk(bridge.x-14*dx,bridge.z-14*dz);
  use('shadow-cave-in',caveMouth.x,caveMouth.z-9);if(camera.position.z<400)throw Error('Cave transition failed');
  const below=(id,x,z)=>use(id,x,UNDERGROUND_Z+z,x>=-64);
  below('cave-record',-17.2,-33.25);investigate(1);walk(-32.2,UNDERGROUND_Z-34.2);wait(3.5);below('cave-wheel',-32.2,-32.6);walk(-32.2,UNDERGROUND_Z-34.2);below('cave-crystal',-40.2,-34.2);walk(-53,UNDERGROUND_Z-34.2);
  below('bunker-record',-56.3,-36);below('bunker-keycard',-56.3,-33.5);below('bunker-lab-door',-63,-34.2);below('lab-report',-68.7,-36);investigate(2);
  const action=id=>{const p=LUMEN_ACTIONS[id];below(id,p.x,p.z);};
  action('lumen-module');action('lumen-route-bright');action('lumen-module-socket');action('bunker-power-console');wait(3.5);below('lumen-terminal',-75.4,-34.2);below('lumen-facility-out',-71.6,-35.6);
  use('watchtower-ladder',tower.x,tower.z+4.1);walk(tower.x,tower.z-2);investigate(3);walk(tower.x,tower.z+2.1);
  const ladder=interactionSystem.update(camera.position,true);if(ladder?.id!=='watchtower-ladder'||!interactionSystem.interact()||camera.position.y>2)throw Error('Tower descent failed');mark('interaction',{id:'watchtower-ladder-down'});
  use('signal-mast-return',tower.x+6,tower.z-1);wait(3.5);stage='return to Podhorie';travel(village.x,village.z+3.4);walk(village.x,village.z+1.2);home('cabin-radio-return',1.1,1.2);home('cabin-radio-choice',1.1,1.2);
  if(!submitRadioChoice('answer')||getRadioChoiceOutcome(getCampaignUnlockedAreas())!=='answer')throw Error('Ending failed');mark('ending',{outcome:'answer'});completed=true;
 }catch(e){if(e.message!=='PROBE_COMPLETE'){error=e.message;mark('error',{error});}}finally{pressedKeys.clear();}
 if(chaseStart!==null)chaseIntervals.push([chaseStart,seconds]);if(quietStart!==null)quietIntervals.push([quietStart,seconds]);
 renderer.render=draw;return {frames,policy,includeInvestigation,completed,error,initial,final:facts(),seconds,frameCount,activeTime,movingTime,pausedTime,threatTime,nearTime,safeTime,blockedTime,walked,repeated2mCellTravelMeters:repeated,undergroundTime,entityUndergroundTime,bothUndergroundTime,sameLayerTime,batteryDrainPaused,firstEncounter,chaseIntervals,quietIntervals,modalProbes,listenCount,unique2mCells:seenCells.size,nearest,stateTime,zoneTime,attackPhases,attackTransitions,damage,events,trace,evidence:evidenceArchive.getSnapshot().discoveredEvidence,storyCues:storySuspense.snapshot().played};
};

window.auditPrepare=async()=>{ 
 const old=camera.position.clone(),q=camera.quaternion.clone();
 camera.position.set(216,floorAt(216,34)+PLAYER_EYE_HEIGHT,34);camera.lookAt(220,camera.position.y-1,22);
 const end=performance.now()+25000;
 while(performance.now()<end){
   valley.update(216,34,4,false,2,camera);
   let g=false,t=false,u=false;
   scene.traverse(n=>{if(n.material?.name==='woods-ground-photogrammetry'&&n.material.map?.image?.width>=1024)g=true;if(n.name==='forest-authored-source'&&n.visible)t=true;if(n.name==='woods-authored-understory'&&n.visible)u=true;});
   if(g&&t&&u&&importedEntity)break;
   await new Promise(r=>setTimeout(r,80));
 }
 camera.position.copy(old);camera.quaternion.copy(q);hasPreviousSnapshotPosition=false;
};