import test from 'node:test';
import assert from 'node:assert/strict';
import {createGpuFrameTimer} from './gpu-frame-timer.js';
function fake(){
 let serial=0,disjoint=false,ready=true,lost=false,ended=0,begun=0,deleted=0;
 const ext={TIME_ELAPSED_EXT:1,GPU_DISJOINT_EXT:2};
 const gl={QUERY_RESULT_AVAILABLE:3,QUERY_RESULT:4,getExtension:()=>ext,isContextLost:()=>lost,
  createQuery:()=>({id:++serial}),beginQuery(){begun++;},endQuery(){ended++;},
  getParameter:()=>disjoint,getQueryParameter:(q,k)=>k===3?ready:12e6,deleteQuery(){deleted++;}};
 return {gl,setReady:x=>ready=x,setDisjoint:x=>disjoint=x,setLost:x=>lost=x,counts:()=>({begun,ended,deleted})};
}
test('unsupported GPU timer leaves FPS profiling available without fabricating a value',()=>{
 const t=createGpuFrameTimer({getExtension:()=>null});
 t.begin();t.end();assert.deepEqual(t.snapshot(),{supported:false,samples:0,p95Ms:null,latestMs:null});
});
test('timer samples asynchronously; never reads an unavailable query',()=>{
 const f=fake(),t=createGpuFrameTimer(f.gl,{stride:1});
 f.setReady(false);t.begin();t.end();t.poll();assert.equal(t.snapshot().samples,0);
 f.setReady(true);t.poll();assert.deepEqual(t.snapshot(),{supported:true,samples:1,p95Ms:12,latestMs:12});
 assert.deepEqual(f.counts(),{begun:1,ended:1,deleted:1});
});
test('disjoint samples and lost contexts cannot turn into GPU measurements',()=>{
 const f=fake(),t=createGpuFrameTimer(f.gl,{stride:1});
 t.begin();t.end();f.setDisjoint(true);t.poll();assert.equal(t.snapshot().samples,0);
 f.setDisjoint(false);f.setLost(true);t.begin();t.end();assert.equal(f.counts().begun,1);
});
test('pending query budget is bounded when the GPU has not answered',()=>{
 const f=fake(),t=createGpuFrameTimer(f.gl,{stride:1,maxPending:2});
 f.setReady(false);
 for(let i=0;i<20;i++){t.begin();t.end();}
 assert.equal(f.counts().begun,2);
});
