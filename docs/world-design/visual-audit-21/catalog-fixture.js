window.auditCatalogPrepare=async()=>{
 sceneStarted=true;touchPlaying=false;entityGroup.visible=false;stalkFinished=true;stalkStarted=false;clock.getDelta=()=>1/60;
 const q=document.querySelector('#graphics-quality');q.value='high';q.dispatchEvent(new Event('change'));ensureRemoteResearcher();
 const x=216,z=34;camera.position.set(x,floorAt(x,z)+PLAYER_EYE_HEIGHT,z);camera.lookAt(x+4,camera.position.y-1,z-12);
 const t=performance.now()+25000;
 while(performance.now()<t){
   valley.update(x,z,4,false,2,camera);
   let g=false,f=false,u=false;scene.traverse(n=>{if(n.material?.name==='woods-ground-photogrammetry'&&n.material.map?.image?.width>=1024&&n.material.normalMap?.image?.width>=1024)g=true;if(n.name==='forest-authored-source'&&n.visible)f=true;if(n.name==='woods-authored-understory'&&n.visible)u=true;});
   const hdr=cinematicLighting.update({profile:graphicsSettings.get(),outside:true,torch:true}).hdrReady;
   if(g&&f&&u&&hdr&&importedEntity&&remoteResearcher)return {g,f,u,hdr,entity:!!importedEntity,remote:!!remoteResearcher};
   await new Promise(r=>setTimeout(r,80));
 }
 throw Error('Asset readiness timeout');
};
window.auditCatalogPoses=async()=>{
 const {MAP_LANDMARKS,MAP_ROUTES}=await import('./world/map-layout.js');
 const {pixelToWorld}=await import('./world/map-projection.js'); const {wet,shoreDistance,terrain}=await import('./world/valley.js');
 const rows=[];
 const safe=(x,z)=>!isBlocked(x,z)&&Number.isFinite(floorAt(x,z));
 function add(id,x,z,tx,tz,dy=0,wetTime=4,group='landmark',yAbsolute=null,torch=true){rows.push({id,x,z,tx,tz,dy,wetTime,group,yAbsolute,torch,blocked:!safe(x,z)});}
 function radial(id,x,z,d,dy,group,wetTime=4){
  const rs=[0,Math.PI/8,-Math.PI/8,Math.PI/4,-Math.PI/4,Math.PI/2,-Math.PI/2,Math.PI];
  for(let k=0;k<rs.length;k++){let a=rs[k],cx=x+Math.sin(a)*d,cz=z+Math.cos(a)*d;if(safe(cx,cz)){add(id,cx,cz,x,z,dy,wetTime,group);return;}}
  add(id,x,z+d,x,z,dy,wetTime,group);
 }
 add('spawn',0,11,0,-15,0,4,'camp');
 add('camp-rain',1,-19.8,5.5,-28.6,-.4,40,'camp');
 add('camp-ground',2.1,-21,2.2,-23.25,-1.5,40,'camp');
 add('tracks',9,-41,12,-55,-.45,4,'trail');
 add('forest-route',216,34,220,22,-1,4,'forest');
 // All 12 map-labelled landmarks, including non-campaign lakes and ridge.
 for(const l of MAP_LANDMARKS){
   const {x,z}=pixelToWorld(l.anchor.x,l.anchor.y);
   if(l.kind==='lake'){
    let placed=false;
    for(const a of [0,Math.PI/2,Math.PI,3*Math.PI/2,Math.PI/4]){
     for(let d=2;d<=160;d+=2){const cx=x+Math.sin(a)*d,cz=z+Math.cos(a)*d;
      if(shoreDistance(cx,cz)>2&&shoreDistance(cx,cz)<8&&safe(cx,cz)){add(l.id,cx,cz,x,z,-.35,40,'lake');placed=true;break;}
     }
     if(placed)break;
    }
    if(!placed)radial(l.id,x,z,90,-.35,'lake',40);
   }else if(l.kind==='cave')radial(l.id+'-portal',x,z,8,0,'landmark');
   else if(l.kind==='watchtower')radial(l.id,x,z,18,3,'landmark');
   else if(l.kind==='settlement'||l.kind==='facility')radial(l.id+'-exterior',x,z,11,0,'landmark');
   else if(l.kind==='mountain-region')radial(l.id,x,z,18,1,'region');
   else radial(l.id,x,z,10,-.3,'region');
 }
 // hut interior roles (not asserting gated items unlocked).
 for(const r of atmosphericRooms.filter(p=>p.type==='hut'||p.type==='story')){
   let x=r.x-.20,z=r.z+1.85;
   if(!safe(x,z)){for(const p of [[r.x,r.z+1.65],[r.x,r.z+1.1],[r.x-.25,r.z+.7]])if(safe(...p)){[x,z]=p;break}}
   add('room-'+r.id,x,z,r.x-1.6,r.z-1.65,-.35,4,'interior');
 }
 // river cross sections: nine numeric samples and four bank views plus both crossings.
 const river=MAP_ROUTES.find(r=>r.id==='main-river').centerline.map(p=>pixelToWorld(p.x,p.y));
 for(let i=0;i<river.length-1;i++){if(![0,2,5,8].includes(i))continue;
  const a=river[i],b=river[i+1],len=Math.hypot(b.x-a.x,b.z-a.z),tx=(b.x-a.x)/len,tz=(b.z-a.z)/len,nx=-tz,nz=tx,x=(a.x+b.x)*.5,z=(a.z+b.z)*.5;
  let cx=x+nx*9,cz=z+nz*9;if(!safe(cx,cz)){cx=x-nx*9;cz=z-nz*9;}
  add('river-bank-'+(i+1),cx,cz,x+tx*8,z+tz*8,-.4,40,'river');
 }
 for(let i=0;i<bridges.length;i++){const b=bridges[i];add('bridge-'+(i+1),b.x,b.z,b.x-4,b.z-7,-.85,40,'river');}
 // Mission corridor geometry and puzzle closeups, layer-specific.
 add('cave-gallery',-21,UNDERGROUND_Z-34.2,-28,UNDERGROUND_Z-34.2,-.13,4,'underground');
 add('mine-wheel',-32.2,487.4,-32.2,489,-.45,4,'underground');
 add('mine-crystal',-40.2,UNDERGROUND_Z-34.2,-42,UNDERGROUND_Z-34.2,-.3,4,'underground');
 add('bunker',-53,UNDERGROUND_Z-34.2,-63,UNDERGROUND_Z-34.2,0,4,'underground');
 add('lumen-main',-71.6,487.95,-71.6,486.4,-.1,4,'underground');
 add('lumen-archive',-75.4,UNDERGROUND_Z-34.2,-72,UNDERGROUND_Z-34.2,-.1,4,'underground');
 add('tower-deck',tower.x,tower.z,tower.x+5,tower.z+10,-.3,4,'landmark',floorAt(tower.x,tower.z)+PLAYER_EYE_HEIGHT);
 return rows;
};
window.auditResources=()=>{
 const gs=new Set(),ms=new Set(),ts=new Set(),ab=new Set(),types={};let attrBytes=0,texBytes=0,visible=0,instanced=0,casts=0,forest=0,under=0;
 function tex(t){if(!t?.isTexture||ts.has(t))return;ts.add(t);const image=t.image;if(!image)return;for(const img of Array.isArray(image)?image:[image]){const n=img.data?.byteLength??(Number(img.width||0)*Number(img.height||0)*4);if(Number.isFinite(n))texBytes+=n*(t.generateMipmaps?4/3:1)}}
 function attr(a){const b=a?.array??a?.data?.array;if(!b||ab.has(b.buffer))return;ab.add(b.buffer);attrBytes+=b.buffer.byteLength}
 scene.traverse(n=>{if(!n.isMesh)return; types[n.geometry?.type??'none']=(types[n.geometry?.type??'none']||0)+1;
 const g=n.geometry;
 if(g&&!gs.has(g)){gs.add(g);attr(g.index);for(const a of Object.values(g.attributes))attr(a)}
 if(n.isInstancedMesh){attr(n.instanceMatrix);attr(n.instanceColor)}
 for(const m of Array.isArray(n.material)?n.material:[n.material]){if(!m||ms.has(m))continue;ms.add(m);for(const a of Object.values(m))tex(a);if(m.uniforms)for(const a of Object.values(m.uniforms))tex(a?.value)}
 });
 scene.traverseVisible(n=>{if(n.isMesh){visible++;if(n.castShadow)casts++;if(n.isInstancedMesh)instanced+=n.count;if(n.name==='forest-authored-source'||n.name==='forest-fallback')forest+=n.count||0;if(n.name==='woods-authored-understory')under+=n.count||0;}});
 return {geometry:gs.size,materials:ms.size,textures:ts.size,bufferMiB:+(attrBytes/1048576).toFixed(2),approxDecodedTextureMiB:+(texBytes/1048576).toFixed(2),visibleMeshNodes:visible,visibleCasterNodes:casts,visibleInstanceSubmissions:instanced,forestInstances:forest,understoryInstances:under,types,rendererMemory:{...renderer.info.memory},programs:renderer.info.programs?.length??null};
};
window.auditCatalogShot=({pose,tier='high',torch=true})=>{
 const q=document.querySelector('#graphics-quality');if(q.value!==tier){q.value=tier;q.dispatchEvent(new Event('change'))}
 sceneStarted=true;touchPlaying=false;entityGroup.visible=false;remotePlayerRoot.visible=false;stalkFinished=true;stalkStarted=false;clock.getDelta=()=>1/60;clock.elapsedTime=pose.wetTime||4;
 const y=pose.yAbsolute??(floorAt(pose.x,pose.z)+PLAYER_EYE_HEIGHT);camera.position.set(pose.x,y,pose.z);camera.lookAt(pose.tx,y+pose.dy,pose.tz);hasPreviousSnapshotPosition=false;isGrounded=true;setFlashlightEnabled(torch);
 window.renderOnce();window.renderOnce();renderer.getContext().finish();const r=renderer.info.render;
 const props=auditResources();
 return {id:pose.id,tier,torch,pose,actualPosition:camera.position.toArray(),actualRatio:renderer.getPixelRatio(),fog:scene.fog.density,ambient:ambientLight.intensity,shadow:renderer.shadowMap.enabled,torchShadow:flashlight.castShadow,moonShadow:moonLight.castShadow,hdr:!!scene.environment,rain:valley.rainVisualState?.(),reflection:valley.waterReflectionState?.(),calls:r.calls,triangles:r.triangles,...props,image:renderer.domElement.toDataURL('image/jpeg',.91)};
};
window.auditActorShot=({actor,distance,torch,pose='Idle'})=>{
 const q=document.querySelector('#graphics-quality');q.value='high';q.dispatchEvent(new Event('change'));
 const x=.8,z=-16.8,y=floorAt(x,z)+PLAYER_EYE_HEIGHT;clock.getDelta=()=>1/60;clock.elapsedTime=4;camera.position.set(x,y,z);camera.lookAt(x,y-.05,z+10);
 hasPreviousSnapshotPosition=false;isGrounded=true;setFlashlightEnabled(torch);entityGroup.visible=false;remotePlayerRoot.visible=false;window.renderOnce();
 let state={};
 if(actor==='predator'){
  entityGroup.position.set(x,floorAt(x,z+distance),z+distance);entityGroup.rotation.y=Math.PI;entityGroup.visible=true;
  updateEntityVisual({phase:'watching',delta:1/60,elapsed:4,swayTime:4,speed:0});importedEntity.updateRenderDetail(camera,entityGroup,flashlight);state={asset:!!importedEntity};
 }else{
  remotePlayerRoot.visible=true;remotePlayerRoot.position.set(x,floorAt(x,z+distance),z+distance);remotePlayerRoot.rotation.y=0;remoteResearcher.controller.play(pose,{fadeDuration:0});remoteResearcher.controller.update(.20);
  remoteResearcher.updateRenderDetail(camera,{low:false,limitedVisibility:false});state={asset:!!remoteResearcher,clip:remoteResearcher.controller.activeName};
 }
 renderer.render(scene,camera);renderer.getContext().finish();
 const r=renderer.info.render;return {actor,distance,torch,pose,...state,calls:r.calls,triangles:r.triangles,image:renderer.domElement.toDataURL('image/jpeg',.91)};
};
