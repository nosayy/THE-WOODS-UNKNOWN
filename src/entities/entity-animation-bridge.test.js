import test from "node:test";
import assert from "node:assert/strict";
import { createEntityAnimationBridge } from "./entity-animation-bridge.js";

function makeRig(clips = ["Idle", "Walk", "Attack"]) {
  const calls = [];
  let activeName = null;
  return {
    calls,
    get clipNames() { return clips; },
    get activeName() { return activeName; },
    play(name) { calls.push(["play", name]); activeName = name; return true; },
    update(delta) { calls.push(["update", delta]); },
    stop() { calls.push(["stop"]); activeName = null; },
    dispose() { calls.push(["dispose"]); },
  };
}

test("bridge maps gameplay phases to canonical rig clips", () => {
  const entity = {};
  const fallbackCalls = [];
  const rig = makeRig();
  const bridge = createEntityAnimationBridge({
    entity, controller: rig,
    fallback: (_entity, state) => fallbackCalls.push(state),
  });
  assert.equal(bridge.update({ phase: "watching", delta: 0.016 }), "rig");
  assert.equal(bridge.update({ phase: "stalking", delta: 0.016 }), "rig");
  assert.equal(bridge.update({ phase: "attacking", delta: 0.016 }), "rig");
  assert.deepEqual(rig.calls.filter((call) => call[0] === "play").map((call) => call[1]), ["Idle", "Walk", "Attack"]);
  assert.equal(fallbackCalls.length, 0);
});

test("bridge resolves Meshy and Mixamo gerund clip names", () => {
  const rig = makeRig(["Idle", "Walking", "Running", "Attack"]);
  const bridge = createEntityAnimationBridge({ entity: {}, controller: rig, fallback() {} });
  assert.equal(bridge.update({ phase: "watching", delta: 0.016 }), "rig");
  assert.equal(bridge.update({ phase: "stalking", delta: 0.016 }), "rig");
  assert.equal(bridge.update({ phase: "chasing", delta: 0.016 }), "rig");
  assert.equal(bridge.update({ phase: "attacking", delta: 0.016 }), "rig");
  assert.deepEqual(
    rig.calls.filter((call) => call[0] === "play").map((call) => call[1]),
    ["Idle", "Walking", "Running", "Attack"],
  );
});

test("bridge maps the Dead clip to the dead gameplay phase", () => {
  const rig = makeRig(["Idle", "Dead"]);
  const bridge = createEntityAnimationBridge({ entity: {}, controller: rig, fallback() {} });
  assert.equal(bridge.update({ phase: "dead", delta: 0.016 }), "rig");
  assert.deepEqual(
    rig.calls.filter((call) => call[0] === "play").map((call) => call[1]),
    ["Dead"],
  );
});

test("bridge uses procedural fallback when a required clip is missing", () => {
  const fallbackCalls = [];
  const rig = makeRig(["Idle"]);
  const bridge = createEntityAnimationBridge({
    entity: {}, controller: rig,
    fallback: (_entity, state) => fallbackCalls.push(state.phase),
  });
  assert.equal(bridge.update({ phase: "stalking", elapsed: 2 }), "fallback");
  assert.deepEqual(fallbackCalls, ["stalking"]);
});

test("bridge does not restart a clip every frame", () => {
  const rig = makeRig();
  const bridge = createEntityAnimationBridge({ entity: {}, controller: rig, fallback() {} });
  bridge.update({ phase: "stalking", delta: 0.016 });
  bridge.update({ phase: "stalking", delta: 0.016 });
  assert.equal(rig.calls.filter((call) => call[0] === "play").length, 1);
  assert.equal(rig.calls.filter((call) => call[0] === "update").length, 2);
});

test("bridge stops a rig clip before falling back and disposes safely", () => {
  const rig = makeRig(["Idle", "Walk"]);
  const bridge = createEntityAnimationBridge({ entity: {}, controller: rig, fallback() {} });
  bridge.update({ phase: "stalking", delta: 0.016 });
  bridge.update({ phase: "attacking", delta: 0.016 });
  assert.ok(rig.calls.some((call) => call[0] === "stop"));
  bridge.dispose();
  assert.ok(rig.calls.some((call) => call[0] === "dispose"));
});

test("bridge validates required dependencies", () => {
  assert.throws(() => createEntityAnimationBridge({ entity: {} }), TypeError);
});

test('auxiliary predator actions use exact authored names and safe legacy fallbacks',()=>{
 const clips=['Idle','Walk','Run','Attack','Death','Listen','Search','Roar','Stagger','Retreat','Crawl','TurnLeft','TurnRight','Pounce'];
 const rig=makeRig(clips);
 const b=createEntityAnimationBridge({entity:{},controller:rig,fallback(){assert.fail('predator should use imported rig');}});
 for(const [phase,name] of [['listening','Listen'],['searching','Search'],['roaring','Roar'],['staggering','Stagger'],['retreating','Retreat'],['crawling','Crawl'],['turn-left','TurnLeft'],['turn-right','TurnRight']]){
  assert.equal(b.update({phase,speed:.9,delta:.05}),'rig');assert.equal(rig.activeName,name);
 }
 const old=makeRig(['Idle','Walk','Attack']);b.setController(old);
 assert.equal(b.update({phase:'searching',delta:.05}),'rig');assert.equal(old.activeName,'Idle');
 assert.equal(b.update({phase:'crawling',delta:.05,speed:.9}),'rig');assert.equal(old.activeName,'Walk');
});
test('attack bridge seeks authoritative contact sample only in fitted predator controller',()=>{
 let activeName,seeks=[]; const rig={clipNames:['Attack'],predatorTimedAttack:true,get activeName(){return activeName},play(name){activeName=name;return true},update(){},seek(t){seeks.push(t)}};
 const b=createEntityAnimationBridge({entity:{},controller:rig,fallback(){}});
 b.update({phase:'attacking',delta:.05,attackTime:35.5/30});
 assert.deepEqual(seeks,[35.5/30]);
});

test('pounce is a one-shot authored alternative with the authoritative contact sample',()=>{
 let activeName,options,seeks=[];const rig={clipNames:['Attack','Pounce'],predatorTimedAttack:true,get activeName(){return activeName},play(name,opts){activeName=name;options=opts;return true},update(){},seek(t){seeks.push(t)}};
 const b=createEntityAnimationBridge({entity:{},controller:rig,fallback(){}});
 b.update({phase:'attacking',attackClip:'Pounce',attackTime:1,delta:.05});
 assert.equal(activeName,'Pounce');assert.equal(options.loop,false);assert.deepEqual(seeks,[1]);
});

test('measured model gait cadence follows actual world speed rather than clipping at an arbitrary rate',()=>{
 let activeName,rates=[];const rig={clipNames:['Run','Crawl','Retreat'],get activeName(){return activeName},
  gaitSpeed(name){return ({Run:1.85,Crawl:.22,Retreat:.40})[name];},play(name){activeName=name;return true},update(){},setPlaybackRate(rate){rates.push(rate);}};
 const b=createEntityAnimationBridge({entity:{},controller:rig,fallback(){}});
 b.update({phase:'chasing',speed:5.5,delta:.05});
 b.update({phase:'crawling',speed:.6,delta:.05});
 b.update({phase:'retreating',speed:.9,delta:.05});
 assert.ok(Math.abs(rates[0]*1.85-5.5)<.001);assert.ok(Math.abs(rates[1]*.22-.6)<.001);assert.ok(Math.abs(rates[2]*.4-.9)<.001);
});
test('fitted quadruped terrain orientation follows the local slope but preserves bounded contact pose',async()=>{
 const {predatorGroundPose}=await import('./entity-gait.js');
 const pose=predatorGroundPose({x:0,z:0,yaw:0,floorAt:(x,z)=>.4*z+.2*x});
 assert.ok(pose.pitch<0&&pose.roll>0&&Math.abs(pose.pitch)<=.23&&Math.abs(pose.roll)<=.23);
 assert.deepEqual(predatorGroundPose({x:0,z:0,yaw:0,floorAt:()=>10}),{pitch:0,roll:0});
 assert.deepEqual(predatorGroundPose({x:0,z:0,yaw:0,floorAt:()=>NaN}),{pitch:0,roll:0});
});
