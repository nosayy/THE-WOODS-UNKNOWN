import test from 'node:test';
import assert from 'node:assert/strict';
import {illuminationRegion,shadowRelevance,selectShadowCasters} from './scene-illumination.js';
test('room boundaries and mine to LUMEN transitions blend instead of snap',()=>{
 const rooms=[{x:0,z:0,halfX:3,halfZ:2,type:'hut',profile:'story-front'}];
 const mid=illuminationRegion({x:0,z:0,rooms}),outside=illuminationRegion({x:12,z:0,rooms});
 assert.equal(mid.roomMix,1);assert.equal(outside.roomMix,0);
 assert.ok(illuminationRegion({x:3,z:0,rooms}).roomMix>illuminationRegion({x:4,z:0,rooms}).roomMix);
 assert.ok(illuminationRegion({x:-66,z:487,rooms}).lumenMix>illuminationRegion({x:-37,z:487,rooms}).lumenMix);
});
test('shadow relevance includes large blockers, rejects far and behind micro-props',()=>{
 assert.ok(shadowRelevance({distance:8,radius:1,forward:7,torch:true})>0);
 assert.equal(shadowRelevance({distance:28,radius:.1,forward:27,torch:true}),0);
 assert.equal(shadowRelevance({distance:8,radius:1,forward:-7,torch:true}),0);
 assert.ok(shadowRelevance({distance:19,radius:9,forward:10,torch:true})>0);
});
test('bounded geometry and draw budget favors nearby structural casters',()=>{
 const c=[{id:'large',score:8,tris:1600,draws:1},{id:'small',score:1,tris:1400,draws:2},{id:'micro',score:0,tris:1,draws:1}];
 assert.deepEqual(selectShadowCasters(c,{maxDraws:2,maxTriangles:2700}).map(c=>c.id),['large']);
});
