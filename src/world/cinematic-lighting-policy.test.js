import test from 'node:test';
import assert from 'node:assert/strict';
import {cinematicLightingPolicy} from './cinematic-lighting-policy.js';
test('exactly one dynamic caster source in High, never on low or balanced',()=>{
 assert.deepEqual(cinematicLightingPolicy({high:false,torch:true,outside:true}),{torchShadow:false,moonShadow:false,environment:.045});
 assert.equal(cinematicLightingPolicy({high:true,torch:true,outside:true}).torchShadow,true);
 assert.equal(cinematicLightingPolicy({high:true,torch:true,outside:true}).moonShadow,false);
 assert.equal(cinematicLightingPolicy({high:true,torch:false,outside:true}).moonShadow,true);
 assert.equal(cinematicLightingPolicy({high:true,torch:false,outside:false}).moonShadow,false);
 assert.ok(cinematicLightingPolicy({high:true,torch:false,outside:true}).environment>cinematicLightingPolicy({high:true,torch:false,outside:false}).environment);
});
