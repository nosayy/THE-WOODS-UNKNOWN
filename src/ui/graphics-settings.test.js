import test from 'node:test';
import assert from 'node:assert/strict';
import {graphicsProfile} from './graphics-settings.js';
test('phone presets cap pixel count and limit brightness',()=>{
 assert.equal(graphicsProfile({},3,true).pixelRatio,1.4);
 assert.equal(graphicsProfile({quality:'low'},3,true).pixelRatio,.85);
 assert.equal(graphicsProfile({quality:'balanced'},3,true).pixelRatio,1.2);
 assert.equal(graphicsProfile({quality:'high'},3,true).pixelRatio,1.6);
 assert.equal(graphicsProfile({brightness:8},3,true).brightness,1.25);
 assert.equal(graphicsProfile({brightness:0},3,true).brightness,.8);
 assert.equal(graphicsProfile({quality:'bad',brightness:'bad'},1,false).brightness,1);
});
test('auto resolution adapts down after sustained slow frames and recovers gradually',async()=>{
 const {createAdaptiveResolution}=await import('./graphics-settings.js');
 const governor=createAdaptiveResolution({quality:'auto',pixelRatio:1.4},true);
 for(let i=0;i<80;i++)governor.sample(33,true);
 assert.equal(governor.current(),1.19);
 for(let i=0;i<500;i++)governor.sample(12,true);
 assert.equal(governor.current(),1.4);
});
test('isolated hitch, inactive frame and unrealistic frame intervals do not lower resolution',async()=>{
 const {createAdaptiveResolution}=await import('./graphics-settings.js');
 const governor=createAdaptiveResolution({quality:'auto',pixelRatio:1.4},true);
 for(let i=0;i<25;i++)governor.sample(33,true);
 governor.sample(500,false);
 for(let i=0;i<25;i++)governor.sample(33,true);
 for(let i=0;i<500;i++)governor.sample(.2,true);
 assert.equal(governor.current(),1.4);
});
test('manual mobile and desktop settings are not automatically modified',async()=>{
 const {createAdaptiveResolution}=await import('./graphics-settings.js');
 for(const [quality,mobile] of [['high',true],['balanced',true],['auto',false]]){
  const governor=createAdaptiveResolution({quality,pixelRatio:1.6},mobile);
  for(let i=0;i<1000;i++)governor.sample(50,true);
  assert.equal(governor.current(),1.6);
 }
});
test('adaptive resolution stays above configured safety floor and changing preset resets sizing',async()=>{
 const {createAdaptiveResolution}=await import('./graphics-settings.js');
 const governor=createAdaptiveResolution({quality:'auto',pixelRatio:1.4},true);
 for(let i=0;i<1000;i++)governor.sample(40,true);
 assert.equal(governor.current(),.84);
 governor.setProfile({quality:'high',pixelRatio:1.6});
 assert.equal(governor.current(),1.6);
 governor.setProfile({quality:'auto',pixelRatio:1.4});
 assert.equal(governor.current(),1.4);
});
