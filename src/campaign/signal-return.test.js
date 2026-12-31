import test from 'node:test';
import assert from 'node:assert/strict';
import {RETURN_RELAY_TARGETS,chooseRelayMounts,returnSignalCue,signalPhase,radioMeterState,returnLampState} from './signal-return.js';
import {createStorySuspense,selectStoryCue} from './story-suspense.js';

const mast=['story-last-transmission','story-mast-return'];
const tuned=[...mast,'story-cabin-response'];
const complete=outcome=>[...tuned,'story-radio-decision',`story-radio-outcome-${outcome}`];
const trees=RETURN_RELAY_TARGETS.flatMap((p,i)=>[
 {x:p.x+1,z:p.z,y:2,h:9,dead:true},
 {x:p.x+3,z:p.z+2,y:3,h:10,dead:false},
 {x:p.x-16,z:p.z,y:1,h:10,dead:false},
]);

test('return mounts reuse nearby living, dry trunk positions without adding route geometry',()=>{
 const mount=chooseRelayMounts(trees);assert.equal(mount.length,2);
 assert.deepEqual(mount,chooseRelayMounts([...trees].reverse()));
 for(const row of mount){assert.ok(trees.some(t=>t.x===row.x&&t.z===row.z&&!t.dead));assert.ok(Number.isFinite(row.yaw));}
 assert.equal(chooseRelayMounts([]).length,0);
});
test('relay encounters require actual mast return and proximity, not a new task, and stop after tuning',()=>{
 const mounts=chooseRelayMounts(trees),p=mounts[0];
 assert.equal(signalPhase([]),'idle');assert.equal(signalPhase(mast),'return');assert.equal(signalPhase(tuned),'tuned');
 assert.equal(returnSignalCue(p,mounts,'idle'),null);
 assert.equal(returnSignalCue(p,mounts,'return'),p.id);
 assert.equal(returnSignalCue({x:p.x+100,z:p.z},mounts,'return'),null);
 assert.equal(returnSignalCue({x:p.x,z:480},mounts,'return'),null);
 assert.equal(returnSignalCue(p,mounts,'tuned'),null);
 assert.equal(returnSignalCue(p,mounts,'answer'),null);
 assert.equal(selectStoryCue(p,{relays:mounts},{mastReturned:true,transmissionRead:true,returnPhase:'return'}),p.id);
});
test('directional return cues retain existing cooldown, danger suppression and legacy save compatibility',()=>{
 const d=createStorySuspense({dwell:1,cooldown:12}),mount=chooseRelayMounts(trees)[0],s={active:true,candidate:mount.id};
 assert.equal(d.restore({played:['cabin-knock','mast-static']}),true);
 for(let i=0;i<30;i++)assert.equal(d.update(.1,{...s,danger:true}).started,null);
 for(let i=0;i<128;i++)assert.equal(d.update(.1,s).started,null);
 assert.equal(d.update(.1,s).started,mount.id);
 const restored=createStorySuspense();assert.equal(restored.restore(d.snapshot()),true);
 for(let i=0;i<100;i++)assert.equal(restored.update(.1,s).started,null);
});
test('radio outcomes remain distinct in analog form and frozen by existing milestones',()=>{
 const elapsed=2,phases=['idle','return','tuned','answer','silence','discord'];
 const states=phases.map(p=>radioMeterState(p,elapsed));
 assert.equal(signalPhase(complete('answer')),'answer');assert.equal(signalPhase(complete('silence')),'silence');assert.equal(signalPhase(complete('discord')),'discord');
 assert.equal(signalPhase([...mast,'story-radio-outcome-answer']),'answer'); // event can arrive before final decision milestone
 assert.equal(states[4].lit,false);assert.equal(states[4].rx,-1);assert.equal(states[4].tx,-1);
 assert.notEqual(states[3].rx,radioMeterState('answer',elapsed+2).rx);
 assert.notEqual(states[5].rx,states[5].tx);
 assert.deepEqual(radioMeterState('answer',0,true),radioMeterState('answer',100,true));
 assert.equal(new Set(states.map(({rx,tx,lit})=>`${rx},${tx},${lit}`)).size,6);
 assert.notEqual(returnLampState('return',1).color,returnLampState('idle').color);
 assert.equal(returnLampState('silence').gain,0);
 assert.ok(returnLampState('return',1).gain>=returnLampState('return').gain);
});
