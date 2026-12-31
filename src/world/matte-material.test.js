import test from 'node:test';
import assert from 'node:assert/strict';
import {matteDirectGain,applyMatteHighlights,patchMatteFragmentShader} from './matte-material.js';
test('material shoulder preserves dim direct illumination and compresses only hot highlights',()=>{
 assert.equal(matteDirectGain(0),1);
 assert.equal(matteDirectGain(2.5),1);
 assert.ok(matteDirectGain(10)<.5);
 assert.ok(matteDirectGain(20)<matteDirectGain(10));
 assert.ok(20*matteDirectGain(20)>10*matteDirectGain(10));
 assert.equal(matteDirectGain(NaN),1);
});
test('fragment correction keeps ambient, emissive and original PBR maps untouched',()=>{
 const source='vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;\nvec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;\nvec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;';
 const result=patchMatteFragmentShader(source);
 assert.match(result,/matteDirectGainTF/);
 assert.match(result,/material\.diffuseColor/);
 assert.match(result,/reflectedLight\.directDiffuse \* matteDirectGainTF \+ reflectedLight\.indirectDiffuse/);
 assert.match(result,/reflectedLight\.directSpecular \* matteDirectGainTF \+ reflectedLight\.indirectSpecular/);
 assert.match(result,/totalDiffuse \+ totalSpecular \+ totalEmissiveRadiance/);
 assert.equal(patchMatteFragmentShader('unrecognized source'),'unrecognized source');
});
test('material helper preserves texture and cache behavior; repeated application is idempotent',()=>{
 const map={},material={map,normalMap:{},roughnessMap:{},userData:{},onBeforeCompile(shader){shader.fragmentShader+='\n// prior';},customProgramCacheKey(){return 'original';}};
 assert.equal(applyMatteHighlights(material),material);
 const first=material.onBeforeCompile;
 assert.equal(applyMatteHighlights(material),material);
 assert.equal(material.onBeforeCompile,first);
 assert.equal(material.map,map);
 assert.match(material.customProgramCacheKey(),/^original.*matte/);
 const shader={fragmentShader:'test'};
 material.onBeforeCompile(shader);assert.match(shader.fragmentShader,/prior/);
});
