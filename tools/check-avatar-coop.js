// Read-only avatar instrumentation for the actual peer rendering path. Record
// animation transitions even between protocol polling rounds.
const avatarTrace=[];
const avatarNetStep=window.netStep;
const avatarRender=renderer.render.bind(renderer);
window.netStep=(n=3)=>{
  for(let i=0;i<n;i++){
    avatarNetStep(1);
    const clip=remoteResearcher?.controller.activeName;
    if(clip&&remotePlayerRoot.visible&&avatarTrace.at(-1)!==clip)avatarTrace.push(clip);
  }
};
window.netAvatarFacts=()=>{
  let skins=0,bones=0,jacket=null;
  remoteResearcher?.root.traverse(o=>{
    if(o.isSkinnedMesh){skins++;bones=Math.max(bones,o.skeleton.bones.length);}
    for(const m of Array.isArray(o.material)?o.material:[o.material])if(m?.name==='Field jacket')jacket=m.color.getHex();
  });
  const torch=remoteResearcher?.spot;
  const direction=torch?torch.target.getWorldPosition(new THREE.Vector3()).sub(torch.getWorldPosition(new THREE.Vector3())).normalize():null;
  return {torch:torch?{intensity:torch.intensity,distance:torch.distance,direction:direction.toArray()}:null,loaded:!!remoteResearcher,visible:remotePlayerRoot.visible,fallback:remoteBody.visible||remoteHead.visible,skins,bones,jacket,
    clips:remoteResearcher?.controller.clipNames??[],clip:remoteResearcher?.controller.activeName??null,
    trace:[...avatarTrace],remaining:remoteInteractionRemaining,remote:remoteSnapshotBuffer.sample(),local:camera.position.toArray()};
};
window.netAvatarRender=()=>{avatarRender(scene,camera);return {calls:renderer.info.render.calls,triangles:renderer.info.render.triangles};};
window.netAvatarApproach=()=>{
  const t=interactionSystem.update(camera.position,true);return t?.id??null;
};

window.netAvatarInputFacts=()=>({playing:touchPlaying,paused:!pauseMenu.hidden,controls:mobileControls.className,body:document.body.className,fullscreen:document.fullscreenElement?.id,hidden:document.hidden,status:statusLabel.textContent,health:healthSystem.getSnapshot(),joystick:[joystickX,joystickY],sprint:touchSprint.active,mode:controlSettings.sprintMode});

window.netTorchCameraPitch=pitch=>{camera.rotation.x=pitch;};
