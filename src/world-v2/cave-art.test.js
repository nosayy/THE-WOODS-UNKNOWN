import test from "node:test";
import assert from "node:assert/strict";
import {rockRelief, rockTexels, mineralLayout} from "./cave-art-data.js";
test("geologic relief tiles seamlessly in both directions",()=>{
  for(let n=0;n<32;n++){
    const u=n/32,v=(n*17%32)/32;
    assert.ok(Math.abs(rockRelief(u,v)-rockRelief(u+1,v))<1e-8);
    assert.ok(Math.abs(rockRelief(u,v)-rockRelief(u,v+1))<1e-8);
  }
});
test("rock color and normal tiles are deterministic, textured and bounded",()=>{
  const a=rockTexels(64),b=rockTexels(64);
  assert.deepEqual(a,b);
  assert.equal(a.color.length,64*64*4);
  assert.equal(a.normal.length,a.color.length);
  assert.ok(new Set(a.color).size>40);
  assert.ok(new Set(a.normal).size>30);
  for(let i=0;i<a.normal.length;i+=4){
    assert.equal(a.normal[i+3],255);
    assert.ok(a.normal[i+2]>=128);
  }
});
test("mineral deposits have irregular clustered growth and bounded footprints",()=>{
  for(const kind of ["spore","sample"]){
    const a=mineralLayout(kind);
    assert.deepEqual(a,mineralLayout(kind));
    assert.ok(a.length>=8 && a.length<=28);
    assert.ok(new Set(a.map(p=>p.height)).size>5);
    for(const p of a){
      assert.ok(Math.hypot(p.x,p.z)+p.radius<=(kind==="spore"?1.5:.65));
      assert.ok(p.height>0 && p.height<=(kind==="spore"?.68:.45));
    }
  }
});
