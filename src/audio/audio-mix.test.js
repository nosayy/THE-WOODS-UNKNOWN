import test from "node:test";
import assert from "node:assert/strict";
import {mixVolume,entityAudibility,entityVoiceInterval,effectBoost} from "./audio-mix.js";
test("volume is bounded with full default and no invalid values",()=>{
  assert.equal(mixVolume(undefined),1);
  assert.equal(mixVolume(NaN),1);
  assert.equal(mixVolume(-1),0);
  assert.equal(mixVolume(2),1);
  assert.equal(mixVolume(0.55),.55);
});
test("near danger is audible, distant entity remains quieter",()=>{
  assert.ok(entityAudibility(.9)>entityAudibility(.15)*2);
  assert.ok(entityAudibility(0)>0);
  assert.ok(entityVoiceInterval(.9)<entityVoiceInterval(.4));
  assert.ok(entityVoiceInterval(1)>=4 && entityVoiceInterval(0)<=15);
});
test("danger and foley have headroom; ambience is subtler",()=>{
  assert.ok(effectBoost("entity-warning")>effectBoost("drip"));
  assert.ok(effectBoost("gate")>1);
  assert.ok(effectBoost("timber")>1);
  assert.ok(effectBoost("entity-growl")>1);
});

import {createCategoryMixer,normalizeMixLevels} from './audio-mix.js';
import {readAudioPreferences,writeAudioPreferences} from './audio-settings.js';
function mixerFixture(){
 const created=[];const gain=()=>({value:0,cancelScheduledValues(){},setValueAtTime(v){this.value=v;},setTargetAtTime(v){this.value=v;}});
 const node=()=>{const n={gain:gain(),outputs:[],connect(next){this.outputs.push(next);return next;}};created.push(n);return n;};
 const ctx={currentTime:0,createGain:node};const mix=node();return {ctx,mix,created};
}
test('category graph applies independent settings to world and threat together, ambience and speech separately',()=>{
 const {ctx,mix}=mixerFixture(),m=createCategoryMixer(ctx,mix,{effects:.4,ambience:.7,voice:.2});
 assert.deepEqual(normalizeMixLevels({effects:-2,ambience:7,voice:'0.3'}),{effects:0,ambience:1,voice:1});
 assert.equal(m.worldBus.outputs[0],m.effectsBus);assert.equal(m.threatBus.outputs[0],m.effectsBus);
 assert.equal(m.effectsBus.outputs[0],mix);assert.equal(m.ambienceBus.outputs[0],m.ambienceLevelBus);assert.equal(m.ambienceLevelBus.outputs[0],mix);assert.equal(m.voiceBus.outputs[0],mix);
 assert.equal(m.effectsBus.gain.value,.4);assert.equal(m.ambienceLevelBus.gain.value,.7);assert.equal(m.voiceBus.gain.value,.2);
 m.setThreat(1);assert.equal(m.effectsBus.gain.value,.4);assert.equal(m.ambienceLevelBus.gain.value,.7);assert.ok(m.ambienceBus.gain.value<.86*.5);assert.ok(m.voiceBus.gain.value<.2*.6);
 m.setLevels({voice:0});assert.equal(m.voiceBus.gain.value,0);assert.equal(m.effectsBus.gain.value,.4);
 m.setPreview(true);assert.equal(m.effectsBus.gain.value,0);assert.equal(m.ambienceLevelBus.gain.value,0);m.setLevels({voice:.5});assert.equal(m.voiceBus.gain.value,.5);
 m.setPreview(false);m.setThreat(0);assert.equal(m.effectsBus.gain.value,.4);assert.equal(m.ambienceLevelBus.gain.value,.7);assert.equal(m.voiceBus.gain.value,.5);
});
test('persistent settings migrate existing master and ignore malformed category storage',()=>{
 const records=new Map([['woods-audio-volume-v1','0.35'],['woods-audio-levels-v1','{"ambience":0.6,"effects":-4,"voice":"n/a"}']]);
 const storage={getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,v)};
 assert.deepEqual(readAudioPreferences(storage),{master:.35,effects:0,ambience:.6,voice:1});
 writeAudioPreferences(storage,{master:.75,effects:.15,ambience:0,voice:.8});assert.deepEqual(readAudioPreferences(storage),{master:.75,effects:.15,ambience:0,voice:.8});
 records.set('woods-audio-levels-v1','bad json');assert.deepEqual(readAudioPreferences(storage),{master:.75,effects:1,ambience:1,voice:1});
 const denied={getItem(){throw Error('denied');},setItem(){throw Error('denied');}};assert.deepEqual(readAudioPreferences(denied),{master:1,effects:1,ambience:1,voice:1});assert.doesNotThrow(()=>writeAudioPreferences(denied,{}));
});
