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
test('remote torch obeys replicated on/off and bounded camera pitch without changing pose or authority',async()=>{
  const {researcherTorchPose}=await import('./researcher-presentation.js');
  assert.deepEqual(researcherTorchPose({rotation:[1,-.6],flashlightOn:true},100),{pitch:-.6,enabled:true,aimed:true});
  assert.equal(researcherTorchPose({rotation:[0,1.8],flashlightOn:false},100).pitch,1.1);
  assert.equal(researcherTorchPose({flashlightOn:true},0,'Downed').enabled,false);
  assert.equal(researcherTorchPose({flashlightOn:true},100,'Revive').aimed,false);
  assert.equal(researcherTorchPose({},100).enabled,false);
});
test('actor practical spot response is applied before BRDF, with no global light or peak compression',async()=>{
  const {researcherLightingShader}=await import('./researcher-presentation.js');
  const source='#include <lights_fragment_begin>\nvec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;';
  const chunk='getSpotLightInfo( spotLight, geometryPosition, directLight );\nRE_Direct(directLight);';
  const calibrated=researcherLightingShader(source,chunk);
  assert.match(calibrated,/woodsActorSpotResponse/);
  assert.match(calibrated,/directLight\.color \*= mix\(0\.13, 1\.0, smoothstep\(1\.8, 8\.5/);
  assert.ok(calibrated.indexOf('directLight.color *=')<calibrated.indexOf('RE_Direct(directLight)'));
  assert.doesNotMatch(calibrated,/actorShoulder/);
  assert.doesNotMatch(calibrated,/indirectDiffuse \*=/);
  assert.equal(researcherLightingShader(calibrated,chunk),calibrated);
  assert.match(researcherLightingShader(source,'incompatible chunk'),/actorShoulder/);
});
