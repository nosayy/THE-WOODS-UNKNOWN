import test from 'node:test';
import assert from 'node:assert/strict';
import {ambientTraceLayout,mudTracePixel,clearOfStoryTrace} from './mud-trace-layout.js';
import {terrain,blocked,shoreDistance,trailDistance} from './valley.js';
const opts={allowed:(x,z)=>!blocked(x,z)&&terrain(x,z)>=0,shore:shoreDistance,trail:trailDistance};
test('ambient traces are bounded, deterministic and excluded from investigation',()=>{
 const rows=ambientTraceLayout(opts);assert.deepEqual(rows,ambientTraceLayout(opts));
 assert.ok(rows.length>30&&rows.length<=320);
 for(const r of rows){assert.ok(clearOfStoryTrace(r.x,r.z));assert.ok(opts.allowed(r.x,r.z));if(r.where==='river')assert.ok(opts.shore(r.x,r.z)>=.85);}
 assert.ok(rows.some(x=>x.where==='camp'));assert.ok(rows.some(x=>x.where==='road'));assert.ok(rows.some(x=>x.where==='river'));
});
test('sole has transparent edge, differentiated tread and limited opacity',()=>{
 const a=[];for(let i=0;i<=40;i++)for(let j=0;j<=40;j++)a.push(mudTracePixel(i/40,j/40));
 assert.ok(a.every(p=>p[3]<=145&&p[3]>=0));assert.ok(a.some(p=>p[3]>90));assert.equal(mudTracePixel(0,.5)[3],0);assert.equal(mudTracePixel(.5,0)[3],0);
 assert.notDeepEqual(mudTracePixel(.5,.53),mudTracePixel(.5,.53,'scrape'));
});
