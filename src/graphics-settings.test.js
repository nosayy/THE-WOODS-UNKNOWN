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
