import test from 'node:test';
import assert from 'node:assert/strict';
import {createFrameCap} from './frame-cap.js';
function sample(hz,seconds=4){
 const cap=createFrameCap(60),rendered=[];
 for(let i=0;i<seconds*hz;i++){const t=i*1000/hz;if(cap.allow(t,true))rendered.push(t);}
 return rendered;
}
test('120hz and 60hz present 60 evenly-spaced frames per second',()=>{
 for(const hz of [60,120]){
  const r=sample(hz);assert.equal(r.length,240);
  assert.ok(r.slice(1).every((t,i)=>Math.abs(t-r[i]-1000/60)<.01));
 }
});
test('90Hz uses a bounded 11/22ms cadence rather than locking to 45',()=>{
 const r=sample(90);assert.equal(r.length,240);
 assert.ok(r.slice(1).every((t,i)=>t-r[i]>10&&t-r[i]<23));
});
test('inactive state, large stalls and reset avoid a catch-up render burst',()=>{
 const cap=createFrameCap(60);
 assert.equal(cap.allow(0,true),true);assert.equal(cap.allow(8.33,true),false);
 assert.equal(cap.allow(1000,true),true);assert.equal(cap.allow(1008.33,true),false);
 assert.equal(cap.allow(1010,false),true);assert.equal(cap.allow(1011,true),true);
 assert.equal(cap.allow(1019,true),false);
});
test('uncapped mode admits all animation callbacks',()=>{
 const cap=createFrameCap(0);
 assert.ok([0,8,16,24,32].every(t=>cap.allow(t,true)));
});
