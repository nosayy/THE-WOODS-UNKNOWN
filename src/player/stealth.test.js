import test from "node:test";
import assert from "node:assert/strict";
import { stanceProfile, lowCoverBlocksSight, stepStanceHeight, sprintIntent } from "./stealth.js";
test("crouch slows movement and sound, but flashlight and close range expose the player",()=>{
  const standing=stanceProfile(false,false), crouch=stanceProfile(true,false);
  assert.equal(standing.speed,3.65);
  assert.equal(crouch.speed,1.65);
  assert.ok(crouch.eyeHeight<standing.eyeHeight);
  assert.ok(crouch.noise<standing.noise && crouch.interval>standing.interval);
  assert.ok(crouch.sightMultiplier<1 && crouch.sightMultiplier>.3);
  assert.equal(stanceProfile(true,true).sightMultiplier,1);
});
test("camera changes stance smoothly and never overshoots",()=>{
  assert.equal(stepStanceHeight(1.68,1.02,0),1.68);
  const next=stepStanceHeight(1.68,1.02,.05);
  assert.ok(next>1.02&&next<1.68);
  assert.equal(stepStanceHeight(next,1.68,1),1.68);
});
test("a real low box hides a crouched player behind it, not a standing or exposed player",()=>{
  const cover={minX:-.6,maxX:.6,minZ:-.3,maxZ:.3,top:1.28};
  const source={x:0,z:5,y:1.72};
  assert.equal(lowCoverBlocksSight(cover,source,{x:0,z:-.65,y:1.02}),true);
  assert.equal(lowCoverBlocksSight(cover,source,{x:0,z:-.65,y:1.68}),false);
  assert.equal(lowCoverBlocksSight(cover,source,{x:1.7,z:-.65,y:1.02}),false);
  assert.equal(lowCoverBlocksSight(cover,{x:0,z:-1.6,y:1.72},{x:0,z:-.65,y:1.02}),false);
});

test("entity perceives crouching only at shorter range unless light exposes player",async()=>{
  const {createEntityPerception}=await import("../entities/entity-perception.js");
  const sample=(crouching,flashlightOn,distance,visual=true)=>{
    const p=createEntityPerception();
    const args={entity:{x:0,z:0,facingX:0,facingZ:1},player:{x:0,z:distance,crouching,flashlightOn},
      visualLineOfSight:()=>visual};
    p.update(.1,args);return p.update(.1,args).canSeePlayer;
  };
  assert.equal(sample(false,false,15),true);
  assert.equal(sample(true,false,15),false);
  assert.equal(sample(true,true,15),true);
  assert.equal(sample(true,false,3),true);
  assert.equal(sample(true,true,3,false),false);
});

test("quiet footsteps are audible up close but not at ordinary walking range",async()=>{
  const {createEntityPerception}=await import("../entities/entity-perception.js");
  const heard=(crouch,distance)=>{
    const p=createEntityPerception();
    p.emitNoise({x:0,z:distance,loudness:stanceProfile(crouch).noise,kind:crouch?"quiet-step":"footstep"});
    const frame={entity:{x:0,z:0,facingX:0,facingZ:-1},player:{x:0,z:distance},lineOfSight:()=>true};
    p.update(.1,frame);return p.update(.1,frame).heardNoise;
  };
  assert.equal(heard(false,12),true);
  assert.equal(heard(true,12),false);
  assert.equal(heard(true,3),true);
});

// Movement and its replicated presentation must interpret every controller
// identically; crouching always suppresses a held sprint.
test("sprint intent covers keyboard, mobile touch and gamepad",()=>{
  assert.equal(sprintIntent(false,true,false,false),true);
  assert.equal(sprintIntent(false,false,true,false),true);
  assert.equal(sprintIntent(false,false,false,true),true);
  assert.equal(sprintIntent(false,false,false,false),false);
  assert.equal(sprintIntent(true,true,true,true),false);
});
