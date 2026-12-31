import test from 'node:test';
import assert from 'node:assert/strict';
import {patchLocalLightFastPath,installLocalLightFastPath} from './local-light-fast-path.js';
const direct='RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
const chunks=()=>({
 lights_pars_begin:'vec3 lVector = pointLight.position - geometryPosition;\nlight.direction = normalize( lVector );\nvec3 lVector = spotLight.position - geometryPosition;\nlight.direction = normalize( lVector );',
 lights_fragment_begin:'point '+direct+'\nspot '+direct+'\n#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )\ndirectional '+direct
});
test('local point/spot lights reject zero output and outside positive cutoffs; directional direct stays intact',()=>{
 const original=chunks(),p=patchLocalLightFastPath(original);
 assert.ok(p.lights_pars_begin.includes('pointLight.color == vec3( 0.0 )'));
 assert.ok(p.lights_pars_begin.includes('spotLight.color == vec3( 0.0 )'));
 assert.ok(p.lights_pars_begin.includes('pointLight.distance > 0.0'));
 assert.equal(p.lights_fragment_begin.split('if ( directLight.visible )').length,3);
 assert.ok(p.lights_fragment_begin.endsWith('directional '+direct));
 assert.deepEqual(patchLocalLightFastPath(p),p);
 assert.equal(installLocalLightFastPath(original),true);assert.deepEqual(original,p);
});
test('unknown shader revision remains untouched rather than half patched',()=>{
 const broken={...chunks(),lights_fragment_begin:'future shader'};
 const copy={...broken};
 assert.equal(installLocalLightFastPath(broken),false);assert.deepEqual(broken,copy);
});
