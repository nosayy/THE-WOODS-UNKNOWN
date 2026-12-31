import test from 'node:test';
import assert from 'node:assert/strict';
import {actorMaterialResponse} from './actor-material-response.js';
const source='#include <roughnessmap_fragment>\nvec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;\nvec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;\n#include <tonemapping_fragment>\n#include <fog_fragment>';
test('direct response caps diffuse and specular without touching fog or replacing maps',()=>{
 const s=actorMaterialResponse(source,{matte:.76});
 assert.match(s,/roughnessFactor = max\(roughnessFactor, 0\.760\)/);
 assert.match(s,/woodsActorDirectIrradiance/);
 assert.match(s,/woodsActorSpecPeak/);
 assert.match(s,/#include <tonemapping_fragment>/);
 assert.match(s,/#include <fog_fragment>/);
 assert.doesNotMatch(s,/totalEmissiveRadiance\s*\*=/);
 assert.equal(actorMaterialResponse(s),s);
});
test('existing ambient can softly define a silhouette but no emissive or additive hidden reveal',()=>{
 const s=actorMaterialResponse(source,{ambientEdge:.16});
 assert.match(s,/reflectedLight\.indirectDiffuse \* woodsActorEdge/);
 assert.match(s,/clamp\(dot\(geometryNormal, geometryViewDir\)/);
 assert.doesNotMatch(s,/emissive/i);
 assert.equal(actorMaterialResponse('unrecognized source'),'unrecognized source');
});
test('predator beam tint is a direct-only shader uniform; no tint to original pigment/indirect light',()=>{
 const s=actorMaterialResponse(source,{beamGain:true});
 assert.match(s,/uniform float woodsActorBeamGain;/);
 assert.match(s,/reflectedLight\.directDiffuse \* woodsActorDirectGain \* mix\(/);
 assert.match(s,/reflectedLight\.directSpecular \* woodsActorSpecGain \* mix\(/);
 assert.match(s,/\+ reflectedLight\.indirectDiffuse \* woodsActorEdge;/);
 assert.match(s,/\+ reflectedLight\.indirectSpecular;/);
});
