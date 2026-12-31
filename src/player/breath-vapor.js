import * as T from 'three';
import {createBreathTiming,breathShape} from './breath-timing.js';
// One fixed-size Points buffer, at most eight soft transparent puffs. No
// texture fetch, light, noise event, camera overlay, collision or network.
const MAX=8;
export function createBreathVapor(scene,camera,renderer){
 const geometry=new T.BufferGeometry(),positions=new Float32Array(MAX*3),sizes=new Float32Array(MAX),alphas=new Float32Array(MAX),seeds=new Float32Array(MAX);
 for(const [name,array,size] of [['position',positions,3],['puffSize',sizes,1],['puffAlpha',alphas,1],['puffSeed',seeds,1]])geometry.setAttribute(name,new T.BufferAttribute(array,size).setUsage(T.DynamicDrawUsage));
 const uniforms=T.UniformsUtils.merge([T.UniformsLib.fog,{heightPx:{value:1},vaporColor:{value:new T.Color(0x9caeaa)}}]);
 const material=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,depthTest:true,fog:true,
  vertexShader:`
   #include <fog_pars_vertex>
   attribute float puffSize,puffAlpha,puffSeed;
   uniform float heightPx;
   varying float opacityPuff,seedPuff;
   void main(){
    vec4 mvPosition=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*mvPosition;
    gl_PointSize=clamp(puffSize*heightPx*projectionMatrix[1][1]/(2.*max(.05,-mvPosition.z)),1.,72.);
    opacityPuff=puffAlpha;seedPuff=puffSeed;
    #include <fog_vertex>
   }`,
  fragmentShader:`
   #include <fog_pars_fragment>
   uniform vec3 vaporColor;
   varying float opacityPuff,seedPuff;
   void main(){
    vec2 p=gl_PointCoord*2.-1.;
    float swirl=.12*sin(p.x*7.+seedPuff)*cos(p.y*6.-seedPuff);
    float radius=dot(p,p)+swirl;
    float density=pow(max(0.,1.-radius),2.6);
    float alpha=opacityPuff*density;
    if(alpha<.003)discard;
    gl_FragColor=vec4(vaporColor,alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
   }`
 });
 const points=new T.Points(geometry,material);points.name='cold-breath-vapor';points.frustumCulled=false;points.visible=false;scene.add(points);
 const slots=Array.from({length:MAX},()=>({life:0,ttl:1,local:false,origin:new T.Vector3(),velocity:new T.Vector3(),seed:0}));
 const localTiming=createBreathTiming(true),remoteTiming=createBreathTiming(false),origin=new T.Vector3(),direction=new T.Vector3(),side=new T.Vector3(),camPos=new T.Vector3(),up=new T.Vector3(0,1,0);
 let serial=0;
 function emit(start,axis,local,sprinting){
  side.crossVectors(axis,up).normalize();
  for(let i=0;i<2;i++){
   const p=slots.find(s=>s.life<=0);
   if(!p)break;
   p.life=p.ttl=local?1.0+i*.20:1.6+i*.24;p.local=local;p.seed=(serial++%100)*2.399;
   p.origin.copy(start).addScaledVector(axis,i*.025).addScaledVector(side,(i-.5)*.045);
   p.velocity.copy(axis).multiplyScalar(local?.24:sprinting?.62:.35).addScaledVector(side,(i-.5)*.07);p.velocity.y+=local?.05:.10;
  }
 }
 function update(delta,{active=false,reducedMotion=false,localCold=false,localSprint=false,remoteCold=false,remoteVisible=false,remoteSprinting=false,remoteHead=null,remoteYaw=0}={}){
  const valid=active&&!reducedMotion;
  camera.getWorldPosition(camPos);
  const near=valid&&remoteVisible&&remoteCold&&remoteHead&&remoteHead.getWorldPosition(origin).distanceTo(camPos)<12;
  if(localTiming.step(delta,{active:valid&&localCold,sprint:localSprint,reducedMotion})){
   // Lower off-axis world position, not a screen-filling white overlay.
   origin.set(.20,-.28,-.72);direction.set(0,0,-1);
   emit(origin,direction,true,true);
  }
  if(remoteTiming.step(delta,{active:Boolean(near),sprint:remoteSprinting,reducedMotion})){
   remoteHead.getWorldPosition(origin);direction.set(-Math.sin(remoteYaw),0,-Math.cos(remoteYaw));
   origin.y+=.05;origin.addScaledVector(direction,.13);
   emit(origin,direction,false,remoteSprinting);
  }
  let count=0;const dt=Number.isFinite(delta)?Math.max(0,Math.min(delta,.10)):0;
  for(const p of slots){
   if(!valid||(p.local?!localCold:!near)){p.life=0;continue;}
   p.life=Math.max(0,p.life-dt);if(p.life<=0)continue;
   const age=1-p.life/p.ttl,shape=breathShape(age,p.local);
   origin.copy(p.origin).addScaledVector(p.velocity,age*p.ttl);origin.y+=.10*age*age;
   if(p.local)camera.localToWorld(origin);
   positions[count*3]=origin.x;positions[count*3+1]=origin.y;positions[count*3+2]=origin.z;sizes[count]=shape.size;alphas[count]=shape.alpha;seeds[count]=p.seed;count++;
  }
  points.visible=count>0;
  if(count){uniforms.heightPx.value=renderer.domElement.height;geometry.setDrawRange(0,count);for(const n of ['position','puffSize','puffAlpha','puffSeed'])geometry.getAttribute(n).needsUpdate=true;}
 }
 return {update,points};
}
