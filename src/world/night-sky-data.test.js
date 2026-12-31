import test from 'node:test';
import assert from 'node:assert/strict';
import {nightSkyWeather,skyNoise} from './night-sky-data.js';
test('sky changes presentation with rain, reduced motion and profile, never gameplay',()=>{
 const clear=nightSkyWeather(0,2,false),storm=nightSkyWeather(1,2,false),low=nightSkyWeather(1,0,false),still=nightSkyWeather(1,2,true);
 assert.ok(storm.cloudOpacity>clear.cloudOpacity);
 assert.ok(storm.moonVisibility<clear.moonVisibility&&storm.starOpacity<clear.starOpacity);
 assert.equal(low.detail,0);
 assert.equal(still.drift,0);
 assert.deepEqual(nightSkyWeather(NaN,1,false),nightSkyWeather(0,1,false));
});
test('small periodic deterministic cloud field has bounded output and wraps seamlessly',()=>{
 assert.equal(skyNoise(.13,.25),skyNoise(.13,.25));
 assert.ok(Math.abs(skyNoise(.13,.25)-skyNoise(1.13,.25))<1e-10);
 for(let i=0;i<32;i++)assert.ok(skyNoise(i/32,.4)>=0&&skyNoise(i/32,.4)<=1);
});
