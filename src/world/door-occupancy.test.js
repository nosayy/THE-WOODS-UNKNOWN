import test from 'node:test';
import assert from 'node:assert/strict';

test('closed-door collision bounds cannot be imposed on any living or downed actor',async()=>{
 const {physicalDoorOccupied}=await import('./door-occupancy.js');
 const door={minX:-1,maxX:1,minZ:2,maxZ:2.8};
 assert.ok(physicalDoorOccupied(door,[{x:0,z:0},{x:0,z:2.4}]));
 assert.ok(physicalDoorOccupied(door,[{x:1,z:2.8}]));
 assert.equal(physicalDoorOccupied(door,[{x:1.03,z:2.4},{x:0,z:3}]),false);
 assert.equal(physicalDoorOccupied(door,[null,{x:NaN,z:2.4}]),false);
});
