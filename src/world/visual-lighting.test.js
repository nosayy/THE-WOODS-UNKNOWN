import test from 'node:test';
import assert from 'node:assert/strict';
import {softTorchAttenuation,patchSpotlightChunk} from './visual-lighting.js';
test('spotlight near-field softening eliminates inverse-square glare, preserving far beam',()=>{
 assert.ok(softTorchAttenuation(.7)<.12);
 assert.ok(softTorchAttenuation(1.7)<.5);
 assert.ok(softTorchAttenuation(4)>.60);
 assert.ok(softTorchAttenuation(12)>.93);
 assert.equal(softTorchAttenuation(Infinity),1);
 assert.equal(softTorchAttenuation(-1),0);
});
test('only spot lights are changed, point and directional remain intact; repeat patch is idempotent',()=>{
 const source='point light; light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );\nlight.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );';
 const patched=patchSpotlightChunk(source);
 assert.notEqual(patched,source);
 assert.ok(patched.includes('getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay )'));
 assert.ok(patched.includes('woodsSoftTorch'));
 assert.equal(patchSpotlightChunk(patched),patched);
 assert.equal(patchSpotlightChunk('future unknown three'),null);
});
test('contact shadow is distance limited, fade-safe and never follows airborne feet',async()=>{
 const {contactShadowOpacity}=await import('./visual-lighting.js');
 assert.equal(contactShadowOpacity({enabled:false,visible:true,distance:2,height:0}),0);
 assert.equal(contactShadowOpacity({enabled:true,visible:false,distance:2,height:0}),0);
 assert.equal(contactShadowOpacity({enabled:true,visible:true,distance:2,height:1.5}),0);
 assert.ok(contactShadowOpacity({enabled:true,visible:true,distance:2,height:0})>.15);
 assert.ok(contactShadowOpacity({enabled:true,visible:true,distance:12,height:0})<.12);
 assert.equal(contactShadowOpacity({enabled:true,visible:true,distance:16,height:0}),0);
});
test('height-aware fog patch is complete, atomic and keeps original linear fog',async()=>{
 const {patchHeightFog,heightFogWeight}=await import('./visual-lighting.js');
 const chunks={fog_pars_vertex:'varying float vFogDepth;',fog_vertex:'vFogDepth = - mvPosition.z;',fog_pars_fragment:'varying float vFogDepth;',fog_fragment:'float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth ); float linear = smoothstep( fogNear, fogFar, vFogDepth );'};
 assert.ok(heightFogWeight(1.7,0)>heightFogWeight(1.7,4));
 assert.ok(Math.abs(heightFogWeight(21.7,20)-heightFogWeight(1.7,0))<1e-8);
 assert.ok(heightFogWeight(40,40)>.6);
 const patched=patchHeightFog(chunks);
 assert.ok(patched.fog_vertex.includes('mvPosition.xyz'));
 assert.ok(patched.fog_fragment.includes('woodsFogHeight'));
 assert.ok(patched.fog_fragment.includes('smoothstep( fogNear, fogFar, vFogDepth )'));
 assert.equal(patchHeightFog({...chunks,fog_vertex:'unknown'}),null);
 assert.deepEqual(patchHeightFog(patched),patched);
});
test('river-to-forest and cave approach atmospheric weights are continuous and bounded',async()=>{
 const {zoneAtmosphere}=await import('./visual-lighting.js');
 const wet=zoneAtmosphere({shore:0,cave:100,rain:1}),dry=zoneAtmosphere({shore:60,cave:100,rain:0});
 assert.ok(wet.fogScale>dry.fogScale&&wet.shoreMix>dry.shoreMix);
 const a=zoneAtmosphere({shore:9.99,cave:20}),b=zoneAtmosphere({shore:10.01,cave:20});
 assert.ok(Math.abs(a.fogScale-b.fogScale)<.01&&Math.abs(a.shoreMix-b.shoreMix)<.01);
 const mouth=zoneAtmosphere({shore:60,cave:1}),path=zoneAtmosphere({shore:60,cave:50});
 assert.ok(mouth.caveMix>path.caveMix&&mouth.ambientScale<path.ambientScale);
 assert.equal(zoneAtmosphere({belowGround:true,rain:1}).fogScale,.72);
});
