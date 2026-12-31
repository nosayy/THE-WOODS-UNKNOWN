import test from 'node:test';import assert from 'node:assert/strict';import {FoleyBank} from './foley-bank.js';import {FOLEY_MANIFEST} from './foley-manifest.js';
test('audio sprite manifest is bounded, nonoverlapping, and contains five terrain banks',()=>{
 const clips=Object.values(FOLEY_MANIFEST).flat();assert.equal(clips.length,46);for(const surface of ['forest','trail','wood','cave','metal'])assert.equal(FOLEY_MANIFEST['step-'+surface].length,5);
 const sorted=[...clips].sort((a,b)=>a.start-b.start);for(let i=1;i<sorted.length;i++)assert.ok(sorted[i].start>=sorted[i-1].start+sorted[i-1].duration+.10);assert.ok(sorted.at(-1).start+sorted.at(-1).duration<62);
});
test('single load, no same-variant repetition, and silent fallback on network error',async()=>{
 let calls=0;const context={decodeAudioData:async()=>({duration:62})};const bank=new FoleyBank(context,{random:()=>0,fetcher:async function(){assert.equal(this,undefined);calls++;return {ok:true,arrayBuffer:async()=>new ArrayBuffer(8)};}});
 assert.equal(await bank.load(),true);assert.equal(await bank.load(),true);assert.equal(calls,1);assert.notEqual(bank.choose('step-wood').start,bank.choose('step-wood').start);
 const bad=new FoleyBank(context,{fetcher:async()=>{throw Error('offline');}});assert.equal(await bad.load(),false);assert.equal(bad.buffer,null);assert.equal(bad.play('step-wood',{},{}),false);
});
test('sample voice budget drops ordinary excess and reserves slots for danger',()=>{
 const nodes=[];const node=()=>{const n={gain:{value:0},pan:{value:0},playbackRate:{value:1},frequency:{value:0},Q:{value:0},connect(){return this;},disconnect(){},start(){},stop(){this.stopped=true;this.onended?.();}};nodes.push(n);return n;};
 const bank=new FoleyBank({currentTime:0,createBufferSource:node,createGain:node,createStereoPanner:node,createBiquadFilter:node},{limit:2});bank.buffer={duration:62};const destination={};assert.ok(bank.play('paper',destination));assert.ok(bank.play('step-wood',destination));assert.equal(bank.play('paper',destination),false);assert.equal(bank.lastDrop,true);assert.equal(bank.dropped,1);assert.ok(bank.play('roar',destination,{priority:4}));assert.equal(bank.active.size,2);assert.ok(nodes.some(n=>n.stopped));
});
