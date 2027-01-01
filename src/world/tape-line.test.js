import {test} from 'node:test';
import assert from 'node:assert/strict';
import {tapeLine,tapeHit,reelEntry} from './tape-line.js';
import {floorScatter,woodlandPatch,patchRadius} from './woodland-data.js';
const reels=tapeLine({x:10,z:10},520);
test('each of four tapes has two readings independent of ordering and no new quest IDs',()=>{
 assert.equal(new Set(reels.map(r=>r.id)).size,4);
 for(const r of reels){
  const first=reelEntry(r,false),second=reelEntry(r,true);
  assert.notEqual(first.paragraphs[2],second.paragraphs[2]);
  assert.deepEqual(first,reelEntry(r,false));
  assert.equal(tapeHit(reels,r.x,r.z,()=>false),undefined);
  assert.equal(tapeHit(reels,r.x+.84,r.z,()=>true),r);
  assert.equal(tapeHit(reels,r.x+.86,r.z,()=>true),undefined);
 }
});
test('ground populations are deterministic, use bank and canopy, and leave the trail clear',()=>{
 const env={trail:()=>3,shore:()=>1,height:()=>3,shade:()=>.12,allowed:()=>true};
 const sample=floorScatter(-27,4,env);
 assert.deepEqual(sample,floorScatter(-27,4,env));
 assert.equal(sample.kind,'gravel');
 assert.equal(floorScatter(-27,4,{...env,trail:()=>0}),null);
 assert.equal(floorScatter(-27,4,{...env,allowed:()=>false}),null);
 assert.ok(woodlandPatch(1,1,1,0,.8).wet>woodlandPatch(1,1,31,20,0).wet);
 assert.deepEqual([0,1,2].map(patchRadius),[10,14,18]);
});
