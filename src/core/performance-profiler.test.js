import test from "node:test";
import assert from "node:assert/strict";
import {createPerformanceProfiler,captureRenderCounters,renderBackendEvidence,buildLabel} from "./performance-profiler.js";

const stats=(n=1,heap=null)=>({drawCalls:n,triangles:n*100,geometries:n,textures:2,jsHeapMiB:heap});
function frame(p,now,work=2,metrics=stats()){
 assert.equal(p.beginFrame(now,true),true);
 assert.equal(p.endFrame(now+work,metrics),true);
}

test("actual frame-start cadence is measured separately from time spent in JS rendering",()=>{
 const p=createPerformanceProfiler({capacity:20});
 frame(p,0,2);frame(p,16,5);frame(p,32,1);frame(p,82,3);
 const report=p.snapshot();
 assert.equal(report.gameplayFrames,4);
 assert.equal(report.frameIntervals,3);
 assert.equal(report.averageFrameMs,27.33);
 assert.equal(report.p95FrameMs,50);
 assert.equal(report.fps,36.59);
 assert.equal(report.cpuWorkAverageMs,2.75);
 assert.equal(report.cpuWorkP95Ms,5);
 assert.equal(report.sessionActiveMs,82);
 assert.equal(report.sessionP95FrameMs,50);
});

test("pause/menu/interruption break the continuous interval but preserve completed samples",()=>{
 const p=createPerformanceProfiler({capacity:20});
 frame(p,0);frame(p,20);
 assert.equal(p.beginFrame(22,false),false);
 assert.equal(p.endFrame(24,stats()),false);
 frame(p,5000);frame(p,5020);
 p.pause();
 assert.equal(p.beginFrame(9000,true),true);
 p.pause(); // an interrupted render is not a completed gameplay frame
 assert.equal(p.endFrame(9002,stats()),false);
 frame(p,12000);frame(p,12020);
 const report=p.snapshot();
 assert.equal(report.gameplayFrames,6);
 assert.equal(report.frameIntervals,3);
 assert.equal(report.sessionActiveMs,60);
 assert.equal(report.p95FrameMs,20);
 assert.equal(report.sessionMaxFrameMs,20);
});

test("rolling ring overwrites old samples while session histogram retains long-run stalls",()=>{
 const p=createPerformanceProfiler({capacity:4});
 frame(p,0);
 for(let i=1;i<=20;i++)frame(p,i*50);
 for(let i=1;i<=8;i++)frame(p,1000+i*16);
 const report=p.snapshot();
 assert.equal(report.sampleCapacity,4);
 assert.equal(report.sampleCount,4);
 assert.equal(report.cpuWorkSampleCount,4);
 assert.equal(report.frameIntervals,28);
 assert.equal(report.p95FrameMs,16);
 assert.equal(report.sessionP95FrameMs,50);
 assert.equal(report.sessionMaxFrameMs,50);
 assert.equal(report.sessionActiveMs,1128);
});

test("session histogram is rounded upward in half-ms buckets and reports over-range p95 honestly",()=>{
 const p=createPerformanceProfiler({capacity:10});
 frame(p,0);
 frame(p,16.2);
 assert.equal(p.snapshot().sessionP95FrameMs,16.5);
 frame(p,2016.2);
 assert.equal(p.snapshot().sessionP95FrameMs,null);
 assert.equal(p.snapshot().sessionP95AboveMs,1000);
 assert.equal(p.snapshot().sessionMaxFrameMs,2000);
});

test("invalid and backwards clocks do not manufacture latency or count interrupted frames",()=>{
 const p=createPerformanceProfiler();
 assert.equal(p.beginFrame(NaN,true),false);
 assert.equal(p.endFrame(1,stats()),false);
 frame(p,10);
 assert.equal(p.beginFrame(8,true),true);
 assert.equal(p.endFrame(7,stats()),false);
 frame(p,20);
 frame(p,30);
 assert.equal(p.snapshot().gameplayFrames,3);
 assert.equal(p.snapshot().frameIntervals,1);
 assert.equal(p.snapshot().sessionActiveMs,10);
});

test("whitelisted renderer counters retain first/latest/peak and no personal data",()=>{
 const p=createPerformanceProfiler({capacity:2});
 frame(p,0,2,{...stats(3,8.5),name:"untrusted"});
 frame(p,20,2,{...stats(9,12.5),secret:"do not export"});
 frame(p,40,2,{...stats(4),drawCalls:-1,textures:Infinity});
 const report=p.snapshot();
 assert.deepEqual(report.counters.first,stats(3,8.5));
 assert.deepEqual(report.counters.latest,{drawCalls:null,triangles:400,geometries:4,textures:null,jsHeapMiB:12.5});
 assert.deepEqual(report.counters.peak,{drawCalls:9,triangles:900,geometries:9,textures:2,jsHeapMiB:12.5});
 assert.doesNotMatch(JSON.stringify(report),/untrusted|secret|do not export/);
 const exported=report.counters.latest;exported.drawCalls=999;
 assert.equal(p.snapshot().counters.latest.drawCalls,null);
});

test("read renderer stats without resetting/double-counting nested passes, heap optional",()=>{
 const renderer={info:{render:{calls:81,triangles:45000},memory:{geometries:9,textures:11}}};
 assert.deepEqual(captureRenderCounters(renderer,{memory:{usedJSHeapSize:8*1048576}}),
  {drawCalls:81,triangles:45000,geometries:9,textures:11,jsHeapMiB:8});
 assert.equal(captureRenderCounters(renderer,{memory:{usedJSHeapSize:8*1048576}},{sampleHeap:false}).jsHeapMiB,null);
 assert.deepEqual(captureRenderCounters({},{get memory(){throw new Error("not available")}}),
  {drawCalls:null,triangles:null,geometries:null,textures:null,jsHeapMiB:null});
});

test("software renderer evidence is coarse and never exports a GPU identifier or promises a physical device",()=>{
 const context=(identifier,debug=true)=>({
   RENDERER:1,getExtension:()=>debug?{UNMASKED_RENDERER_WEBGL:2}:null,
   getParameter:()=>identifier,
 });
 assert.equal(renderBackendEvidence(context("ANGLE (Google, Vulkan 1.3.0 SwiftShader Device)")),"software");
 assert.equal(renderBackendEvidence(context("llvmpipe (LLVM 12.0.0)",false)),"software");
 assert.equal(renderBackendEvidence(context("Private hardware name")),"hardware-unverified");
 assert.equal(renderBackendEvidence(context("WebKit WebGL",false)),"unknown");
 assert.equal(renderBackendEvidence({getExtension(){throw new Error("blocked")}}),"unknown");
 assert.equal(buildLabel("VÝVOJOVÁ VERZIA / HORROR UPDATE 19.2"),"HORROR-19.2");
 assert.equal(buildLabel("arbitrary sensitive data"),"unknown");
});

test("empty/reset summaries and memory limits remain valid after many frames",()=>{
 const p=createPerformanceProfiler({capacity:8});
 assert.equal(p.snapshot().p95FrameMs,null);
 assert.equal(p.snapshot().fps,null);
 for(let i=0;i<10000;i++)frame(p,i*20,1,stats(2,8));
 assert.equal(p.snapshot().sampleCount,8);
 assert.equal(p.snapshot().frameIntervals,9999);
 assert.equal(p.snapshot().sessionP95FrameMs,20);
 p.reset();
 const empty=p.snapshot();
 assert.equal(empty.gameplayFrames,0);
 assert.equal(empty.sampleCount,0);
 assert.equal(empty.sessionP95FrameMs,null);
 assert.deepEqual(empty.counters.latest,{drawCalls:null,triangles:null,geometries:null,textures:null,jsHeapMiB:null});
});
test('opt-in stage metrics measure CPU world and submission separately without reporting GPU time',()=>{
 const p=createPerformanceProfiler({capacity:3});
 for(let i=0;i<4;i++){p.beginFrame(i*16,true);p.endFrame(i*16+8,stats(),{worldMs:i,submitMs:i+2,reflectionMs:i+.5});}
 const stages=p.snapshot().stages;
 assert.equal(stages.worldP95Ms,3);assert.equal(stages.submitP95Ms,5);assert.equal(stages.reflectionP95Ms,3.5);
 p.reset();assert.equal(p.snapshot().stages.worldP95Ms,null);
});

test('60 Hz diagnostics retain long stalls but exclude pause gaps and clear on reset',()=>{
 const p=createPerformanceProfiler({capacity:3});
 frame(p,0);frame(p,16.67);frame(p,33.34);frame(p,83.34);
 p.pause();frame(p,5000);frame(p,5017);
 const s=p.snapshot();
 assert.equal(s.p50FrameMs,17);assert.equal(s.p99FrameMs,50);
 assert.equal(s.sessionP50FrameMs,17);assert.equal(s.sessionP99FrameMs,50);
 assert.equal(s.estimatedMissed60HzSlots,2);assert.equal(s.intervalsOver18Ms,1);
 p.reset();assert.equal(p.snapshot().sessionP99FrameMs,null);
 assert.equal(p.snapshot().estimatedMissed60HzSlots,0);
});
