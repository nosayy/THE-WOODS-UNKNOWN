import test from 'node:test';
import assert from 'node:assert/strict';
import {moveEntityTowardTarget} from './entity-movement.js';
test('fast movement cannot tunnel across thin wall and sidesteps remain bounded',()=>{
 const isBlocked=(x,z)=>x>.1&&x<.21;
 const r=moveEntityTowardTarget({x:0,z:0,targetX:4,targetZ:0,delta:.1,speed:5.65,isBlocked});
 assert.ok(r.x<=.1,r.x);
 assert.ok(Math.hypot(r.x,r.z)<=.568);
});

test('creature cannot walk through the non-target co-op player; overlap may resolve outward',async()=>{
 const {blocksPlayerBodyStep}=await import('./entity-movement.js');
 assert.equal(blocksPlayerBodyStep({x:0,z:0,nextX:.4,nextZ:0,players:[{x:3,z:0},{x:1,z:0}]}),true);
 assert.equal(blocksPlayerBodyStep({x:0,z:0,nextX:-.3,nextZ:0,players:[{x:.2,z:0}]}),false);
 assert.equal(blocksPlayerBodyStep({x:0,z:0,nextX:.4,nextZ:0,players:[{x:3,z:0}]}),false);
});
