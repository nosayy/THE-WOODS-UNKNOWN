import test from 'node:test';
import assert from 'node:assert/strict';
import {moveEntityTowardTarget} from './entity-movement.js';
test('fast movement cannot tunnel across thin wall and sidesteps remain bounded',()=>{
 const isBlocked=(x,z)=>x>.1&&x<.21;
 const r=moveEntityTowardTarget({x:0,z:0,targetX:4,targetZ:0,delta:.1,speed:5.65,isBlocked});
 assert.ok(r.x<=.1,r.x);
 assert.ok(Math.hypot(r.x,r.z)<=.568);
});
