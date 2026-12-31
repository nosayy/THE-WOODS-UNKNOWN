import test from 'node:test';
import assert from 'node:assert/strict';
import {createNarrationPlayer,NARRATION} from './narration.js';
function fixture(){
 const sources=[];let loads=0;const deferred=[];let ended=0;
 const ctx={decodeAudioData:async()=>({duration:12}),createBufferSource(){const s={connect(dest){this.dest=dest;},start(){this.started=true;},stop(){this.stopped=true;this.onended?.();},disconnect(){this.disconnected=true;}};sources.push(s);return s;}};
 const destination={};const player=createNarrationPlayer({fetcher:()=>{loads++;return new Promise(resolve=>deferred.push(()=>resolve({ok:true,arrayBuffer:async()=>new ArrayBuffer(16)})));},onEnd:()=>ended++});
 return {ctx,destination,player,sources,deferred,get loads(){return loads;},get ended(){return ended;}};
}
test('all original Slovak narrations and their short ending excerpts are transcript-backed packaged assets',()=>{
 assert.deepEqual(Object.keys(NARRATION),['field-recording-01','cabin-record','lumen-transmission','ending-radio-answer','ending-radio-discord']);
 for(const row of Object.values(NARRATION)){assert.match(row.url.pathname,/assets\/audio\/narration-.*\.ogg$/);assert.ok(row.transcript.includes('.'));assert.ok(row.transcript.length<400);}
});
test('one local source per clip; superseded fetch cannot autoplay and replay uses decoded cache',async()=>{
 const f=fixture();assert.equal(await f.player.play('unknown',f.ctx,f.destination),false);
 const a=f.player.play('field-recording-01',f.ctx,f.destination),b=f.player.play('cabin-record',f.ctx,f.destination);
 f.deferred[1]();assert.equal(await b,true);f.deferred[0]();assert.equal(await a,false);
 assert.equal(f.sources.length,1);assert.equal(f.sources[0].dest,f.destination);assert.equal(f.player.current(),'cabin-record');
 assert.equal(await f.player.play('cabin-record',f.ctx,f.destination),true);assert.ok(f.sources[0].stopped);assert.equal(f.loads,2);
 f.sources[1].onended();assert.equal(f.ended,1);assert.equal(f.player.current(),null);assert.ok(f.sources[1].disconnected);
});
test('closing a journal invalidates pending fetch; retry after missing clip is possible',async()=>{
 const f=fixture();const p=f.player.play('field-recording-01',f.ctx,f.destination);f.player.stop();f.deferred[0]();assert.equal(await p,false);assert.equal(f.sources.length,0);
 const bad=createNarrationPlayer({fetcher:async()=>({ok:false})});assert.equal(await bad.play('field-recording-01',f.ctx,f.destination),false);assert.equal(bad.current(),null);
});
