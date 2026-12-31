window.auditFacts=()=>({pos:camera.position.toArray(),yaw:camera.rotation.y,joystick:[joystickX,joystickY],evidence:evidenceArchive.getSnapshot().discoveredEvidence,objective:objectiveText.textContent,crouching,torch:flashlightOn,hp:healthSystem.getSnapshot().current,checkpointWriting,saveText:pauseCheckpointStatus.textContent});
window.auditWalk=(n)=>{for(let i=0;i<n;i++)updateMovement(1/60);return auditFacts();};
window.auditCamp=()=>{camera.position.set(2.35,floorAt(2.35,-25.35)+PLAYER_EYE_HEIGHT,-25.35);camera.lookAt(2.35,camera.position.y,-27.5);window.renderOnce();return interactionSystem.update(camera.position,true)?.id;};
window.auditSavePoll=()=>{updateAutosave(2.1);return auditFacts();};
window.auditSaved=()=>saveSystem.load().then(s=>s&&({evidence:s.world.story.evidenceArchive.discoveredEvidence,pos:s.player.transform.position,recovered:s.recovered}));

window.auditGraphics=()=>({...graphicsSettings.get(),rendererRatio:renderer.getPixelRatio(),rendererExposure:renderer.toneMappingExposure});
