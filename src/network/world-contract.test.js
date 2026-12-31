import test from 'node:test';
import assert from 'node:assert/strict';
import {validSharedWorldSnapshot,validWorldChange,WORLD_LIMITS} from './world-contract.js';
const snapshot=()=>({revision:0,collectedPickups:[],doors:{},unlockedAreas:['forest-trail'],mainQuestStage:'find_notebook',sideQuestProgress:0,entityState:'dormant'});
test('shared save/world validator accepts legitimate snapshots and rejects invalid state or capacities',()=>{
 const s=snapshot();assert.equal(validSharedWorldSnapshot(s),true);
 assert.equal(validSharedWorldSnapshot({...s,collectedPickups:['a','a']}),false);
 assert.equal(validSharedWorldSnapshot({...s,doors:{door:'open'}}),false);
 assert.equal(validSharedWorldSnapshot({...s,unlockedAreas:Array.from({length:WORLD_LIMITS.maxUnlockedAreas+1},(_,i)=>'a'+i)}),false);
 assert.equal(validSharedWorldSnapshot({...s,mainQuestStage:'unknown'}),false);
});
test('wire validation is strict while local save metadata remains compatible',()=>{
 const s=snapshot();
 assert.equal(validSharedWorldSnapshot({...s,extra:true}),true);
 assert.equal(validSharedWorldSnapshot({...s,extra:true},{wire:true}),false);
 assert.equal(validSharedWorldSnapshot(s,{wire:true}),false);
 assert.equal(validSharedWorldSnapshot({...s,profile:{difficulty:"survival",seed:0}},{wire:true}),true);
 assert.equal(validSharedWorldSnapshot({...s,doors:new Date()},{wire:true}),false);
});
test('world changes preserve existing network v8 shape and allowed transitions',()=>{
 assert.equal(validWorldChange('entity_state_changed','forest-entity','chasing'),true);
 assert.equal(validWorldChange('entity_state_changed','player-1','chasing'),false);
 assert.equal(validWorldChange('door_state_changed','bunker-lab-door',true),true);
 assert.equal(validWorldChange('door_state_changed','bunker-lab-door','true'),false);
 assert.equal(validWorldChange('unknown','test',true),false);
});
test('fresh snapshots use distinct containers and preserve explicit restored defaults',async()=>{
 const {createEmptySharedWorldSnapshot}=await import('./world-contract.js');
 const a=createEmptySharedWorldSnapshot({unlockedAreas:['forest-trail'],mainQuestStage:'follow_tracks',sideQuestProgress:2,entityState:'roaming'});
 const b=createEmptySharedWorldSnapshot();
 a.doors.test=true;a.collectedPickups.push('test');
 assert.deepEqual(b,{revision:0,collectedPickups:[],doors:{},unlockedAreas:[],mainQuestStage:'find_notebook',sideQuestProgress:0,entityState:'dormant'});
 assert.equal(a.mainQuestStage,'follow_tracks');assert.equal(a.sideQuestProgress,2);assert.equal(a.entityState,'roaming');
});
