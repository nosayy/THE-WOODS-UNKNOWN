import test from "node:test";
import assert from "node:assert/strict";
import { createForestMisdirection } from "./forest-misdirection.js";

test("ambient misdirection waits for a long quiet interval before playing", () => {
  const director = createForestMisdirection({
    minimumDelay: 0.95, maximumDelay: 0.95, random: () => 0,
  });
  for (let i = 0; i < 9; i += 1) assert.equal(director.update(0.1, { active: true }).event, null);
  assert.equal(director.update(0.1, { active: true }).event, "branch");
});

test("cues are limited to active forest exploration", () => {
  const director = createForestMisdirection({
    minimumDelay: 0.1, maximumDelay: 0.1, random: () => 0,
  });
  assert.equal(director.update(0.1, { active: false }).event, null);
  assert.equal(director.update(0.1, { active: true, environment: "cave" }).event, null);
  assert.equal(director.update(0.1, { active: true, environment: "facility" }).event, null);
  assert.equal(director.update(0.1, { active: true, environment: "forest" }).event, "branch");
});

test("long frame pauses do not cause repeated cues", () => {
  const director = createForestMisdirection({
    minimumDelay: 1, maximumDelay: 1, random: () => 0,
  });
  let result = null;
  for (let i = 0; i < 10; i += 1) result = director.update(0.1, { active: true });
  assert.equal(result.event, "branch");
  assert.equal(result.eventCount, 1);
  assert.equal(director.update(0.1, { active: true }).event, null);
});

test("randomized cue selection remains within the supported event set", () => {
  const values = [0, 0.5, 0.999];
  for (const value of values) {
    const director = createForestMisdirection({
      minimumDelay: 0.1, maximumDelay: 0.1, random: () => value,
    });
    const result = director.update(0.1, { active: true });
    assert.ok(["branch", "rustle", "creak"].includes(result.event));
  }
});

test("invalid configuration is rejected", () => {
  assert.throws(() => createForestMisdirection({ minimumDelay: 0, maximumDelay: 1 }));
});

test("foreground activity rearms a minimum quiet interval, including after a long blocked period", () => {
  const d=createForestMisdirection({minimumDelay:1,maximumDelay:1,random:()=>0});
  const tick=(n,input={active:true})=>Array.from({length:n},()=>d.update(.1,input)).filter(x=>x.event);
  assert.equal(tick(9).length,0);
  assert.equal(tick(50,{active:true,foregroundBusy:true}).length,0);
  assert.equal(d.getSnapshot().remaining,1);
  assert.equal(tick(9).length,0);
  assert.equal(tick(1).length,1);
});

test("outdoor soundscape eligibility does not depend on predator discovery or hidden position", async () => {
  const {forestSuspenseContext}=await import("./forest-misdirection.js");
  const base={playing:true,zone:"darkwood",environment:"forest",audioReady:true};
  assert.deepEqual(forestSuspenseContext({...base,entitySeen:false}),forestSuspenseContext({...base,entitySeen:true}));
  assert.deepEqual(forestSuspenseContext(base),{active:true,environment:"forest",foregroundBusy:false});
  assert.equal(forestSuspenseContext({...base,zone:"cabin"}).active,false);
  assert.equal(forestSuspenseContext({...base,playing:false}).active,false);
  assert.equal(forestSuspenseContext({...base,audioReady:false}).active,false);
  for(const key of ["storyBusy","hiding","consuming","threatAudible","voicePlaying"])assert.equal(forestSuspenseContext({...base,[key]:true}).foregroundBusy,true,key);
});
