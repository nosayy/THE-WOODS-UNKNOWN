import test from 'node:test';
import assert from 'node:assert/strict';
import {createPredatorVoice} from './predator-voice.js';
function fixture(){
 const nodes=[],stats={threat:0};let fetched=0,started=0;
 function node(type){const result={type,connections:[],connect(next){this.connections.push(next);return next;},disconnect(){this.disconnected=true;}};nodes.push(result);return result;}
 const context={decodeAudioData:async b=>({duration:b.byteLength?1.54:10}),createBufferSource(){return Object.assign(node('source'),{start(){started++;}})},createBiquadFilter(){return Object.assign(node('filter'),{frequency:{value:0},Q:{value:0}})},createGain(){return Object.assign(node('gain'),{gain:{value:0}})},createStereoPanner(){return Object.assign(node('panner'),{pan:{value:0}})}};
 const audio={context,threatBus:node('threat'),soundStats:stats,canPlay:()=>true};
 const voice=createPredatorVoice({fetcher:async()=>{fetched++;return {ok:true,arrayBuffer:async()=>new ArrayBuffer(16)}}});
 return {audio,voice,nodes,stats,get fetched(){return fetched},get started(){return started}};
}
test('mimic decodes once, uses actual threat bus with panning and wall attenuation, and releases nodes',async()=>{
 const f=fixture();assert.equal(f.voice.play(f.audio,5),false);assert.equal(await f.voice.prepare(f.audio),true);assert.equal(await f.voice.prepare(f.audio),true);assert.equal(f.fetched,1);
 assert.equal(f.voice.play(f.audio,19),false);assert.equal(f.voice.play(f.audio,5,.7,true),true);assert.equal(f.started,1);assert.equal(f.stats.threat,1);
 const source=f.nodes.find(n=>n.type==='source'),filter=source.connections[0],gain=filter.connections[0],panner=gain.connections[0];
 assert.equal(filter.type,'lowpass');assert.equal(filter.frequency.value,1400);assert.equal(panner.pan.value,.7);assert.equal(panner.connections[0],f.audio.threatBus);assert.ok(gain.gain.value>0&&gain.gain.value<.6);
 source.onended();assert.ok([source,filter,gain,panner].every(n=>n.disconnected));f.audio.canPlay=()=>false;assert.equal(f.voice.play(f.audio,5),false);
});
test('mimic fails quietly on missing audio and disabled playback',async()=>{
 const f=fixture(),missing=createPredatorVoice({fetcher:async()=>({ok:false})});
 assert.equal(await missing.prepare(f.audio),false);assert.equal(missing.play(f.audio,1),false);
 assert.equal(await missing.prepare({}),false);
});
test('muted mimic retains its actual sample cue for captions without allocating audio nodes',async()=>{
 const f=fixture(),captions=[];assert.equal(await f.voice.prepare(f.audio),true);f.audio.canPlay=()=>false;f.audio.canCaption=()=>true;f.audio.emitCaption=(kind,event)=>captions.push({kind,...event});
 assert.equal(f.voice.play(f.audio,5,-.7,true),true);assert.equal(f.started,0);assert.equal(f.stats.threat,0);assert.equal(captions[0].kind,'mimic');assert.equal(captions[0].distance,5);assert.equal(captions[0].occluded,true);
 assert.equal(f.voice.play(f.audio,20),false);assert.equal(captions.length,1);
});
