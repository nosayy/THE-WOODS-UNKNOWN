import test from "node:test";
import assert from "node:assert/strict";
import {waterNormalTexel} from "./water-surface.js";

test("water normals are deterministic, periodic and properly normalized",()=>{
  const keys=new Set();
  for(let i=0;i<32;i++)for(let j=0;j<32;j++){
    const u=i/32,v=j/32,n=waterNormalTexel(u,v);
    assert.deepEqual(n,waterNormalTexel(u+1,v));
    assert.deepEqual(n,waterNormalTexel(u,v+1));
    assert.ok(n.every(c=>Number.isInteger(c)&&c>=0&&c<=255));
    const [x,y,z]=n.slice(0,3).map(c=>c/127.5-1);
    assert.ok(Math.abs(Math.hypot(x,y,z)-1)<.013);
    assert.ok(z>.91);
    keys.add(n.join(":"));
  }
  assert.ok(keys.size>150);
});
