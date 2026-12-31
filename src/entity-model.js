import { Box3, Vector3, Group, AnimationMixer, LoopOnce, LoopRepeat, MeshStandardMaterial } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { loadRiggedAsset, createRiggedModelController } from './rigged-model.js';
import { validateRiggedAssetClips } from './rigged-asset-contract.js';
import { loadForestEntityModel as loadPredator } from './entity-model-predator.js';

// The gameplay entity owns all position, turning, perception and damage. The GLB is presentation only.
export { ENTITY_MODEL_URL } from './entity-model-predator.js';
export const LEGACY_ENTITY_MODEL_URL = new URL('../assets/entities/forest-entity.glb', import.meta.url).href;
const CLIPS = Object.freeze(['Idle','Walk','Run','Attack','Death']);
export async function loadLegacyForestEntityModel() {
  const {root, animations} = await loadRiggedAsset(new GLTFLoader(), LEGACY_ENTITY_MODEL_URL);
  const validated = validateRiggedAssetClips(animations.map(clip=>clip.name), {required:CLIPS});
  if (!validated.valid) throw new Error('Entity animation clips missing or duplicated: '+validated.missing.join(', '));
  const bounds = new Box3().setFromObject(root, true);
  const size = bounds.getSize(new Vector3());
  if (!Number.isFinite(size.y) || size.y <= 0.1) throw new Error('Invalid entity model height');
  const holder = new Group(); holder.name = 'forest-entity-rig';
  const visual = new Group(); visual.add(root);
  // Source model is 1.9m, original silhouette approximately 2.8m; preserve the threat's scale.
  const scale = 2.65/size.y;
  const center=bounds.getCenter(new Vector3());
  visual.scale.setScalar(scale); visual.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);
  holder.add(visual);
  const material = new MeshStandardMaterial({color:0x303a33,roughness:0.94,metalness:0});
  root.traverse(node=>{if(node.isMesh){node.material=material;node.castShadow=false;node.receiveShadow=true; if(node.isSkinnedMesh)node.frustumCulled=false;}});
  const mixer=new AnimationMixer(root);
  const controller=createRiggedModelController({root,mixer,clips:animations,repeatMode:LoopRepeat,onceMode:LoopOnce});
  holder.userData.variant='legacy-entity';
  return {holder,root,mixer,controller,clips:animations};
}

// Default to the reviewed quadruped; the prior asset remains a genuine fallback.
export async function loadForestEntityModel(){
  try{return await loadPredator();}
  catch(error){console.warn('Predator model unavailable; trying original entity.',error);return loadLegacyForestEntityModel();}
}
