import { Box3, Vector3, Group, AnimationMixer, LoopOnce, LoopRepeat, BufferGeometry, BufferAttribute, Frustum, Matrix4, Sphere } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { loadRiggedAsset, createRiggedModelController } from './rigged-model.js';
import { validateRiggedAssetClips } from './rigged-asset-contract.js';
import { predatorGaitSpeed } from './entity-gait.js';
import {actorMaterialResponse} from './actor-material-response.js';
import {createPredatorRenderDetail,predatorBeamTint} from './predator-render-detail.js';
import {PREDATOR_LOD,decodePredatorFarIndices} from './predator-lod-indices.js';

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
  let skins=0,skin=null;
  root.traverse(node=>{
    if(node.isMesh){node.castShadow=false;node.receiveShadow=true;}
    if(node.isSkinnedMesh){skins++;skin=node;node.frustumCulled=false;}
    // Do NOT replace baked PBR textures with the old grey material.
  });
  if(skins!==1)throw new Error('Predator requires one skinned mesh');
  const fullGeometry=skin.geometry;
  let farGeometry=null;
  // Share the original GPU vertex buffers, skin, textures, and animation mixer.
  // Switch only the index buffer at a distance where this topology change is
  // imperceptible. If an updated asset is incompatible, retain the full rig.
  if(fullGeometry.index?.count===PREDATOR_LOD.fullTriangles*3&&fullGeometry.attributes.position.count===PREDATOR_LOD.vertexCount){
    const candidate=decodePredatorFarIndices();
    if(candidate.length===PREDATOR_LOD.farTriangles*3&&candidate.every(i=>i<PREDATOR_LOD.vertexCount)){
      farGeometry=new BufferGeometry();
      for(const [name,attribute] of Object.entries(fullGeometry.attributes))farGeometry.setAttribute(name,attribute);
      farGeometry.setIndex(new BufferAttribute(candidate,1));
      farGeometry.boundingBox=fullGeometry.boundingBox;
      farGeometry.boundingSphere=fullGeometry.boundingSphere;
    }
  }
  const detail=createPredatorRenderDetail();
  const frustum=new Frustum(),projectionView=new Matrix4(),boundsSphere=new Sphere(new Vector3(),5),eye=new Vector3();
  let selectedDetail='full';
  const beamGain={value:1};
  // Original predator skin/map remains intact. Rolloff is direct only rather
  // than multiplying the original albedo (which darkened unlit shadows too).
  if(skin.material.isMeshStandardMaterial){
    skin.material.onBeforeCompile=shader=>{
      shader.uniforms.woodsActorBeamGain=beamGain;
      shader.fragmentShader=actorMaterialResponse(shader.fragmentShader,{matte:.52,diffuseCap:.80,specularCap:.075,ambientEdge:.13,beamGain:true});
    };
    skin.material.customProgramCacheKey=()=> 'woods-predator-local-art-v22';
  }
  const beamOrigin=new Vector3(),beamAxis=new Vector3(),towardActor=new Vector3();
  function updateRenderDetail(camera,actor,torch=null){
    if(!camera?.isCamera||!actor?.getWorldPosition)return selectedDetail;
    camera.updateMatrixWorld(true);
    actor.getWorldPosition(boundsSphere.center);
    boundsSphere.center.y+=1.2;
    camera.getWorldPosition(eye);
    projectionView.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(projectionView);
    selectedDetail=detail.select({distance:eye.distanceTo(boundsSphere.center),inFrustum:frustum.intersectsSphere(boundsSphere)});
    skin.visible=selectedDetail!=='culled';
    // Material-only response to the rendered camera light. Do not query
    // perception, threat state, network targets, collision or other players.
    let tint=1;
    if(torch?.visible&&torch.isSpotLight){
      torch.getWorldPosition(beamOrigin);
      torch.target.getWorldPosition(beamAxis).sub(beamOrigin).normalize();
      towardActor.copy(boundsSphere.center).sub(beamOrigin);
      const distance=towardActor.length(),dot=distance>0?towardActor.multiplyScalar(1/distance).dot(beamAxis):1;
      tint=predatorBeamTint({distance,beamDot:dot,intensity:torch.intensity,visible:torch.visible});
    }
    beamGain.value=tint;
    const geometry=selectedDetail==='far'&&farGeometry?farGeometry:fullGeometry;
    if(skin.geometry!==geometry)skin.geometry=geometry;
    return selectedDetail;
  }
  const mixer=new AnimationMixer(root);
  const base=createRiggedModelController({root,mixer,clips:animations,repeatMode:LoopRepeat,onceMode:LoopOnce});
  // The bridge uses the velocity of genuine low-paw stance samples at the
  // current fitted scale, not a single approximate stride correction.
  const controller=Object.freeze({
    get activeName(){return base.activeName;},get clipNames(){return base.clipNames;},predatorTimedAttack:true,
    gaitSpeed(name){return predatorGaitSpeed(name,fit.scale);},
    play(name,options={}){return base.play(name,options);},
    setPlaybackRate(rate){return base.setPlaybackRate(rate);},
    seek(time){return base.seek(time);},update(delta){return base.update(delta);},stop(){return base.stop();},dispose(){return base.dispose();}
  });
  return {holder,root,mixer,controller,clips:animations,fit,updateRenderDetail,get renderDetail(){return selectedDetail;},fullGeometry,farGeometry};
}
