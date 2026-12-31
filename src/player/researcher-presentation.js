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
  return slot==='player-2'?0x75634d:0x536d58;
}

// Preserve warm skin and dark canvas in intense close practical-light beams.
// Modify the actor shader only; the beam, exposure, fog, indirect moonlight
// and game perception stay untouched. Smooth highlight shoulder, no hard clip.
export function researcherLightingShader(source){
  const anchor='vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;';
  if(typeof source!=='string'||source.includes('actorShoulder')||!source.includes(anchor))return source;
  return source.replace(anchor,`
    vec3 actorDirectLight = reflectedLight.directDiffuse + reflectedLight.directSpecular;
    float actorPeak = max(max(actorDirectLight.r, actorDirectLight.g),actorDirectLight.b);
    float actorShoulder = 1.0 / (1.0 + 2.4 * max(0.0, actorPeak - 0.12));
    reflectedLight.directDiffuse *= actorShoulder;
    reflectedLight.directSpecular *= actorShoulder;
    ${anchor}`);
}
