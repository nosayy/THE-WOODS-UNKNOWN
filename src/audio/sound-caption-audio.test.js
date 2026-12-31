import test from 'node:test';
import assert from 'node:assert/strict';
import {ForestAudio} from './audio.js';
import {classifySoundCaption} from '../ui/sound-captions.js';
function fixture(){const audio=new ForestAudio(),captions=[],played=[];audio.active=true;audio.wantsGameplay=true;audio.context={state:'running',currentTime:0};audio.worldBus={};audio.threatBus={};audio.foley={effect(...args){played.push(args);}};
 audio.bank={lastDrop:false,play(){return false;}};audio.updateAmbientMix=()=>{};audio.captionRequested=()=>true;audio.onSoundCaption=event=>{let c=classifySoundCaption(event);if(c)captions.push(c);};return {audio,captions,played};}
test('real cue path captions accepted door/radio, not dropped bank sound or quiet distant step',()=>{
 const {audio,captions,played}=fixture();audio.playSpatialCue('door',4,0,0,-1,false,24);assert.equal(captions[0].kind,'door');assert.equal(captions[0].direction,'right');assert.equal(played.length,1);
 audio.bank.lastDrop=true;audio.playCue('radio-tune');assert.equal(captions.length,1);audio.bank.lastDrop=false;
 audio.playSpatialCue('door',23,0,0,-1,true,24);assert.equal(captions.length,1);
 audio.playInspectDevice('radio',-.7);assert.equal(captions[1].kind,'radio');
});
test('mute suppresses samples yet captions would-be audible cues; zero category level and pause reject',async()=>{
 const {audio,captions,played}=fixture();audio.muted=true;
 audio.playCue('door');audio.playEntityGrowl(.8,5);audio.playEntityGrowl(.8,20);audio.playEntityAttackTell(5);
 assert.deepEqual(captions.map(x=>x.kind),['door','growl','warning']);assert.equal(played.length,0);
 audio.mixLevels.effects=0;audio.playCue('door');assert.equal(captions.length,3);audio.mixLevels.effects=1;
 audio.wantsGameplay=false;audio.active=false;audio.playEntityGrowl(.8,4);assert.equal(captions.length,3);
});
test('muted stalking produces caption via the same motion cue clock, never stationary/remote unseen or far',()=>{
 const {audio,captions,played}=fixture();audio.muted=true;audio.master={};audio.windGain={};
 for(let i=0;i<30;i++)audio.updateEntityStalking(5,false,.08,2);assert.equal(captions.length,0);
 for(let i=0;i<30;i++)audio.updateEntityStalking(25,true,.08,2);assert.equal(captions.length,0);
 for(let i=0;i<30;i++)audio.updateEntityStalking(5,true,.08,0);assert.equal(captions.filter(x=>x.kind==='heavy-step').length,0);
 for(let i=0;i<20;i++)audio.updateEntityStalking(5,true,.08,2);assert.ok(captions.some(x=>x.kind==='heavy-step'));assert.equal(played.length,0);
});
test('distant/quiet occluded and local footsteps stay silent; actual moving nearby partner cue can caption under mute',()=>{
 const {audio,captions,played}=fixture();audio.muted=true;
 for(let i=0;i<30;i++)audio.updateRemoteFootsteps(true,false,true,.08,'forest',true,8,0,0,-1,true);assert.equal(captions.length,0);
 for(let i=0;i<30;i++)audio.updateRemoteFootsteps(false,false,true,.08,'forest',false,2,0,0,-1,false);assert.equal(captions.length,0);
 audio.playFootstep('forest',false,false);assert.equal(captions.length,0);
 for(let i=0;i<10;i++)audio.updateRemoteFootsteps(true,false,true,.08,'forest',false,3,0,0,-1,false);assert.equal(captions[0].kind,'remote-step');assert.equal(captions[0].direction,'right');assert.equal(played.length,0);assert.equal(audio.soundStats.remoteSteps,0);
});
