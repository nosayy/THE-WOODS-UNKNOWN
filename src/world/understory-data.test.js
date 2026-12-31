import test from 'node:test';
import assert from 'node:assert/strict';
import {understoryCell,UNDERSTORY_STEP,UNDERSTORY_RANGE} from './understory-data.js';
test('world-coordinate understory is stable, grouped, nonblocking and trail-clear',()=>{
 const env={trail:(x,z)=>Math.abs(x),height:(x,z)=>x*.01+z*.01,allowed:(x,z)=>!(x>10&&z>10)};
 let count=0,fern=0,grass=0;
 for(let i=-16;i<16;i++)for(let j=-16;j<16;j++){
  const a=understoryCell(i,j,env);assert.deepEqual(a,understoryCell(i,j,env));assert.ok(a.length<=3);
  for(const p of a){count++;fern+=+p.fern;grass+=+!p.fern;assert.ok(env.allowed(p.x,p.z)&&env.trail(p.x,p.z)>=(p.kind==="litter"?1.9:3));assert.equal(p.y,env.height(p.x,p.z));assert.ok(Math.abs(p.x-i*UNDERSTORY_STEP)<UNDERSTORY_STEP+1);}
 }
 assert.ok(count>100&&fern>20&&grass>20);
 assert.ok(UNDERSTORY_RANGE<30);
});
test('no source decoration is generated if physical/environmental filter forbids it',()=>{
 for(let i=0;i<20;i++)assert.deepEqual(understoryCell(i,i,{trail:()=>10,height:()=>0,allowed:()=>false}),[]);
});
