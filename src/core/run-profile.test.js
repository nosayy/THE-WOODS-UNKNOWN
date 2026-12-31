import test from 'node:test';
import assert from 'node:assert/strict';
import {LEGACY_RUN_PROFILE,createRunProfile,validRunProfile,resolveRunProfile,difficultyTuning,seededUnit,seededPatrolDirection,seededCueDwell} from './run-profile.js';
import {createEntityPerception} from '../entities/entity-perception.js';
import {encounterLocationProfile} from '../entities/entity-encounter.js';
import {createCoopWorldState} from '../network/coop-world-state.js';
import {createEmptySharedWorldSnapshot,validSharedWorldSnapshot} from '../network/world-contract.js';
import {chooseTerritoryPatrol} from '../entities/predator-behavior.js';
import {createForestMisdirection} from '../audio/forest-misdirection.js';
test('legacy saves use exact survival calibration; malformed profiles cannot select arbitrary tuning',()=>{
 assert.deepEqual(resolveRunProfile(undefined),LEGACY_RUN_PROFILE);
 assert.deepEqual(difficultyTuning('survival'),{label:'Survival',sense:1,batteryDrain:1,pressure:1,quiet:1});
 for(const invalid of [{difficulty:'extreme',seed:22},{difficulty:['story'],seed:1},{difficulty:'story',seed:-1},{difficulty:'hardcore',seed:2.5},{difficulty:'story',seed:2**32},{difficulty:'story',seed:2,damage:100}])assert.equal(validRunProfile(invalid),false);
 assert.equal(createRunProfile('hardcore',123).seed,123);
});
test('three distinct pressure profiles preserve geometry and alter actual sight acquisition',()=>{
 const results=[];
 for(const id of ['story','survival','hardcore']){
  const t=difficultyTuning(id),p=createEntityPerception();
  const detect=p.update(.1,{entity:{x:0,z:0,facingX:0,facingZ:1},player:{id:'p',x:0,z:19},sensitivity:t.sense});
  results.push(detect.canSeePlayer);
 }
 assert.deepEqual(results,[false,false,true]);
 for(const zone of [{},{cabin:true},{inCave:true},{inFacility:true}]){
  const story=encounterLocationProfile(zone,difficultyTuning('story')),normal=encounterLocationProfile(zone),hard=encounterLocationProfile(zone,difficultyTuning('hardcore'));
  assert.ok(story.maxPressure<normal.maxPressure&&normal.maxPressure<hard.maxPressure);
  assert.ok(story.releaseSeconds>normal.releaseSeconds&&normal.releaseSeconds>hard.releaseSeconds);
 }
 assert.ok(difficultyTuning('story').batteryDrain<1&&difficultyTuning('hardcore').batteryDrain>1);
});
test('30 seeds repeat after serialization and vary optional cue timing/patrol without touching required story',()=>{
 const signatures=new Set();
 for(let seed=1;seed<=30;seed++){
  const a=createRunProfile('survival',seed),b=resolveRunProfile(JSON.parse(JSON.stringify(a)));
  const sample=p=>[seededUnit(p.seed,'forest',0),seededCueDwell(p.seed,'cabin-knock'),seededPatrolDirection(p.seed,'den')];
  assert.deepEqual(sample(a),sample(b));assert.ok(sample(a)[1]>=1.2&&sample(a)[1]<=3.2);assert.ok([-1,1].includes(sample(a)[2]));
  signatures.add(sample(a).join());
  const m=createForestMisdirection({seed:a.seed});
  for(let n=0;n<2000;n++)m.update(.1,{active:true});
  const checkpoint=m.getSnapshot(),restored=createForestMisdirection({seed:b.seed});
  assert.ok(restored.restore(checkpoint));
  for(let n=0;n<800;n++)assert.deepEqual(m.update(.1,{active:true}),restored.update(.1,{active:true}));
 }
 assert.equal(signatures.size,30);
 const a=chooseTerritoryPatrol({entity:{x:0,z:0},home:{x:0,z:0},direction:1}),b=chooseTerritoryPatrol({entity:{x:0,z:0},home:{x:0,z:0},direction:-1});
 assert.ok(a.x>0&&b.x<0);const fallback=chooseTerritoryPatrol({entity:{x:0,z:0},home:{x:0,z:0},direction:1,isBlocked:x=>x>0});assert.ok(fallback.x<0);assert.equal(seededCueDwell(0,'cabin-knock'),1.6);assert.equal(seededPatrolDirection(0,'den'),1);
});
test('host profile travels with revision snapshots and cannot be changed by guest commands or reconnect',()=>{
 const p=createRunProfile('hardcore',478),initial=createEmptySharedWorldSnapshot({profile:p});
 const host=createCoopWorldState({role:'host',localPlayerSlot:'player-1',initialSnapshot:initial});
 const guest=createCoopWorldState({role:'guest',localPlayerSlot:'player-2'});
 assert.ok(validSharedWorldSnapshot(initial,{wire:true}));assert.ok(guest.restoreSnapshot(JSON.parse(JSON.stringify(initial))));
 assert.equal(guest.createCommand('profile_changed','story',0),null);
 const result=host.commit(host.createCommand('pickup_collected','field-notebook'));
 assert.ok(guest.applyEvent(result.event).ok);assert.deepEqual(guest.getSnapshot().profile,p);
 assert.ok(guest.restoreSnapshot(host.getSnapshot()));
 assert.equal(guest.restoreSnapshot({...host.getSnapshot(),profile:createRunProfile('story',478)}),false);
 assert.equal(validSharedWorldSnapshot({...initial,profile:{difficulty:'survival',seed:'x'}},{wire:true}),false);
});
