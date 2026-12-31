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
test('emergency resolution protects manual mobile presets but never changes desktop presets',async()=>{
 const {createAdaptiveResolution}=await import('./graphics-settings.js');
 for(const quality of ['high','balanced']){
  const governor=createAdaptiveResolution({quality,pixelRatio:1.6},true);
  for(let i=0;i<100;i++)governor.sample(50,true);
  assert.ok(governor.current()<=1.15);
 }
 const desktop=createAdaptiveResolution({quality:'high',pixelRatio:1.6},false);
 for(let i=0;i<1000;i++)desktop.sample(50,true);
 assert.equal(desktop.current(),1.6);
});
test('adaptive resolution stays above configured safety floor and changing preset resets sizing',async()=>{
 const {createAdaptiveResolution}=await import('./graphics-settings.js');
 const governor=createAdaptiveResolution({quality:'auto',pixelRatio:1.4},true);
 for(let i=0;i<1000;i++)governor.sample(40,true);
 assert.equal(governor.current(),.84);
 governor.setProfile({quality:'high',pixelRatio:1.6});
 assert.equal(governor.current(),1.15);
 governor.setProfile({quality:'auto',pixelRatio:1.4});
 assert.equal(governor.current(),1.4);
});
test('quality controls real art tiers even at DPR 1',()=>{
 const low=graphicsProfile({quality:'low'},1,true),balanced=graphicsProfile({quality:'balanced'},1,true),high=graphicsProfile({quality:'high'},1,true);
 assert.deepEqual([low.weatherDetail,balanced.weatherDetail,high.weatherDetail],[0,1,2]);
 assert.deepEqual([low.vegetationDetail,balanced.vegetationDetail,high.vegetationDetail],[0,1,2]);
 assert.deepEqual([low.localLights,balanced.localLights,high.localLights],[4,4,4]);
 assert.equal(high.shadowMap,false);
 assert.equal(graphicsProfile({quality:'high'},1,false).shadowMap,true);
 assert.equal(graphicsProfile({quality:'low'},1,false).shadowMap,false);
 assert.equal(graphicsProfile({quality:'auto'},1,true).weatherDetail,1);
});
test('material texture filtering has distinct budgets and respects hardware capability',async()=>{
 const {textureFilterBudget}=await import('./graphics-settings.js');
 assert.equal(textureFilterBudget(graphicsProfile({quality:'low'}),16),1);
 assert.equal(textureFilterBudget(graphicsProfile({quality:'balanced'}),16),2);
 assert.equal(textureFilterBudget(graphicsProfile({quality:'high'}),16),8);
 assert.equal(textureFilterBudget(graphicsProfile({quality:'high'}),4),4);
 assert.equal(textureFilterBudget(graphicsProfile({quality:'high'}),0),1);
});
test('mobile High retains premium art but no live shadow pass; desktop High keeps dynamic shadows',()=>{
 const low=graphicsProfile({quality:'low'},3,true),mid=graphicsProfile({quality:'balanced'},3,true),high=graphicsProfile({quality:'high'},3,true);
 assert.equal(low.cinematicLighting,false);
 assert.equal(mid.cinematicLighting,false);
 assert.equal(high.cinematicLighting,false);
 assert.equal(high.shadowMap,false);
 assert.equal(low.shadowMap,false);
 assert.equal(mid.shadowMap,false);
});

test('emergency mobile budget preserves chosen art and backs off only expensive distant detail and reflections',async()=>{
 const {mobileRenderBudget}=await import('./graphics-settings.js');
 const high=graphicsProfile({quality:'high'},3,true);
 assert.deepEqual(mobileRenderBudget(high,0,true),{vegetationDetail:2,weatherDetail:2,reflectionDetail:2});
 assert.deepEqual(mobileRenderBudget(high,2,true),{vegetationDetail:1,weatherDetail:2,reflectionDetail:1});
 assert.deepEqual(mobileRenderBudget(high,3,false),{vegetationDetail:2,weatherDetail:2,reflectionDetail:2});
});

test('high mobile begins at a safe 1.15x and retains its requested 1.6x ceiling',async()=>{
 const {createAdaptiveResolution}=await import('./graphics-settings.js');
 const governor=createAdaptiveResolution(graphicsProfile({quality:'high'},3,true),true);
 assert.equal(governor.current(),1.15);
 for(let i=0;i<1600;i++)governor.sample(10,true);
 assert.equal(governor.current(),1.6);
});
test('alternating fast and slow frames do not indefinitely reset mobile overload evidence',async()=>{
 const {createAdaptiveResolution}=await import('./graphics-settings.js');
 const governor=createAdaptiveResolution({quality:'high',pixelRatio:1.6},true);
 for(let i=0;i<160;i++)governor.sample(i%3===0?18:55,true);
 assert.ok(governor.current()<=.96);
});

test('manual mobile high responds to a persistent slow-frame tail even when average FPS is near 60',async()=>{
 const {createAdaptiveResolution}=await import('./graphics-settings.js');
 const governor=createAdaptiveResolution(graphicsProfile({quality:'high'},3,true),true);
 assert.equal(governor.current(),1.15);
 for(let i=0;i<60;i++)governor.sample(i%6===0?27:16.5,true);
 assert.equal(governor.current(),.96);
});
test('isolated hitch and steady 60 FPS do not lower manual mobile high',async()=>{
 const {createAdaptiveResolution}=await import('./graphics-settings.js');
 const governor=createAdaptiveResolution(graphicsProfile({quality:'high'},3,true),true);
 for(let i=0;i<100;i++)governor.sample(i===4?75:16.67,true);
 assert.equal(governor.current(),1.15);
});

test('mobile overload reduces weather samples only at the deepest rescue level, not wetness or the art profile',async()=>{
 const {mobileRenderBudget}=await import('./graphics-settings.js');
 const high=graphicsProfile({quality:'high'},3,true);
 assert.equal(mobileRenderBudget(high,2,true).weatherDetail,2);
 assert.equal(mobileRenderBudget(high,3,true).weatherDetail,1);
 assert.equal(mobileRenderBudget(high,3,false).weatherDetail,2);
 assert.equal(high.weatherDetail,2);
});

test('sharp high starts at 1.25x and keeps 1.15x above the old emergency floor',async()=>{
 const {createAdaptiveResolution}=await import('./graphics-settings.js');
 const governor=createAdaptiveResolution(graphicsProfile({quality:'high'},3,true),true,{sharp:true});
 assert.equal(governor.current(),1.25);
 for(let i=0;i<96;i++)governor.sample(i%8===0?26:14,true);
 assert.equal(governor.current(),1.15);
 for(let i=0;i<96;i++)governor.sample(i%8===0?26:14,true);
 assert.equal(governor.current(),.96);
});
test('sharp mode tolerates occasional 20ms frames and recovers with sustained headroom',async()=>{
 const {createAdaptiveResolution}=await import('./graphics-settings.js');
 const governor=createAdaptiveResolution(graphicsProfile({quality:'high'},3,true),true,{sharp:true});
 for(let i=0;i<300;i++)governor.sample(i%9===0?20:11,true);
 assert.equal(governor.current(),1.25);
 for(let i=0;i<1700;i++)governor.sample(10,true);
 assert.equal(governor.current(),1.6);
});
test('sharp preserves the measured vegetation, rain and reflection budget while increasing pixel count',async()=>{
 const {mobileRenderBudget}=await import('./graphics-settings.js');
 const profile=graphicsProfile({quality:'high'},3,true);
 for(let level=0;level<5;level++)assert.deepEqual(mobileRenderBudget(profile,level,true,{sharp:true}),{vegetationDetail:1,weatherDetail:1,reflectionDetail:1});
});

test('capped sharp High raises resolution after sustained 60fps cadence',async()=>{
 const {createAdaptiveResolution}=await import('./graphics-settings.js');
 const governor=createAdaptiveResolution(graphicsProfile({quality:'high'},3,true),true,{sharp:true,frameCap:60});
 assert.equal(governor.current(),1.25);
 for(let i=0;i<740;i++)governor.sample(1000/60,true);
 assert.equal(governor.current(),1.44);
 for(let i=0;i<740;i++)governor.sample(1000/60,true);
 assert.equal(governor.current(),1.6);
});
test('capped sharp High retreats on misses and waits before reprobe',async()=>{
 const {createAdaptiveResolution}=await import('./graphics-settings.js');
 const governor=createAdaptiveResolution(graphicsProfile({quality:'high'},3,true),true,{sharp:true,frameCap:60});
 for(let i=0;i<96;i++)governor.sample(i%8===0?33.4:16.67,true);
 assert.equal(governor.current(),1.15);
 for(let i=0;i<740;i++)governor.sample(16.67,true);
 assert.equal(governor.current(),1.15);
 for(let i=0;i<1100;i++)governor.sample(16.67,true);
 assert.equal(governor.current(),1.25);
});
test('capped High preserves full foliage/weather at first, protects reflections and falls back only in overload',async()=>{
 const {mobileRenderBudget}=await import('./graphics-settings.js');
 const high=graphicsProfile({quality:'high'},3,true),opts={sharp:true,frameCap:60};
 assert.deepEqual(mobileRenderBudget(high,2,true,opts),{vegetationDetail:2,weatherDetail:2,reflectionDetail:1});
 assert.deepEqual(mobileRenderBudget(high,3,true,opts),{vegetationDetail:2,weatherDetail:1,reflectionDetail:1});
 assert.deepEqual(mobileRenderBudget(high,4,true,opts),{vegetationDetail:1,weatherDetail:1,reflectionDetail:1});
});
