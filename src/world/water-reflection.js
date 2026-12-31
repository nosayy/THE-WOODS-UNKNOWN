import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {INTRO_CAMP} from "./intro-camp-layout.js";
import {chooseReflectionPlane,reflectionRefreshDue,reflectionConfidence,REFLECTION_LIMITS as L} from "./water-reflection-data.js";

// One probe shared by standing rainwater and the main watershed. It renders a
// bounded, independent silhouette scene at High only: actual nearby tree
// positions, actual exterior building/camp meshes, existing sky. No second
// simulation, recursive source-scene render, live visibility mutation, lights,
// or shadow maps. Off-plane fragments fall back to ordinary environment PBR.
export const waterReflectionGLSL=`
 uniform sampler2D localWaterReflection;
 uniform mat4 localWaterReflectionMatrix;
 uniform vec4 localWaterReflectionInfo;
 float waterDielectricFresnel(float n){
   return .0204+.9796*pow(1.0-clamp(n,0.0,1.0),5.0);
 }
 vec3 waterProjectedReflection(vec3 world,vec3 worldNormal,float roughness,float kind,out float weight){
   weight=0.0;
   if(localWaterReflectionInfo.x<.5||abs(localWaterReflectionInfo.z-kind)>.1)return vec3(0.0);
   float heightFade=1.0-smoothstep(.045,.17,abs(world.y-localWaterReflectionInfo.y));
   if(heightFade<.01)return vec3(0.0);
   vec4 q=localWaterReflectionMatrix*vec4(world,1.0);
   if(q.w<.01)return vec3(0.0);
   vec2 uv=q.xy/q.w*.5+.5+worldNormal.xz*.019;
   vec2 edge=min(uv,vec2(1.0)-uv);
   weight=heightFade*smoothstep(.006,.055,min(edge.x,edge.y))*localWaterReflectionInfo.w;
   if(weight<.005)return vec3(0.0);
   vec2 blur=vec2(1.0/256.0,1.0/144.0)*(1.0+roughness*3.0);
   vec3 c=texture2D(localWaterReflection,uv).rgb*.60;
   c+=texture2D(localWaterReflection,uv+blur).rgb*.20;
   c+=texture2D(localWaterReflection,uv-blur).rgb*.20;
   return c;
 }
`;

function canopyGeometry(){
 const parts=[];
 for(const [y,r,h] of [[.36,.25,.49],[.55,.204,.48],[.73,.135,.41],[.86,.076,.29]]){
  const g=new T.ConeGeometry(r,h,6,1,false);g.translate(0,y,0);parts.push(g);
 }
 const mesh=mergeGeometries(parts,false);parts.forEach(g=>g.dispose());return mesh;
}
function triangleCount(mesh){
 const g=mesh.geometry,base=(g.index?.count??g.attributes.position?.count??0)/3;
 return Math.ceil(base)*(mesh.isInstancedMesh?mesh.count:1);
}

export function createWaterReflection({terrain,shore,trees,village}){
 const noopTexture=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1,T.RGBAFormat);noopTexture.needsUpdate=true;
 const uniforms={localWaterReflection:{value:noopTexture},localWaterReflectionMatrix:{value:new T.Matrix4()},localWaterReflectionInfo:{value:new T.Vector4(0,0,0,0)}};
 let target=null,probe=null,mirror=null,treeCrowns=null,treeTrunks=null,plane=null,skyProxy=null;
 let previous=null,lastDetail=-1,frames=0,lastTriangles=0,lastCalls=0,kind=null;
 let active=[];
 const cache=new WeakMap(),dummy=new T.Object3D(),color=new T.Color(),direction=new T.Vector3(),look=new T.Vector3();
 const skyNeutral=new T.Color(0x858780),skyColour=new T.Color(),treeTone=new T.Color(0x101911);
 const viewport=new T.Vector4(),scissor=new T.Vector4(),clearColor=new T.Color();
 function setActive(value,selected=null){
  uniforms.localWaterReflectionInfo.value.set(value?1:0,selected?.y??0,selected?.kind==="water"?2:selected?.kind==="puddle"?1:0,value?1:0);
  kind=value?selected?.kind??null:null;
 }
 function init(){
  if(probe)return;
  probe=new T.Scene();mirror=new T.PerspectiveCamera();
  target=new T.WebGLRenderTarget(L.width,L.height,{type:T.UnsignedByteType,depthBuffer:true,stencilBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false});
  target.texture.name="woods-local-water-reflection";uniforms.localWaterReflection.value=target.texture;
  plane=new T.Plane(new T.Vector3(0,1,0),0);
  const canopyMaterial=new T.MeshBasicMaterial({color:treeTone,clippingPlanes:[plane]});
  const trunkMaterial=new T.MeshBasicMaterial({color:0x141912,clippingPlanes:[plane]});
  treeCrowns=new T.InstancedMesh(canopyGeometry(),canopyMaterial,L.treeCount);
  treeTrunks=new T.InstancedMesh(new T.CylinderGeometry(.026,.046,.64,5,1,false).translate(0,.32,0),trunkMaterial,L.treeCount);
  treeCrowns.frustumCulled=treeTrunks.frustumCulled=false;
  treeCrowns.instanceMatrix.setUsage(T.DynamicDrawUsage);treeTrunks.instanceMatrix.setUsage(T.DynamicDrawUsage);
  probe.add(treeCrowns,treeTrunks);
 }
 function nearForward(x,z,p,dir,range){
  const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
  return d<=range&&(d<6||dx*dir.x+dz*dir.z>-d*.26);
 }
 function populateTrees(p,dir){
  const chosen=trees.filter(t=>nearForward(t.x,t.z,p,dir,L.treeRange))
    .sort((a,b)=>(a.x-p.x)**2+(a.z-p.z)**2-((b.x-p.x)**2+(b.z-p.z)**2)).slice(0,L.treeCount);
  let trunks=0,crowns=0;
  for(const t of chosen){
   // The silhouette is tied to actual authored positions, heights, variant
   // and dead/live trees, not a random reflected forest texture.
   dummy.position.set(t.x,t.y,t.z);dummy.rotation.set(0,t.x*3+t.z,0);
   dummy.scale.set(t.h,t.h*(t.dead?.77:1),t.h);dummy.updateMatrix();
   treeTrunks.setMatrixAt(trunks,dummy.matrix);color.setRGB(.72,.72,.68).multiplyScalar(.78+.18*Math.sin(t.x*1.3)**2);
   treeTrunks.setColorAt(trunks++,color);
   if(t.dead)continue;
   treeCrowns.setMatrixAt(crowns,dummy.matrix);color.setRGB(t.dark?.66:.83,t.dark?.75:.88,t.dark?.69:.79);
   treeCrowns.setColorAt(crowns++,color);
  }
  treeTrunks.count=trunks;treeCrowns.count=crowns;
  for(const m of [treeTrunks,treeCrowns]){
   m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;
  }
 }
 function proxyFor(source){
  let p=cache.get(source);
  if(!p){
   const src=Array.isArray(source.material)?source.material[0]:source.material;
   // Unlit low-cost silhouettes preserve original mesh geometry and instance
   // transforms. The original emissive/lamp meshes carry their actual tint.
   const tint=src?.isMeshBasicMaterial?src.color.clone().multiplyScalar(.6):new T.Color(.032,.035,.030);
   if(!src?.isMeshBasicMaterial&&src?.color)tint.multiply(src.color);
   const material=new T.MeshBasicMaterial({color:tint,vertexColors:Boolean(source.geometry.attributes.color),
     side:src?.side===T.DoubleSide?T.DoubleSide:T.FrontSide,clippingPlanes:[plane]});
   p=source.isInstancedMesh?new T.InstancedMesh(source.geometry,material,1):new T.Mesh(source.geometry,material);
   p.frustumCulled=false;p.matrixAutoUpdate=false;cache.set(source,p);
  }
  if(source.isInstancedMesh){
   p.instanceMatrix=source.instanceMatrix;p.instanceColor=source.instanceColor;p.count=source.count;
  }
  source.updateWorldMatrix(true,false);p.matrix.copy(source.matrixWorld);p.matrixWorldNeedsUpdate=true;
  return p;
 }
 function populateArchitecture(sourceScene,p,dir){
  for(const mesh of active)probe.remove(mesh);active=[];
  const candidates=[];
  function append(mesh,d){
   if(!mesh.isMesh||!mesh.visible||!mesh.geometry||Array.isArray(mesh.material))return;
   const triangles=triangleCount(mesh);
   if(triangles>L.archTriangles||triangles<1)return;
   candidates.push({mesh,d,triangles});
  }
  for(const source of sourceScene.children){
   if(!source.visible)continue;
   const b=source.userData?.architectureBuilding;
   if(b&&!source.userData.architectureInside&&!source.userData.architectureFineDetail&&nearForward(b.x,b.z,p,dir,L.archRange)){
    append(source,Math.hypot(b.x-p.x,b.z-p.z)+.4);
   }else if(source.isGroup){
    let centre=null;
    if(source.name==="intro-camp")centre=INTRO_CAMP.shelter;
    else if(village&&Math.hypot(source.position.x-village.x,source.position.z-village.z)<.05)centre=village;
    if(centre&&nearForward(centre.x,centre.z,p,dir,L.archRange)){
     const d=Math.hypot(centre.x-p.x,centre.z-p.z);
     source.traverseVisible(mesh=>append(mesh,d));
    }
   }
  }
  candidates.sort((a,b)=>a.d-b.d||b.triangles-a.triangles);
  let triangles=0;
  for(const entry of candidates){
   if(active.length>=L.archDraws)break;
   if(triangles+entry.triangles>L.archTriangles)continue;
   const proxy=proxyFor(entry.mesh);probe.add(proxy);active.push(proxy);triangles+=entry.triangles;
  }
  lastTriangles=triangles+triangleCount(treeCrowns)+triangleCount(treeTrunks);
  lastCalls=active.length+(treeCrowns.count?1:0)+(treeTrunks.count?1:0);
 }
 function update(renderer,sourceScene,camera,elapsed,detail=1,wet=0){
  if(detail!==2||!renderer||!camera?.isPerspectiveCamera||!Number.isFinite(elapsed)||camera.position.z>=400){
   setActive(false);previous=null;lastDetail=detail;return false;
  }
  const p=camera.position;
  camera.getWorldDirection(direction);
  if(lastDetail===detail&&!reflectionRefreshDue(previous,p,elapsed)){
   uniforms.localWaterReflectionInfo.value.w=reflectionConfidence(previous,p,direction);
   return false;
  }
  lastDetail=detail;
  const selected=chooseReflectionPlane({position:p,forward:direction,terrain,shore,wet,detail});
  previous={elapsed,x:p.x,z:p.z,dx:direction.x,dy:direction.y,dz:direction.z};
  if(!selected){setActive(false);return false;}
  init();plane.constant=-selected.y+.006;
  // A mirrored camera and the *same* projection matrix. World-space fragment
  // projection keeps the reflection anchored as the real player looks/moves.
  mirror.position.set(p.x,2*selected.y-p.y,p.z);
  look.copy(direction);look.y*=-1;look.add(mirror.position);
  mirror.up.set(0,-1,0);mirror.lookAt(look);mirror.updateMatrixWorld(true);
  mirror.projectionMatrix.copy(camera.projectionMatrix);
  mirror.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
  uniforms.localWaterReflectionMatrix.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
  skyColour.copy(sourceScene.fog?.color??sourceScene.background??skyNeutral).lerp(skyNeutral,.33);
  probe.background=skyColour;
  // Reuse the game's own animated cloud/sky shader, at the reflected
  // camera centre. No downloaded sky, no extra environment baking.
  const sourceSky=sourceScene.children.find(child=>child.name==="woods-night-sky"&&child.visible);
  if(sourceSky){
   if(!skyProxy){skyProxy=new T.Mesh(sourceSky.geometry,sourceSky.material);skyProxy.renderOrder=sourceSky.renderOrder;skyProxy.onBeforeRender=sourceSky.onBeforeRender;skyProxy.frustumCulled=false;probe.add(skyProxy);}
   skyProxy.position.copy(mirror.position);skyProxy.visible=true;
  }else if(skyProxy)skyProxy.visible=false;
  const density=sourceScene.fog?.density??.032;
  if(!probe.fog)probe.fog=new T.FogExp2(skyColour,density);else {probe.fog.color.copy(skyColour);probe.fog.density=density;}
  populateTrees(p,direction);populateArchitecture(sourceScene,p,direction);
  if(skyProxy?.visible){lastTriangles+=triangleCount(skyProxy);lastCalls++;}
  const oldTarget=renderer.getRenderTarget(),oldAuto=renderer.autoClear,oldClip=renderer.localClippingEnabled,
    oldShadow=renderer.shadowMap.enabled,oldScissor=renderer.getScissorTest(),oldAlpha=renderer.getClearAlpha();
  renderer.getViewport(viewport);renderer.getScissor(scissor);renderer.getClearColor(clearColor);
  try{
   renderer.shadowMap.enabled=false;renderer.localClippingEnabled=true;renderer.autoClear=true;
   renderer.setRenderTarget(target);renderer.setScissorTest(false);
   renderer.render(probe,mirror);
   setActive(true,selected);frames++;return true;
  }catch(error){
   // Reflection is an optional presentation enhancement. Device/context
   // incompatibility never blocks the normal game renderer.
   setActive(false);return false;
  }finally{
   renderer.setRenderTarget(oldTarget);renderer.setViewport(viewport);renderer.setScissor(scissor);renderer.setScissorTest(oldScissor);
   renderer.setClearColor(clearColor,oldAlpha);renderer.autoClear=oldAuto;renderer.localClippingEnabled=oldClip;renderer.shadowMap.enabled=oldShadow;
  }
 }
 return {uniforms,update,disable(){setActive(false);previous=null;},debug:()=>({active:uniforms.localWaterReflectionInfo.value.x===1,kind,frames,triangles:lastTriangles,calls:lastCalls,width:target?.width??0,height:target?.height??0})};
}
