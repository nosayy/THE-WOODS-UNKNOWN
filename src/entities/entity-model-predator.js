import { Box3, Vector3, Group, AnimationMixer, LoopOnce, LoopRepeat } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { loadRiggedAsset, createRiggedModelController } from './rigged-model.js';
import { validateRiggedAssetClips } from './rigged-asset-contract.js';

// Shared between the production entry and the isolated review entry; save databases remain separate.
export const ENTITY_MODEL_URL = new URL('../../assets/entities/forest-predator-v4.glb', import.meta.url).href;
const DURATIONS = Object.freeze({ Idle:4, Walk:31/30, Run:19/30, Attack:2.8, Death:89/30, Listen:2, Search:3, Roar:2.4, Stagger:1.2, Retreat:42/30, Crawl:2, TurnLeft:.8, TurnRight:.8, Pounce:2 });
export function predatorVisualFit(bounds) {
  const size=bounds.getSize(new Vector3());
  if (!Number.isFinite(size.y)||size.y<=.1||!Number.isFinite(size.x)||size.x<=.1) throw new Error('Invalid predator dimensions');
  // The old humanoid was normalized to 2.65m. The wider quadruped must fit
  // the existing 1.12m cabin door even during the wider attack animation, without touching collider/AI/attack logic.
  // Align the head to the existing 1.85m hit arc instead of the torso center.
  const scale=Math.min(2.65/size.y,1.00/size.x,1.98/size.y);
  const center=bounds.getCenter(new Vector3());
  return {scale, offset:new Vector3(-center.x*scale,-bounds.min.y*scale,-center.z*scale+.40), size:size.multiplyScalar(scale)};
}
export async function loadForestEntityModel() {
  const {root,animations}=await loadRiggedAsset(new GLTFLoader(),ENTITY_MODEL_URL);
  const required=Object.keys(DURATIONS);
  const validated=validateRiggedAssetClips(animations.map(c=>c.name),{required});
  if(!validated.valid)throw new Error('Predator clips missing or duplicated: '+validated.missing.join(', '));
  for(const name of required){
    const c=animations.find(a=>a.name===name);
    if(Math.abs(c.duration-DURATIONS[name])>1/120)throw new Error('Predator clip timing mismatch: '+name);
  }
  root.updateMatrixWorld(true);
  const fit=predatorVisualFit(new Box3().setFromObject(root,true));
  const holder=new Group();holder.name='forest-entity-rig';holder.userData.variant='forest-predator-v4';
  const visual=new Group();visual.add(root);visual.scale.setScalar(fit.scale);visual.position.copy(fit.offset);holder.add(visual);
  let skins=0;
  root.traverse(node=>{
    if(node.isMesh){node.castShadow=false;node.receiveShadow=true;}
    if(node.isSkinnedMesh){skins++;node.frustumCulled=false;}
    // Do NOT replace baked PBR textures with the old grey material.
  });
  if(skins!==1)throw new Error('Predator requires one skinned mesh');
  const mixer=new AnimationMixer(root);
  const base=createRiggedModelController({root,mixer,clips:animations,repeatMode:LoopRepeat,onceMode:LoopOnce});
  // The authored stride length was measured at the old 2.65m normalization.
  // Correct playback cadence for the smaller doorway-fit visual, not AI speed.
  const strideCorrection=(2.65/1.9)/fit.scale;
  const rateFor=(name,rate)=>['Walk','Run','Crawl','Retreat'].includes(name)?rate*strideCorrection:rate;
  const controller=Object.freeze({
    get activeName(){return base.activeName;},get clipNames(){return base.clipNames;},predatorTimedAttack:true,
    play(name,options={}){return base.play(name,{...options,timeScale:rateFor(name,options.timeScale??1)});},
    setPlaybackRate(rate){return base.setPlaybackRate(rateFor(base.activeName,rate));},
    seek(time){return base.seek(time);},update(delta){return base.update(delta);},stop(){return base.stop();},dispose(){return base.dispose();}
  });
  return {holder,root,mixer,controller,clips:animations,fit};
}
