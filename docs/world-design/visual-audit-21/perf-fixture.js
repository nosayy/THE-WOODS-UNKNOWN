window.auditPerfProbe=(p)=>{
 const q=document.querySelector('#graphics-quality');q.value='high';q.dispatchEvent(new Event('change'));
 const y=floorAt(p.x,p.z)+PLAYER_EYE_HEIGHT;clock.getDelta=()=>1/60;clock.elapsedTime=p.time||40;camera.position.set(p.x,y,p.z);
 const a=p.yaw*Math.PI/180;camera.lookAt(p.x+Math.sin(a),y-.08,p.z+Math.cos(a));setFlashlightEnabled(true);isGrounded=true;hasPreviousSnapshotPosition=false;
 window.renderOnce();window.renderOnce();renderer.getContext().finish();const r=renderer.info.render,full={calls:r.calls,triangles:r.triangles};
 const projection=valley.waterReflectionState?.();const state=renderer.shadowMap.enabled;
 // Same main scene render, not frame timings: compare direct render with/without shadow map.
 renderer.info.reset();renderer.render(scene,camera);renderer.getContext().finish();const mainShadow={calls:r.calls,triangles:r.triangles};
 renderer.shadowMap.enabled=false;renderer.info.reset();renderer.render(scene,camera);renderer.getContext().finish();const noShadow={calls:r.calls,triangles:r.triangles};renderer.shadowMap.enabled=state;
 return {p,full,mainShadow,noShadow,shadowDelta:{calls:mainShadow.calls-noShadow.calls,triangles:mainShadow.triangles-noShadow.triangles},reflection:projection,resources:auditResources()};
};
