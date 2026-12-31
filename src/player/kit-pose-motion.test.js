import test from 'node:test';
import assert from 'node:assert/strict';
import {createKitPoseMotion} from './kit-pose-motion.js';

test('torch briefly lowers and raises; reversal has no discontinuous positional jump',()=>{
  const pose=createKitPoseMotion();
  pose.update(0,{active:false,flashlight:true});
  const first=pose.update(.03,{active:true,flashlight:false}).lowered;
  assert.ok(first>0&&first<1);
  const mid=pose.update(.03,{active:true,flashlight:false}).lowered;
  assert.ok(mid>first&&mid<1);
  assert.equal(pose.update(0,{active:true,flashlight:true}).lowered,mid);
  assert.ok(pose.update(.02,{active:true,flashlight:true}).lowered<mid);
  for(let i=0;i<5;i++)pose.update(.05,{active:true,flashlight:false});
  assert.equal(pose.update(0,{active:true,flashlight:false}).lowered,1);
  for(let i=0;i<5;i++)pose.update(.05,{active:true,flashlight:true});
  assert.equal(pose.update(0,{active:true,flashlight:true}).lowered,0);
});

test('existing timed use creates only a brief pose adjustment; cancellation returns to ready',()=>{
  const pose=createKitPoseMotion();
  pose.update(.05,{active:false,flashlight:true});
  const first=pose.update(.05,{active:true,flashlight:true,usingItem:true});
  assert.ok(first.handling>0&&first.handling<1);
  assert.equal(first.lowered,0);
  for(let i=0;i<6;i++)pose.update(.05,{active:true,flashlight:true,usingItem:true});
  assert.equal(pose.update(0,{active:true,flashlight:true,usingItem:true}).handling,1);
  assert.ok(pose.update(.05,{active:true,flashlight:true}).handling<1);
  for(let i=0;i<6;i++)pose.update(.05,{active:true,flashlight:true});
  assert.equal(pose.update(0,{active:true,flashlight:true}).handling,0);
});

test('paused/hidden state clears unfinished pose motion and reduced motion snaps without interpolation',()=>{
  const pose=createKitPoseMotion();
  pose.update(.05,{active:true,flashlight:false,usingItem:true});
  assert.deepEqual(pose.update(.05,{active:false,flashlight:true}),{lowered:0,handling:0});
  assert.deepEqual(pose.update(.001,{active:true,flashlight:false,usingItem:true,reducedMotion:true}),{lowered:1,handling:1});
  assert.deepEqual(pose.update(.001,{active:true,flashlight:true,reducedMotion:true}),{lowered:0,handling:0});
});
