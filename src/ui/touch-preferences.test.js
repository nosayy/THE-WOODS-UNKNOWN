import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeControlPreferences, controlLayout, createTouchAction, radialInput, controlPresentation } from './touch-preferences.js';

test('legacy camera preference migrates without discarding it or requiring a new save', () => {
  const p = normalizeControlPreferences({ lookSensitivity: 1.5, joystickDeadzone: 0.1, invertLookY: true });
  assert.equal(p.lookSensitivity, 1.5);
  assert.equal(p.joystickDeadzone, 0.1);
  assert.equal(p.invertLookY, true);
  assert.equal(p.touchScale, 1);
  assert.equal(p.leftHanded, false);
  assert.equal(p.sprintMode, 'hold');
  assert.equal(p.crouchMode, 'toggle');
});
test('malformed preferences are clamped while missing or null values retain defaults', () => {
  const p=normalizeControlPreferences({ touchScale:10, touchOpacity:-2, touchInset:99, touchLift:-1, textScale:null,leftHanded:'true',sprintMode:'bogus' });
  assert.equal(p.touchScale,1.2);
  assert.equal(p.touchOpacity,.55);
  assert.equal(p.touchInset,16);
  assert.equal(p.touchLift,0);
  assert.equal(p.textScale,1);
  assert.equal(p.leftHanded,false);
  assert.equal(p.sprintMode,'hold');
});
test('layout keeps both hand clusters, two action slots and 44px targets within safe landscape viewport', ()=>{
  for(const [width,height] of [[640,360],[844,390],[1280,800]]) for(const leftHanded of [true,false]){
    const p=normalizeControlPreferences({touchScale:1.2,touchInset:16,touchLift:20,leftHanded});
    const layout=controlLayout({width,height,safe:{left:30,right:22,bottom:13}},p);
    for(const box of [layout.joystick,layout.actions]) {
      assert.ok(box.x>=30 && box.x+box.width<=width-22);
      assert.ok(box.y>=0 && box.y+box.height<=height-13);
    }
    assert.ok(layout.action>=44);
    assert.ok(layout.context.width>=120);
    assert.equal(layout.joystick.x < layout.actions.x,!leftHanded);
    assert.equal(layout.look.x===0,leftHanded);
  }
});
test('held sprint ignores the release of another simultaneous pointer and cancels cleanly',()=>{
  const action=createTouchAction();
  assert.equal(action.press(42,'hold'),true);
  assert.equal(action.press(17,'hold'),false);
  assert.equal(action.release(17),false);
  assert.equal(action.active,true);
  assert.equal(action.release(42),true);
  assert.equal(action.active,false);
  action.press(5,'hold');action.reset();assert.equal(action.active,false);
});
test('toggle sprint changes only on a fresh press and resets across interruption',()=>{
  const action=createTouchAction();
  action.press(10,'toggle');assert.equal(action.active,true);
  action.release(10);assert.equal(action.active,true);
  action.press(11,'toggle');assert.equal(action.active,false);
  action.release(11);action.press(12,'toggle');
  action.reset();assert.equal(action.active,false);
});
test('radial dead zone rejects drift and preserves direction at clipped full magnitude',()=>{
  assert.deepEqual(radialInput(.05,.01,.12),{x:0,y:0});
  const v=radialInput(1,1,.08);assert.ok(Math.abs(Math.hypot(v.x,v.y)-1)<1e-10);
  assert.equal(v.x,v.y);
});
test('reduced flashes preserves low-battery dimming without intermittent flashlight strobing',()=>{
  const normal=controlPresentation({lowBattery:1,elapsed:0,reducedFlashes:false});
  assert.ok(normal.beam>0);
  const a=controlPresentation({lowBattery:1,elapsed:0,reducedFlashes:true});
  const b=controlPresentation({lowBattery:1,elapsed:4,reducedFlashes:true});
  assert.deepEqual(a,b);assert.ok(a.beam<138);
});

test('low battery optics progressively warm and dim, with no flicker when reduced flashes is enabled',async()=>{
 const {batteryOptics}=await import('./touch-preferences.js');
 assert.deepEqual(batteryOptics(25,2),{warm:0,brightness:1});
 assert.ok(batteryOptics(12,2).brightness<1);
 assert.ok(batteryOptics(5,2).warm>batteryOptics(12,2).warm);
 assert.deepEqual(batteryOptics(4,1,true),batteryOptics(4,18,true));
});
