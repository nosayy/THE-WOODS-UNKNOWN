import test from 'node:test';import assert from 'node:assert/strict';
import {interactionCue,sharedCue,spatialCue,stressLevel,ambienceDuck} from './sound-cues.js';
import {createInteractionSystem} from '../core/interaction-system.js';
test('all meaningful local interactions have a cue, shared actions wait for acceptance',()=>{
 for(const id of ['field-notebook','field-recording-01','cabin-record','cabin-tool','cabin-case-latch','cabin-case-lid','cabin-key','cabin-route-map','cave-record','cave-wheel','cave-crystal','bunker-keycard','bunker-record','bunker-lab-door','lab-report','bunker-power-console','lumen-terminal','cabin-radio-return','cabin-radio-choice','signal-mast-return','battery-3','first-aid-7','shadow-cave-in','lumen-facility-out','cabin-entry-door','cabin-storeroom-door']) assert.ok(interactionCue(id,false),id);
 assert.equal(interactionCue('battery-1',true),null);assert.equal(interactionCue('field-notebook',true),'paper');assert.equal(interactionCue('watchtower-ladder',false),null);
 assert.equal(sharedCue({kind:'pickup_collected',targetId:'battery-1',actorSlot:'player-2'},'player-2')?.cue,'pickup-battery');
 assert.equal(sharedCue({kind:'pickup_collected',targetId:'field-notebook',actorSlot:'player-1'},'player-1'),null);
 assert.equal(sharedCue({kind:'door_state_changed',targetId:'cave-stone-gate',actorSlot:'player-1'},'player-1')?.positionId,'cave-wheel');
 assert.equal(sharedCue({kind:'quest_progress_changed',targetId:'side',actorSlot:'player-1'},'player-1'),null);
});
test('successful interactions notify exactly once, rejected and stale actions are silent',()=>{
 let events=[],allowed=false;const i=createInteractionSystem({onInteracted:e=>events.push(e)});i.register({id:'battery-0',getPosition:()=>({x:1,z:0}),action:()=>allowed});i.update({x:0,z:0});assert.equal(i.interact(),false);assert.equal(events.length,0);allowed=true;assert.ok(i.interact());assert.deepEqual(events,[{id:'battery-0',position:{x:1,z:0}}]);assert.deepEqual(i.positionOf('battery-0'),{x:1,z:0});i.update({x:9,z:9});assert.equal(i.interact(),false);assert.equal(events.length,1);
});
test('mobile sound attenuation, occlusion, danger ducking and breath stress are bounded',()=>{
 assert.ok(spatialCue(1,0,0,-1).pan>.8);assert.ok(spatialCue(1,0,0,1).pan<-.8);assert.ok(spatialCue(2,0,0,-1,false).gain>spatialCue(9,0,0,-1,false).gain);assert.ok(spatialCue(2,0,0,-1,true).gain<spatialCue(2,0,0,-1,false).gain);assert.equal(spatialCue(30,0,0,-1).gain,0);assert.ok(ambienceDuck(1)<ambienceDuck(0));assert.equal(stressLevel(1,1,false),0);assert.ok(stressLevel(.2,.3,true)>.7);
});
