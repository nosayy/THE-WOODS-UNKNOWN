import test from 'node:test';
import assert from 'node:assert/strict';
import {ForestAudio} from './audio.js';
function fixture(){
 const audio=new ForestAudio(),requests=[];let branchStarts=0,stops=0;
 const context={state:'suspended',currentTime:0,resume(){return new Promise(resolve=>requests.push(()=>{this.state='running';resolve();}));},suspend(){this.state='suspended';return Promise.resolve();}};
 const preview=[];audio.context=context;audio.voiceBus={};audio.categoryMixer={setPreview(v){preview.push(v);}};
 audio.scheduleBranch=()=>branchStarts++;audio.narration={play:async()=>true,stop(){stops++;}};
 return {audio,context,preview,requests,get branchStarts(){return branchStarts;},get stops(){return stops;}};
}
test('a delayed audio resume after pausing cannot activate game ambience or timers',async()=>{
 const f=fixture();const starting=f.audio.start();await f.audio.setPaused(true);f.requests[0]();assert.equal(await starting,false);assert.equal(f.audio.active,false);assert.equal(f.context.state,'suspended');assert.equal(f.branchStarts,0);
});
test('archive preview resumes a silent world without setting gameplay active, then suspends again',async()=>{
 const f=fixture();const pending=f.audio.playNarration('field-recording-01',{previewOnly:true});f.requests[0]();assert.equal(await pending,true);assert.equal(f.audio.active,false);assert.equal(f.context.state,'running');assert.equal(f.preview.at(-1),true);assert.equal(f.branchStarts,0);
 f.audio.stopNarration();assert.equal(f.context.state,'suspended');assert.equal(f.audio.active,false);
});
test('gameplay resume cancels archive narration, restores effects and never suspends the newer request',async()=>{
 const f=fixture(),pending=f.audio.playNarration('field-recording-01',{previewOnly:true});const starting=f.audio.start();f.requests[0]();f.requests[1]();assert.equal(await pending,false);assert.equal(await starting,true);assert.equal(f.audio.active,true);assert.equal(f.preview.at(-1),false);assert.equal(f.context.state,'running');assert.ok(f.stops>0);
});

test('recorded and procedural variants use the exact same category bus',()=>{
 const audio=new ForestAudio(),world={},ambience={},routes=[];audio.context={state:'running'};audio.active=true;audio.worldBus=world;audio.ambienceBus=ambience;
 audio.bank={play(name,dest){routes.push(['sample',name,dest]);return false;}};
 audio.foley={effect(kind,pan,gain,occluded,dest){routes.push(['fallback',kind,dest]);}};
 audio.playCue('player-breath');audio.playCue('wood-creak',{category:'ambience'});
 assert.deepEqual(routes,[['sample','breath',world],['fallback','breath',world],['sample','wood-creak',ambience],['fallback','timber',ambience]]);
});
