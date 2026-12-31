import test from 'node:test';
import assert from 'node:assert/strict';
import {ambientArtIntensity,grainAmplitude,patchFilmGrain,practicalGlow} from './cinematic-finish-policy.js';
test('every hemisphere base receives exactly forty percent reduction',()=>{
 for(const value of [0,.16,.57,1.6])assert.equal(ambientArtIntensity(value),value*.6);
});
test('extremely subtle static grain vanishes in pure blacks and on bright lights',()=>{
 assert.equal(grainAmplitude(0),0);assert.ok(grainAmplitude(.08)<=.006&&grainAmplitude(.08)>.001);assert.equal(grainAmplitude(.25),0);assert.equal(grainAmplitude(1),0);
 const src='gl_FragColor = linearToOutputTexel( gl_FragColor );';
 const patched=patchFilmGrain(src);assert.match(patched,/woodsDarkGrain/);assert.equal(patchFilmGrain(patched),patched);assert.equal(patchFilmGrain('future'),null);
});
test('bloom is localized to actual active bright fixtures and fades near and far',()=>{
 const p={visible:true,warm:true,range:7,intensity:9,distance:5};
 assert.ok(practicalGlow(p)>.10&&practicalGlow(p)<=.2);
 for(const variant of [{visible:false},{range:75},{intensity:1},{distance:1},{distance:30}])assert.equal(practicalGlow({...p,...variant}),0);
});
test('electrical effects are brief, isolated, accessibility-safe and local',async()=>{
 const {electricalSparkPhase,localFxWeight}=await import('./cinematic-finish-policy.js');
 assert.equal(electricalSparkPhase(0,0,true),-1);
 assert.ok(electricalSparkPhase(.16)>=0);
 assert.equal(electricalSparkPhase(.35),-1);assert.equal(electricalSparkPhase(7),-1);
 assert.equal(localFxWeight(12),0);assert.ok(localFxWeight(9)>0&&localFxWeight(9)<1);assert.equal(localFxWeight(3),1);
});
