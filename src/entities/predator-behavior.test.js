import test from 'node:test';
import assert from 'node:assert/strict';
import {createPredatorBehavior, chooseTerritoryAnchor, chooseMemoryApproach, predatorVisualPhase, attackClipTime} from './predator-behavior.js';

test('authoritative hit corresponds to frame 35–36 at 30fps regardless of simulation delay',()=>{
 const timing={windup:.9,active:.18,recovery:1.05};
 assert.equal(attackClipTime({phase:'windup',phaseTime:0},timing),0);
 const hit=attackClipTime({phase:'strike',phaseTime:0},timing);
 assert.ok(hit*30>=35&&hit*30<=36);
 assert.ok(attackClipTime({phase:'recovery',phaseTime:.5},timing)>hit);
 assert.equal(attackClipTime({phase:'recovery',phaseTime:1.05},timing),2.8);
 assert.equal(attackClipTime({phase:'idle'},timing),null);
});
test('territory chooses a real, reachable same-level home and never uses player coordinates',()=>{
 const homes=[{id:'one',x:10,z:0},{id:'blocked',x:2,z:0},{id:'underground',x:0,z:480}];
 const anchor=chooseTerritoryAnchor({entity:{x:0,z:0},homes,isBlocked:(x)=>x===2,hasClearPath:()=>true});
 assert.equal(anchor.id,'one');
 assert.equal(chooseTerritoryAnchor({entity:{x:0,z:0},homes,isBlocked:()=>true,hasClearPath:()=>true}),null);
});
test('building perimeter approach derives only from remembered evidence, not live player',()=>{
 const building={x:10,z:10,half:2.7,depth:2.5};
 const memory={x:10,z:10},entity={x:10,z:15};
 const result=chooseMemoryApproach({memory,entity,buildings:[building],isBlocked:(x,z)=>Math.abs(x-10)<2.7&&Math.abs(z-10)<2.5,hasClearPath:()=>true});
 assert.ok(result&&result.z>12.5&&Math.abs(result.x-10)>1);
 assert.equal(chooseMemoryApproach({memory:{x:30,z:30},entity,buildings:[building],isBlocked:()=>false,hasClearPath:()=>true}),null);
});
test('search pause has limited duration, light reaction has long cooldown and never locks aggression',()=>{
 const b=createPredatorBehavior();
 const tick=(params,seconds)=>{let r;for(let i=0;i<Math.round(seconds*20);i++)r=b.update(.05,{active:true,...params});return r};
 const memory={x:0,z:0},at={x:0,z:.6};
 assert.equal(tick({state:'investigating',memory,position:at},.2).pause,'search');
 assert.notEqual(tick({state:'investigating',memory,position:at},2.4).pause,'search');
 const first=tick({state:'chasing',visible:true,flashlight:true,distance:8,position:at},.05);
 assert.equal(first.cue,'light-warning');
 assert.equal(first.pause,null);
 assert.notEqual(tick({state:'attacking',flashlight:true,distance:2,position:at},.1).pause,'stagger');
 assert.equal(tick({state:'chasing',visible:true,flashlight:true,distance:8,position:at},4).cue,null);
});
test('auxiliary clips chosen only if movement and threat permit them',()=>{
 assert.equal(predatorVisualPhase({state:'investigating',speed:0,waiting:'search'}),'searching');
 assert.equal(predatorVisualPhase({state:'retreating',speed:1.5,backpedal:true}),'retreating');
 assert.equal(predatorVisualPhase({state:'investigating',speed:.7,careful:true}),'crawling');
 assert.equal(predatorVisualPhase({state:'chasing',speed:4.7}),'chasing');
 assert.equal(predatorVisualPhase({state:'investigating',speed:0,turnDelta:-.3}),'turn-left');
 assert.equal(predatorVisualPhase({state:'chasing',speed:0,warning:true}),'roaring');
});

test('pounce is a momentum-only short attack in clear open terrain with its own contact frame',async()=>{
 const {choosePredatorAttackClip,attackClipTime}=await import('./predator-behavior.js');
 let p={entity:{x:0,z:0},target:{x:0,z:1.75},approachSpeed:4.7,isBlocked:()=>false,indoor:false,floorAt:()=>0};
 assert.equal(choosePredatorAttackClip(p),'Pounce');
 assert.equal(choosePredatorAttackClip({...p,indoor:true}),'Attack');
 assert.equal(choosePredatorAttackClip({...p,approachSpeed:0}),'Attack');
 assert.equal(choosePredatorAttackClip({...p,isBlocked:(x,z)=>Math.abs(x)>.3}),'Attack');
 assert.equal(attackClipTime({phase:'strike',phaseTime:0},undefined,'Pounce'),1);
 assert.equal(attackClipTime({phase:'recovery',phaseTime:1.05},undefined,'Pounce'),2);
});
test('bounded rare startle to a near stone cannot stop an ongoing chase',()=>{
 const b=createPredatorBehavior();const p={active:true,state:'investigating',position:{x:0,z:0},memory:{x:.5,z:0},startled:true,distance:5};
 assert.equal(b.update(.05,p).pause,'stagger');
 assert.equal(b.update(.05,{...p,state:'chasing',visible:true,distance:3}).pause,null);
});

test('territorial patrol selects reachable points inside a finite radius',async()=>{
 const {chooseTerritoryPatrol}=await import('./predator-behavior.js');
 const p={entity:{x:0,z:0},home:{x:0,z:0},heading:0,hasClearPath:()=>true,isBlocked:(x,z)=>x<0};
 const w=chooseTerritoryPatrol(p);assert.ok(w.x>=0&&Math.hypot(w.x,w.z)<=7.51,w);
 assert.equal(chooseTerritoryPatrol({...p,isBlocked:()=>true}),null);
 assert.equal(chooseTerritoryPatrol({...p,entity:{x:50,z:0}}),null);
});

test('story changes the predator search and rare mimic without increasing damage or ignoring cover',async()=>{
 const {predatorStoryProfile}=await import('./predator-behavior.js');
 const early=predatorStoryProfile([]),facility=predatorStoryProfile(['story-lab-report']),late=predatorStoryProfile(['story-last-transmission']);
 assert.ok(early.mimicCooldown>facility.mimicCooldown&&facility.mimicCooldown>late.mimicCooldown);
 assert.ok(early.searchBeat<facility.searchBeat&&facility.searchBeat<late.searchBeat);
 for(const profile of [early,facility,late])assert.ok(profile.searchBeat<=1.5&&profile.mimicCooldown>=38);
 const b=createPredatorBehavior();const p={active:true,state:'investigating',position:{x:0,z:0},memory:{x:.5,z:0},distance:6,occluded:true,profile:late};
 assert.equal(b.update(.05,p).cue,'mimic');assert.equal(b.update(.05,p).cue,null);
 b.reset();assert.equal(b.update(.05,{...p,visible:true}).cue,null);
});

test('connected host continues authoritative predator while downed or reading, solo pause stays paused',async()=>{
 const {predatorSimulationActive}=await import('./predator-behavior.js');
 const base={sceneStarted:true,documentHidden:false,localPlaying:false,menuOpen:true};
 assert.equal(predatorSimulationActive({...base,coopConnected:true}),true);
 assert.equal(predatorSimulationActive({...base,coopConnected:false}),false);
 assert.equal(predatorSimulationActive({...base,coopConnected:true,documentHidden:true}),false);
 assert.equal(predatorSimulationActive({...base,coopConnected:true,sessionSuspended:true}),false);
 assert.equal(predatorSimulationActive({...base,localPlaying:true,menuOpen:false}),true);
});

test('attack recovery cannot reset the warning cue cooldown and spam the same sound',()=>{
 const b=createPredatorBehavior(),live={active:true,state:'investigating',distance:8,position:{x:0,z:0},visible:false,flashlight:true};
 assert.equal(b.update(.05,live).cue,'light-warning');
 b.reset({preserveCueCooldowns:true});
 assert.equal(b.update(.05,live).cue,null);
 b.update(.05,{...live,flashlight:false});
 assert.equal(b.update(.05,live).cue,null);
});
