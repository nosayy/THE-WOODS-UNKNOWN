import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { createMenuFrameClock } from './main-menu.js';

// Presentation-only camera and apparition. Uses the loaded camp, forest and
// predator's shared geometry/textures; never moves the gameplay camera or AI.
export function createMenuScene({scene,renderer,floorAt,mobile,updateWorld,getPredator,onRadio,restoreGraphics}){
  const camera=new THREE.PerspectiveCamera(54,1,.1,110);
  const clock=createMenuFrameClock({fps:mobile?24:30});
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const root=new THREE.Group();root.name='main-menu-presentation';scene.add(root);
  const fill=new THREE.DirectionalLight(0x819bb9,1.55);fill.position.set(-5,12,4);root.add(fill);
  const lantern=new THREE.PointLight(0xffc18a,28,13,2);lantern.position.set(3.45,floorAt(3.45,-28.9)+2.25,-28.9);root.add(lantern);
  const originalFog=scene.fog.color.clone(),originalDensity=scene.fog.density;
  const originalBackground=scene.background.clone();
  // Soft ground-fog layers provide depth without a post-processing pass.
  const fogCanvas=document.createElement("canvas");fogCanvas.width=128;fogCanvas.height=64;
  const context=fogCanvas.getContext("2d");context.scale(1,.5);
  const gradient=context.createRadialGradient(64,64,2,64,64,63);
  gradient.addColorStop(0,"#c1d9d4a0");gradient.addColorStop(.52,"#b6d1cf45");gradient.addColorStop(1,"#a6c2c000");
  context.fillStyle=gradient;context.fillRect(0,0,128,128);
  const fogTexture=new THREE.CanvasTexture(fogCanvas);fogTexture.colorSpace=THREE.SRGBColorSpace;
  const fogMaterial=new THREE.SpriteMaterial({map:fogTexture,color:0x8caaa8,opacity:.23,depthWrite:false,transparent:true});
  const fogs=[[1,-36,12,2.1],[9,-42,17,1.9],[-7,-31,10,1.5],[1,-28,8,1.25]].map(([x,z,w,h],i)=>{
    const sprite=new THREE.Sprite(fogMaterial);sprite.scale.set(w,h,1);root.add(sprite);return {sprite,x,z,i};
  });
  const silhouetteMaterial=new THREE.MeshBasicMaterial({color:0x071010});
  let apparition=null,mixer=null,ended=false,radioAt=12,worldAt=-Infinity;
  let frames=0,lastPosition=null;
  function makeApparition(){
    const model=getPredator();if(!model?.holder||apparition)return;
    apparition=clone(model.holder);apparition.name='menu-predator-silhouette';
    apparition.traverse(node=>{if(node.isMesh){node.material=silhouetteMaterial;node.castShadow=false;node.receiveShadow=false;}});
    apparition.visible=false;root.add(apparition);
    const walk=model.clips.find(clip=>clip.name==='Walk');
    if(walk){mixer=new THREE.AnimationMixer(apparition);mixer.clipAction(walk).play();}
  }
  function frame(now){
    if(ended)return false;
    const frame=clock.frame(now,{hidden:document.hidden,reducedMotion:reduced.matches});
    if(!frame.draw)return false;
    const t=frame.elapsed,shift=reduced.matches?0:Math.sin(t*.075);
    scene.fog.color.setHex(0x19262c);scene.background.set(scene.fog.color);
    for(const f of fogs){const x=f.x+(reduced.matches?0:Math.sin(t*.1+f.i)*1.6);f.sprite.position.set(x,floorAt(x,f.z)+.68,f.z);}
    const x=-2.25+shift*.85,z=-22.0+Math.sin(t*.052)*.55;
    camera.position.set(x,floorAt(x,z)+2.08,z);
    camera.lookAt(.35+shift*.35,1.40,-31.7);
    const aspect=window.innerWidth/Math.max(1,window.innerHeight);
    if(camera.aspect!==aspect){camera.aspect=aspect;camera.updateProjectionMatrix();worldAt=-Infinity;}
    // Fit a restrained mobile resolution independent of gameplay preferences.
    const cap=mobile?1:1.15;
    if(renderer.getPixelRatio()>cap)renderer.setPixelRatio(cap);
    if(t-worldAt>=.18||worldAt===-Infinity){updateWorld(camera,frame.delta,t,true);worldAt=t;}
    else updateWorld(camera,frame.delta,t,false);
    const phase=t%29;
    if(!reduced.matches&&phase>=19&&phase<21.8){
      makeApparition();
      if(apparition){
        const px=1.7+(phase-19)*1.15,pz=-39.5;
        apparition.position.set(px,floorAt(px,pz),pz);
        apparition.rotation.y=Math.PI/2;
        apparition.visible=true;mixer?.update(frame.delta);
      }
    }else if(apparition)apparition.visible=false;
    if(!reduced.matches&&t>=radioAt){radioAt=t+22;onRadio?.();}
    const shadows=renderer.shadowMap.enabled;
    renderer.shadowMap.enabled=false;
    try{renderer.render(scene,camera);}finally{renderer.shadowMap.enabled=shadows;}
    frames++;lastPosition=camera.position.toArray();
    return true;
  }
  function invalidate(){clock.invalidate();worldAt=-Infinity;}
  reduced.addEventListener?.("change",invalidate);
  function end(){
    if(ended)return;ended=true;
    if(mixer){mixer.stopAllAction();mixer.uncacheRoot(apparition);}
    if(apparition)apparition.traverse(node=>{if(node.isSkinnedMesh)node.skeleton.dispose();});
    scene.remove(root);root.clear();silhouetteMaterial.dispose();fogMaterial.dispose();fogTexture.dispose();
    scene.fog.color.copy(originalFog);scene.fog.density=originalDensity;scene.background.copy(originalBackground);
    apparition=null;mixer=null;reduced.removeEventListener?.("change",invalidate);
    restoreGraphics();
  }
  return {frame,invalidate,end,snapshot:()=>({frames,position:lastPosition,ended,apparitionVisible:Boolean(apparition?.visible),reducedMotion:reduced.matches})};
}
