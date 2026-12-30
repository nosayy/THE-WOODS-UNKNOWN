import test from "node:test";
import assert from "node:assert/strict";
import {mixVolume,entityAudibility,entityVoiceInterval,effectBoost} from "./audio-mix.js";
test("volume is bounded with full default and no invalid values",()=>{
  assert.equal(mixVolume(undefined),1);
  assert.equal(mixVolume(NaN),1);
  assert.equal(mixVolume(-1),0);
  assert.equal(mixVolume(2),1);
  assert.equal(mixVolume(0.55),.55);
});
test("near danger is audible, distant entity remains quieter",()=>{
  assert.ok(entityAudibility(.9)>entityAudibility(.15)*2);
  assert.ok(entityAudibility(0)>0);
  assert.ok(entityVoiceInterval(.9)<entityVoiceInterval(.4));
  assert.ok(entityVoiceInterval(1)>=4 && entityVoiceInterval(0)<=15);
});
test("danger and foley have headroom; ambience is subtler",()=>{
  assert.ok(effectBoost("entity-warning")>effectBoost("drip"));
  assert.ok(effectBoost("gate")>1);
  assert.ok(effectBoost("timber")>1);
  assert.ok(effectBoost("entity-growl")>1);
});
