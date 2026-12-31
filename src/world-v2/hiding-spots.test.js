import test from 'node:test';
import assert from 'node:assert/strict';
import {hidingSpots,hidingSpotAt,canEnterHiding,hidingPose} from './hiding-spots.js';
const spots=hidingSpots([{id:'valley-outpost',x:10,z:10},{id:'hut1200',x:100,z:100}],[[1,2]],520);
test('three distinct physical shelters, two timber beds and a bunker locker',()=>{
 assert.equal(spots.length,3);assert.equal(spots[2].z,488.6);
 for(const spot of spots){assert.equal(hidingSpotAt(spots,spot,true),spot);assert.equal(hidingSpotAt(spots,spot,false),null);}
});
test('a witnessed entrance or occupied spot does not grant invulnerability',()=>{
 const s=spots[0],cfg={spot:s,player:s.entry,clear:()=>true,blocked:()=>false,entity:s.entry,entityVisible:true,entityState:'chasing',visibleToEntity:true};
 assert.equal(canEnterHiding(cfg),false);
 assert.equal(canEnterHiding({...cfg,visibleToEntity:false}),true);
 assert.equal(canEnterHiding({...cfg,visibleToEntity:false,occupied:true}),false);
 assert.equal(canEnterHiding({...cfg,visibleToEntity:false,clear:()=>false}),false);
});
test('under-bed entry lowers before sliding; exit crawls out before standing',()=>{
 assert.deepEqual(hidingPose([0,1.68,0],[1,.32,0],.36,'bed',true),[0,.32000000000000006,0]);
 const mid=hidingPose([1,.32,0],[0,1.02,0],.64,'bed',false);
 assert.ok(Math.abs(mid[0])<1e-8&&Math.abs(mid[1]-.32)<1e-8);
});
