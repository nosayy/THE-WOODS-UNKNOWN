import test from 'node:test';import assert from 'node:assert/strict';import {createInteriorAcoustics} from './interior-acoustics.js';
function mock(){
 const param=()=>({value:0,setTargetAtTime(v){this.value=v;}});
 const node=()=>({gain:param(),pan:param(),frequency:param(),Q:param(),delayTime:param(),playbackRate:param(),connect(n){return n;},start(){}});
 return {ctx:{currentTime:0,sampleRate:16000,createBuffer:(c,n)=>{const a=new Float32Array(n);return{getChannelData:()=>a};},createGain:node,createDelay:node,createBiquadFilter:node,createStereoPanner:node,createBufferSource:node,createOscillator:node},node};
}
test('room dependent echo and rain stay beneath conservative gain limits',()=>{
 const {ctx,node}=mock(),graph=createInteriorAcoustics(ctx,node(),node(),node(),{});
 graph.update('outdoor',1);assert.deepEqual(graph.debug(),{profile:'outdoor',echo:0,rain:1,roofTarget:0,airTarget:.055});
 graph.update('boat',1);const boat=graph.debug();assert.ok(boat.roofTarget>.05);assert.ok(boat.echo>0&&boat.echo<.2);
 graph.update('quarters',1);assert.ok(graph.debug().roofTarget<boat.roofTarget);assert.ok(graph.debug().echo<boat.echo);
 graph.update('cave',1);assert.equal(graph.debug().roofTarget,0);assert.equal(graph.debug().airTarget,0);
 graph.update('forest-service',0);assert.equal(graph.debug().roofTarget,0);
 graph.update('bad',99);assert.equal(graph.debug().profile,'outdoor');assert.equal(graph.debug().rain,1);
});
import {rainSamples} from './rain-noise.js';
test('the original rain loop is deterministic, bounded and roof impacts differ from air hiss',()=>{
 const a=rainSamples(16000,1),b=rainSamples(16000,1);
 assert.deepEqual(a,b);assert.equal(a.air.length,16000);assert.equal(a.roof.length,16000);
 for(const x of [a.air,a.roof])assert.ok(x.some(v=>Math.abs(v)>.04)&&x.every(v=>Number.isFinite(v)&&Math.abs(v)<=.841));
 assert.notDeepEqual(a.air,a.roof);
});
