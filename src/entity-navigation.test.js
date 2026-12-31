import test from 'node:test';
import assert from 'node:assert/strict';
import {createGridNavigator} from './entity-navigation.js';
test('narrow open doorway has connected, collision-safe anchors through the wall',()=>{
 const blocked=(x,z)=>Math.abs(z)<.21&&Math.abs(x-.48)>.42;
 const nav=createGridNavigator({worldLimit:10,cellSize:.75,isBlocked:blocked});
 const points=nav.findPath(2.4,2.4,.48,-2.4);
 assert.ok(points.length>=2);
 let from={x:2.4,z:2.4};
 for(const p of points){assert.ok(nav.hasClearPath(from.x,from.z,p.x,p.z));from=p;}
 assert.deepEqual(from,{x:.48,z:-2.4});
});
test('a completely sealed wall does not return a path through it',()=>{
 const nav=createGridNavigator({worldLimit:6,cellSize:.75,isBlocked:(_x,z)=>Math.abs(z)<.4});
 assert.deepEqual(nav.findPath(2,2,2,-2),[]);
});
