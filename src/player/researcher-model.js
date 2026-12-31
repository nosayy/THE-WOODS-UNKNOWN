import {AnimationMixer, Group, LoopOnce, LoopRepeat} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loadRiggedAsset,createRiggedModelController} from '../entities/rigged-model.js';
import {researcherPose,gaitPlayback,researcherVariant,researcherLightingShader} from './researcher-presentation.js';
export const RESEARCHER_MODEL_URL=new URL('../../assets/characters/researcher.glb',import.meta.url).href;
export const RESEARCHER_CLIPS=Object.freeze(['Idle','Walk','Run','CrouchIdle','CrouchWalk','Airborne','Downed','Interact','Revive']);
export async function loadResearcherModel(){
  const {root,animations}=await loadRiggedAsset(new GLTFLoader(),RESEARCHER_MODEL_URL);
  const names=new Set(animations.map(clip=>clip.name));
  if(RESEARCHER_CLIPS.some(name=>!names.has(name)))throw new Error('Researcher animation contract failed.');
  let count=0;const jacket=[];
  root.traverse(node=>{
    if(!node.isMesh)return;
    if(node.isSkinnedMesh){count++;node.frustumCulled=false;}
    node.castShadow=false;node.receiveShadow=true;
    for(const material of Array.isArray(node.material)?node.material:[node.material]){
      if(material.name==='Field jacket')jacket.push(material);
      if(material.isMeshStandardMaterial){
        material.onBeforeCompile=shader=>{shader.fragmentShader=researcherLightingShader(shader.fragmentShader);};
        material.customProgramCacheKey=()=> 'woods-researcher-highlight-v1';
      }
    }
  });
  if(count<1)throw new Error('Researcher skin missing.');
  const holder=new Group();holder.name='remote-researcher-model';holder.add(root);
  const mixer=new AnimationMixer(root);
  const controller=createRiggedModelController({root,mixer,clips:animations,repeatMode:LoopRepeat,onceMode:LoopOnce,fadeDuration:.15});
  let previousSlot=null;
  function update(snapshot,health,slot,delta){
    if(previousSlot!==slot){for(const material of jacket)material.color.setHex(researcherVariant(slot));previousSlot=slot;}
    const name=researcherPose(snapshot,health);
    const rate=gaitPlayback(name,snapshot?.velocity);
    if(controller.activeName!==name)controller.play(name,{timeScale:rate,loop:!['Downed','Interact'].includes(name),clampWhenFinished:['Downed','Interact'].includes(name)});
    else controller.setPlaybackRate(rate);
    holder.position.z+=( (name==="Downed"?.80:0)-holder.position.z )*Math.min(1,Math.max(0,delta)*9);
    controller.update(delta);
  }
  controller.play('Idle',{fadeDuration:0});
  return {holder,root,animations,controller,update};
}
