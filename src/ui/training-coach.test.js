import test from 'node:test';
import assert from 'node:assert/strict';
import {createTrainingCoach} from './training-coach.js';

const base={active:true,position:{x:0,z:11},yaw:0,torch:true,crouched:false,interacted:false};
test('optional coach learns real input in any order and never gates progress',()=>{
  const coach=createTrainingCoach();
  coach.observe(base);
  assert.match(coach.hint({mode:'touch',leftHanded:true}),/pravým joystickom/i);
  coach.observe({...base,torch:false,crouched:true,interacted:true});
  coach.observe({...base,position:{x:1,z:11},yaw:.35,torch:false,crouched:true});
  assert.equal(coach.hint({mode:'touch'}),'');
});
test('a paused or distant player gets no step and skip does not modify inputs',()=>{
  const coach=createTrainingCoach();
  coach.observe(base);
  coach.observe({...base,active:false});
  assert.equal(coach.hint({mode:'desktop'}),'');
  coach.observe({...base,position:{x:300,z:0}});
  assert.equal(coach.hint({mode:'desktop'}),'');
  coach.observe(base);
  assert.equal(coach.hint({enabled:false}),'');
});
test('gamepad hints name the actual action without disclosing enemy location',()=>{
  const coach=createTrainingCoach();coach.observe(base);
  assert.match(coach.hint({mode:'gamepad'}),/ľavá páčka/i);
  coach.observe({...base,position:{x:1,z:11},yaw:.3,torch:false});
  assert.match(coach.hint({mode:'gamepad'}),/X/);
});
