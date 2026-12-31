import {AnimationMixer, Group, LoopOnce, LoopRepeat, Quaternion, Vector3, SpotLight, ShaderChunk, BufferGeometry, BufferAttribute} from 'three';
import {actorMaterialResponse} from '../entities/actor-material-response.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loadRiggedAsset,createRiggedModelController} from '../entities/rigged-model.js';
import {researcherPose,gaitPlayback,researcherVariant,researcherLightingShader,researcherTorchPose} from './researcher-presentation.js';
import {RESEARCHER_LOD,decodeResearcherFarIndices} from './researcher-lod-indices.js';
import {createResearcherRenderDetail} from './researcher-render-detail.js';
export const RESEARCHER_MODEL_URL=new URL('../../assets/characters/researcher.glb',import.meta.url).href;
export const RESEARCHER_CLIPS=Object.freeze(['Idle','Walk','Run','CrouchIdle','CrouchWalk','Airborne','Downed','Interact','Revive']);
export async function loadResearcherModel(){
  const {root,animations}=await loadRiggedAsset(new GLTFLoader(),RESEARCHER_MODEL_URL);
  const names=new Set(animations.map(clip=>clip.name));
  if(RESEARCHER_CLIPS.some(name=>!names.has(name)))throw new Error('Researcher animation contract failed.');
  let count=0,skin=null;const jacket=[],lens=[],skinned=[];
  root.traverse(node=>{
    if(!node.isMesh)return;
    if(node.isSkinnedMesh){count++;skin??=node;skinned.push(node);node.frustumCulled=false;}
    node.castShadow=false;node.receiveShadow=true;
    for(const material of Array.isArray(node.material)?node.material:[node.material]){
      if(material.name==='Field jacket')jacket.push(material);
      if(material.name==='Torch lens')lens.push(material);
      if(material.isMeshStandardMaterial){
        const optical=material.name==='Torch lens',hardware=material.name==='Buckles and torch';
        // Canvas, skin and glove retain material detail in close practical
        // lighting. The actual torch lens is exempt from the matte floor.
        const matte=optical?0:hardware?.42:material.name==='Skin'?.66:.76;
        material.onBeforeCompile=shader=>{
          const calibrated=researcherLightingShader(shader.fragmentShader,ShaderChunk.lights_fragment_begin);
          shader.fragmentShader=actorMaterialResponse(calibrated,{matte,diffuseCap:.85,specularCap:optical?.12:.060,ambientEdge:.20});
        };
        material.customProgramCacheKey=()=> 'woods-researcher-highlight-v22-'+matte;
      }
    }
  });
  if(count<1)throw new Error('Researcher skin missing.');
  const holder=new Group();holder.name='remote-researcher-model';holder.add(root);
  // One far index buffer per changed material primitive; all attributes,
  // UVs, weights, skeletons and materials stay exactly the V3 originals.
  // Never cull or substitute the light/torch even at long range.
  const entries=new Map(RESEARCHER_LOD.entries.map(e=>[e.name,e]));
  const lodMeshes=[];let lodValid=skinned.length===entries.size;
  const matched=new Set();
  for(const node of skinned){
    const material=Array.isArray(node.material)?null:node.material;
    const entry=entries.get(material?.name),full=node.geometry;
    if(!entry||matched.has(entry.name)||full.index?.count!==entry.fullTriangles*3||full.attributes.position?.count!==entry.vertexCount){lodValid=false;continue;}
    matched.add(entry.name);
    if(!entry.changed)continue;
    const indices=decodeResearcherFarIndices(entry.name);
    if(!indices||indices.length!==entry.farTriangles*3||!indices.every(i=>i<entry.vertexCount)){lodValid=false;continue;}
    const far=new BufferGeometry();
    for(const [name,attribute] of Object.entries(full.attributes))far.setAttribute(name,attribute);
    far.setIndex(new BufferAttribute(indices,1));
    far.boundingBox=full.boundingBox;far.boundingSphere=full.boundingSphere;
    lodMeshes.push({node,full,far});
  }
  if(matched.size!==entries.size)lodValid=false;
  const detail=createResearcherRenderDetail(),eye=new Vector3(),center=new Vector3();
  let selectedDetail='full';
  function updateRenderDetail(camera,{low=false,limitedVisibility=false}={}){
    // No geometry frustum-culling or visibility changes: the spot/proxy
    // remains live, and hidden-player rules stay owned by the game.
    if(!lodValid||!camera?.isCamera)return selectedDetail;
    camera.getWorldPosition(eye);holder.getWorldPosition(center);center.y+=.9;
    selectedDetail=detail.select({distance:eye.distanceTo(center),low,limitedVisibility});
    for(const {node,full,far} of lodMeshes){
      const geometry=selectedDetail==='far'?far:full;
      if(node.geometry!==geometry)node.geometry=geometry;
    }
    return selectedDetail;
  }

  const mixer=new AnimationMixer(root);
  const controller=createRiggedModelController({root,mixer,clips:animations,repeatMode:LoopRepeat,onceMode:LoopOnce,fadeDuration:.15});
  // The hand attachment uses the original bind-space geometry, not an
  // approximation from the remote player's eye. In production the holder is
  // already parented to the remote player's yaw root.
  const hand=root.getObjectByName('HandR')||root.getObjectByName('Hand.R'),head=root.getObjectByName('Head');
  const handIndex=skin.skeleton.bones.indexOf(hand),inverse=skin.skeleton.boneInverses[handIndex];
  if(!hand||!inverse)throw new Error('Researcher torch attachment missing.');
  const lensLocal=new Vector3(.30,.845,-.195).applyMatrix4(skin.bindMatrix).applyMatrix4(inverse);
  const lensAxis=new Vector3(0,0,-1).transformDirection(skin.bindMatrix).transformDirection(inverse);
  const spot=new SpotLight(0xffe6bc,0,9,.29,.72,2);
  spot.name='partner-flashlight';spot.castShadow=false;holder.add(spot,spot.target);
  const target=new Vector3(),worldLens=new Vector3(),worldAxis=new Vector3(),desired=new Vector3();
  const handWorld=new Quaternion(),parentWorld=new Quaternion(),correction=new Quaternion(),holderWorld=new Quaternion();
  let torchPitch=0,previousSlot=null;
  function updateTorch(snapshot,health,name,delta,lightLimit){
    const torch=researcherTorchPose(snapshot,health,name);
    torchPitch+=(torch.pitch-torchPitch)*Math.min(1,Math.max(0,delta)*11);
    if(torch.aimed&&head)head.rotateX(torchPitch*.42);
    holder.updateWorldMatrix(true,true);
    if(torch.aimed){
      holder.getWorldQuaternion(holderWorld);
      desired.set(0,Math.sin(torchPitch),-Math.cos(torchPitch)).applyQuaternion(holderWorld);
      hand.getWorldQuaternion(handWorld);
      worldAxis.copy(lensAxis).applyQuaternion(handWorld);
      correction.setFromUnitVectors(worldAxis,desired);
      // A wrist adjustment is applied after the mixer and only to normal
      // movement poses. Keep hand contacts for revive/interact clips.
      correction.multiply(handWorld);
      hand.parent.getWorldQuaternion(parentWorld).invert();
      hand.quaternion.copy(parentWorld.multiply(correction));
      hand.updateWorldMatrix(true,false);
    }
    worldLens.copy(lensLocal);hand.localToWorld(worldLens);
    hand.getWorldQuaternion(handWorld);worldAxis.copy(lensAxis).applyQuaternion(handWorld);
    target.copy(worldLens).addScaledVector(worldAxis,9);
    const distance=torch.enabled&&typeof lightLimit==='function'?Math.max(0,Math.min(9,lightLimit(worldLens,target))):torch.enabled?9:0;
    spot.distance=Math.max(.1,distance);spot.intensity=distance>.2?12:0;
    spot.position.copy(worldLens);holder.worldToLocal(spot.position);
    spot.target.position.copy(worldLens).addScaledVector(worldAxis,Math.max(.1,distance));holder.worldToLocal(spot.target.position);
    for(const material of lens){material.emissive.setHex(torch.enabled?0xffdba0:0x000000);material.emissiveIntensity=torch.enabled?.75:0;}
  }

  function update(snapshot,health,slot,delta,lightLimit){
    if(previousSlot!==slot){for(const material of jacket)material.color.setHex(researcherVariant(slot));previousSlot=slot;}
    const name=researcherPose(snapshot,health);
    const rate=gaitPlayback(name,snapshot?.velocity);
    if(controller.activeName!==name)controller.play(name,{timeScale:rate,loop:!['Downed','Interact'].includes(name),clampWhenFinished:['Downed','Interact'].includes(name)});
    else controller.setPlaybackRate(rate);
    holder.position.z+=( (name==="Downed"?.80:0)-holder.position.z )*Math.min(1,Math.max(0,delta)*9);
    controller.update(delta);
    updateTorch(snapshot,health,name,delta,lightLimit);
  }
  controller.play('Idle',{fadeDuration:0});
  return {holder,root,animations,controller,update,spot,updateRenderDetail,get renderDetail(){return selectedDetail;}};
}
