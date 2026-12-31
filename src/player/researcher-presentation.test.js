import test from 'node:test';
import assert from 'node:assert/strict';
import {researcherPose, gaitPlayback, researcherVariant} from './researcher-presentation.js';
test('the remote pose is chosen from replicated movement and incapacitation, never visual proximity',()=>{
  assert.equal(researcherPose({moving:false,grounded:true}), 'Idle');
  assert.equal(researcherPose({moving:true,grounded:true}), 'Walk');
  assert.equal(researcherPose({moving:true,sprinting:true,grounded:true}), 'Run');
  assert.equal(researcherPose({moving:false,crouching:true,grounded:true}),'CrouchIdle');
  assert.equal(researcherPose({moving:true,crouching:true,grounded:true}),'CrouchWalk');
  assert.equal(researcherPose({moving:true,grounded:false}),'Airborne');
  assert.equal(researcherPose({moving:true,sprinting:true,grounded:true},0),'Downed');
});
test('gait playback uses actual synchronized speed rather than movement flags alone',()=>{
  assert.equal(gaitPlayback('Walk',[3.65,0,0]),1);
  assert.equal(gaitPlayback('Run',[0,0,6.1]),1);
  assert.equal(gaitPlayback('CrouchWalk',[1.65,0,0]),1);
  assert.ok(gaitPlayback('Walk',[1.825,0,0])<0.7);
  assert.equal(gaitPlayback('Idle',[10,0,0]),1);
  assert.equal(gaitPlayback('Walk',[NaN,0,0]),1);
});
test('two host/guest avatars use different stable appearance with no networking changes',()=>{
  assert.notEqual(researcherVariant('player-1'),researcherVariant('player-2'));
  assert.equal(researcherVariant('unknown'),researcherVariant('player-1'));
});
test('interaction and revive presentation is grounded in authoritative events and never overrides downed or moving',()=>{
  assert.equal(researcherPose({grounded:true,moving:false,interacting:true}), 'Interact');
  assert.equal(researcherPose({grounded:true,moving:false,reviving:true}), 'Revive');
  assert.equal(researcherPose({grounded:true,moving:true,interacting:true}), 'Walk');
  assert.equal(researcherPose({grounded:true,moving:false,reviving:true},0), 'Downed');
  assert.equal(researcherPose({grounded:false,moving:false,reviving:true}), 'Airborne');
});
test('the actor highlight rolloff is local to direct lighting and leaves indirect, emissive and fog intact',async()=>{
  const {researcherLightingShader}=await import('./researcher-presentation.js');
  assert.equal(typeof researcherLightingShader,"function");
  const source='vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;\nvec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;\n#include <tonemapping_fragment>';
  const compiled=researcherLightingShader(source);
  assert.notEqual(compiled,source);
  assert.match(compiled,/reflectedLight\.directDiffuse \*= actorShoulder/);
  assert.match(compiled,/reflectedLight\.directSpecular \*= actorShoulder/);
  assert.doesNotMatch(compiled,/reflectedLight\.indirectDiffuse \*=/);
  assert.match(compiled,/#include <tonemapping_fragment>/);
  assert.equal(researcherLightingShader(compiled),compiled);
  assert.equal(researcherLightingShader('unsupported shader'), 'unsupported shader');
});
