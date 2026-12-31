// Test-only harness; loaded into the actual game module by check-architecture.py.
window.architectureAudit=async(capture=false)=>{
 const {villageOffsets}=await import('./world/valley.js');
 const huts=[{id:'story',x:village.x,z:village.z},...sites.filter(s=>['hut','settlement'].includes(s.kind)&&s.id!=='valley-outpost'),...villageOffsets.map(([dx,dz],i)=>({id:'village-'+i,x:village.x+dx,z:village.z+dz}))];
 const facilities=sites.filter(s=>['watchtower','facility','cave'].includes(s.kind));
 const all=[...huts,...facilities,{id:"camp",x:3.45,z:-28.9},{id:"bunker",x:-61,z:485.8}];
 const sample=()=>all.map(({id,x,z})=>({id,grid:Array.from({length:65},(_,i)=>Array.from({length:65},(_,j)=>isBlocked(x+(i-32)*.5,z+(j-32)*.5)?1:0).join('')).join('')}));
 const closed=sample(),collision=JSON.stringify(colliders);
 setCabinDoorVisual('entry',true);setCabinDoorVisual('storeroom',true);setBunkerLabDoorVisual(true);
 const opened=sample(), paths=await window.checkNavigation();
 const views=[];
 const fill=new THREE.HemisphereLight(0xb4c9d8,0x645040,1.05),key=new THREE.DirectionalLight(0xffe6c6,1.65);
 if(capture){scene.add(fill,key);}
 const originalFog=scene.fog.density;
 function snap(id,view,x,z,h,tx,tz,th,absolute=false){
   const y=absolute?h:floorAt(x,z)+h,ty=absolute?th:floorAt(tx,tz)+th;
   camera.position.set(x,y,z);camera.lookAt(tx,ty,tz);
   entityGroup.visible=false;pressedKeys.clear();window.architecturePhotoMode=capture;key.position.set(x+4,y+10,z+5);
   const started=sceneStarted;sceneStarted=true;window.renderOnce();sceneStarted=started;
   const {calls,triangles}=renderer.info.render;
   views.push({id,view,calls,triangles,image:capture?renderer.domElement.toDataURL('image/jpeg',.92):null});
 }
 for(const {id,x,z} of huts){
    const side=id==='fishers-camp'||id==='story'?-1:1;
    snap(id,'outside',x+side*4.9,z+6.7,3.1,x,z,1.85);
    if(id==='story'){
      setCabinDoorVisual('entry',false);setCabinDoorVisual('storeroom',false);
      snap(id,'inside',x-1.85,z+1.25,1.63,x+1.9,z+1.15,1.15);
      snap(id,'storage',x+1.62,z-.65,1.63,x-1.6,z-1.82,1.15);
      setCabinDoorVisual('entry',true);setCabinDoorVisual('storeroom',true);
    }else snap(id,'inside',x-.15,z+2.4,1.63,x+.2,z-1.6,1.2);
 }
 const t=sites.find(s=>s.id==='watchtower')??sites.find(s=>s.kind==='tower');
 if(t){snap('tower','outside',t.x+11,t.z+15,9,t.x,t.z,8,true);snap('tower','inside',t.x+.6,t.z+2.1,13.85,t.x-.5,t.z-1.9,13.15,true);}
 const f=sites.find(s=>s.id==='lumen-facility')??sites.find(s=>s.kind==='facility');
 if(f){snap('facility','outside',f.x+10,f.z+14,6,f.x,f.z,3);snap('facility','inside',f.x,f.z+3.1,1.7,f.x-.7,f.z-3.4,1.4);}
 for(const id of ['shadow-cave','mine-cavern','cave437','cave895']){
   const s=sites.find(s=>s.id===id);if(!s)continue;
   snap(id,'outside',s.x+4.4,s.z+10,3.2,s.x,s.z-1,2.2);
   if(id==='shadow-cave')snap(id,'inside',-17,485.8,1.65,-27,485.8,1.5);
   else if(id==='mine-cavern')snap(id,'inside',-36,485.8,1.65,-44,485.8,1.45);
   else snap(id,'inside',s.x,s.z-5.3,1.65,s.x,s.z-11.5,1.4);
 }
 snap('camp','outside',1,-19.8,2.7,5.5,-28.6,1.2);
 snap('camp','inside',4.6,-25.15,1.55,3.6,-30.8,1.15);
 snap('bunker','outside',-45,485.8,1.7,-51,485.8,1.5);
 snap('bunker','inside',-52,485.8,1.7,-59,486.8,1.2);
 snap('lab','outside',-59,485.8,1.7,-65,485.8,1.45);
 setBunkerPowerVisual(true);
 snap('lab','inside',-66,485.8,1.65,-75.5,485.8,1.4);
 snap('archive','outside',-71,485.8,1.65,-76,485.8,1.5);
 snap('archive','inside',-75.3,487,1.6,-75.5,483.8,1.3);
 window.architecturePhotoMode=false;scene.fog.density=originalFog;
 if(capture){scene.remove(fill,key);}
 return {closed,opened,collision,paths,views,huts,facilities};
};
