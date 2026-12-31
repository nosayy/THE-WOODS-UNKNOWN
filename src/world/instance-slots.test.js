import test from 'node:test';
import assert from 'node:assert/strict';
import {syncInstanceSlots} from './instance-slots.js';
test('identical static batches cause zero writes or bound changes',()=>{
 const a={},b={},previous=[a,b];let calls=0;
 const r=syncInstanceSlots(previous,[a,b],2,()=>calls++);
 assert.equal(calls,0);assert.deepEqual(r,{first:-1,last:-1,changed:0,countChanged:false});
});
test('only replaced slots are written, and shrink changes bounds without uploading the prefix',()=>{
 const a={},b={},c={},d={},previous=[a,b,c],calls=[];
 const changed=syncInstanceSlots(previous,[a,d,c],3,(i,item)=>calls.push([i,item]));
 assert.deepEqual(calls,[[1,d]]);assert.deepEqual(changed,{first:1,last:1,changed:1,countChanged:false});
 const shrink=syncInstanceSlots(previous,[a,d],2,()=>assert.fail('prefix is unchanged'));
 assert.deepEqual(shrink,{first:-1,last:-1,changed:0,countChanged:true});assert.deepEqual(previous,[a,d]);
});
test('a fresh or expanded buffer initializes every newly used slot',()=>{
 const a={},b={},c={},previous=[],writes=[];
 assert.deepEqual(syncInstanceSlots(previous,[a,b,c],2,(i,p)=>writes.push([i,p])),{first:0,last:1,changed:2,countChanged:true});
 assert.deepEqual(writes,[[0,a],[1,b]]);
 assert.deepEqual(syncInstanceSlots(previous,[a,b,c],3,(i,p)=>writes.push([i,p])),{first:2,last:2,changed:1,countChanged:true});
});
test('pending off-screen GPU updates are merged, never lost when a later visibility pass changes another slot',async()=>{
 const {queueInstanceUpload}=await import('./instance-slots.js');
 const attr={itemSize:16,updateRanges:[{start:0,count:16}],clearUpdateRanges(){this.updateRanges=[]},addUpdateRange(start,count){this.updateRanges.push({start,count})}};
 queueInstanceUpload(attr,{changed:1,first:5,last:5});
 assert.deepEqual(attr.updateRanges,[{start:0,count:96}]);assert.equal(attr.needsUpdate,true);
 attr.clearUpdateRanges();queueInstanceUpload(attr,{changed:1,first:4,last:4});
 assert.deepEqual(attr.updateRanges,[{start:64,count:16}]);
});
