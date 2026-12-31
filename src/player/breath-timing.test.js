import test from 'node:test';
import assert from 'node:assert/strict';
import {coldBreathRoom,createBreathTiming,breathShape} from './breath-timing.js';
test('cold breath is scoped to the cold outdoor night and natural cave, not heated interiors',()=>{
 for(const room of ['outdoor','cave'])assert.equal(coldBreathRoom(room),true);
 for(const room of ['lab','bunker','facility','story-front','cellar','attic',null])assert.equal(coldBreathRoom(room),false);
});
test('local sprint cadence is occasional; no idle, paused or reduced-motion emission',()=>{
 const t=createBreathTiming(true);let n=0;
 for(let i=0;i<600;i++)if(t.step(.05,{active:true,sprint:true}))n++;
 assert.ok(n>=3&&n<=6,n);
 for(let i=0;i<300;i++)assert.equal(t.step(.05,{active:true,sprint:false}),false);
 for(let i=0;i<300;i++)assert.equal(t.step(.05,{active:false,sprint:true}),false);
 for(let i=0;i<300;i++)assert.equal(t.step(.05,{active:true,sprint:true,reducedMotion:true}),false);
});
test('remote breaths respond to sprint cadence while fading softly in and out',()=>{
 const idle=createBreathTiming(false),run=createBreathTiming(false);let a=0,b=0;
 for(let i=0;i<600;i++){a+=Number(idle.step(.05,{active:true}));b+=Number(run.step(.05,{active:true,sprint:true}));}
 assert.ok(a>=6&&a<=13&&b>a);
 for(const local of [false,true]){
   assert.equal(breathShape(0,local).alpha,0);assert.equal(breathShape(1,local).alpha,0);
   let max=0;for(let i=0;i<100;i++){const f=breathShape(i/100,local);max=Math.max(max,f.alpha);assert.ok(f.size<.35);}
   assert.ok(max>(local?.04:.10)&&max<(local?.10:.23));
 }
});
