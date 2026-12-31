import test from "node:test";
import assert from "node:assert/strict";
import { getAtmosphereProfile } from "./atmosphere.js";

test("mobile profile uses stronger fog and disables real-time shadows", () => {
  const mobile = getAtmosphereProfile("mobile");
  const desktop = getAtmosphereProfile("desktop");
  assert.equal(mobile.shadows, false);
  assert.equal(desktop.shadows, true);
  assert.ok(mobile.fogDensity > desktop.fogDensity);
});

test("unknown profile safely falls back to mobile", () => {
  assert.deepEqual(getAtmosphereProfile("unknown"), getAtmosphereProfile("mobile"));
});

test("the atmosphere keeps continuous fog without camera-following square mist points",()=>{
  for(const name of ["mobile","desktop"]){
    const profile=getAtmosphereProfile(name);
    assert.ok(profile.fogDensity>0);
    assert.equal("mistCount" in profile,false);
    assert.equal("mistOpacity" in profile,false);
  }
});
