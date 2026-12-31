const GAIT_SPEED=Object.freeze({Walk:3.65,Run:6.1,CrouchWalk:1.65});
export function researcherPose(state={},health=100){
  if(Number.isFinite(health)&&health<=0)return 'Downed';
  if(state.grounded===false)return 'Airborne';
  if(!state.moving&&state.reviving)return 'Revive';
  if(!state.moving&&!state.crouching&&state.interacting)return 'Interact';
  if(state.crouching)return state.moving?'CrouchWalk':'CrouchIdle';
  return state.moving?(state.sprinting?'Run':'Walk'):'Idle';
}
export function gaitPlayback(pose,velocity){
  const standard=GAIT_SPEED[pose];
  if(!standard||!Array.isArray(velocity)||!velocity.every(Number.isFinite))return 1;
  return Math.min(1.65,Math.max(.25,Math.hypot(velocity[0],velocity[2])/standard));
}
export function researcherVariant(slot){
  return slot==='player-2'?0x77705e:0x5f7167;
}

// Preserve warm skin and dark canvas in intense close practical-light beams.
// Modify the actor shader only; the beam, scene exposure, fog and game
// perception stay untouched. Smooth highlight shoulder, no hard clip.
export function researcherLightingShader(source,spotChunk){
  const anchor='vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;';
  if(typeof source!=='string'||(source.includes('actorShoulder')||source.includes('woodsActorSpotResponse'))||!source.includes(anchor))return source;
  const point='getSpotLightInfo( spotLight, geometryPosition, directLight );';
  const include='#include <lights_fragment_begin>';
  if(typeof spotChunk==='string'&&spotChunk.split(point).length===2&&source.includes(include)){
    // Calibrate spot irradiance before BRDF, preserving cloth folds,
    // pigment contrast, moonlight and emissive output. Only very close
    // practical light is reduced; no per-pixel peak compression needed.
    const calibrated=spotChunk.replace(point,point+`
      // woodsActorSpotResponse
      directLight.color *= mix(0.13, 1.0, smoothstep(1.8, 8.5, length(spotLight.position - geometryPosition)));`);
    return source.replace(include,calibrated);
  }
  return source.replace(anchor,`
    vec3 actorDirectLight = reflectedLight.directDiffuse + reflectedLight.directSpecular;
    float actorPeak = max(max(actorDirectLight.r, actorDirectLight.g),actorDirectLight.b);
    float actorShoulder = 1.0 / (1.0 + 2.4 * max(0.0, actorPeak - 0.12));
    reflectedLight.directDiffuse *= actorShoulder;
    reflectedLight.directSpecular *= actorShoulder;
    ${anchor}`);
}

// Replicated camera pitch is already validated by the snapshot buffer. Clamp the
// visual wrist to a comfortable sweep; the flashlight state is not authoritative here.
export function researcherTorchPose(snapshot={},health=100,pose='Idle'){
  const pitch=Number.isFinite(snapshot.rotation?.[1])?Math.max(-1.1,Math.min(1.1,snapshot.rotation[1])):0;
  const enabled=health>0&&snapshot.flashlightOn===true&&pose!=='Downed';
  const aimed=health>0&&!['Downed','Revive','Interact'].includes(pose);
  return {pitch,enabled,aimed};
}
