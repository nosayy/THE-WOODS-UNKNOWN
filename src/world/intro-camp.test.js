import test from "node:test";
import assert from "node:assert/strict";
import { INTRO_CAMP, campColliders, campRecoveryCandidates } from "./intro-camp-layout.js";
const inBox=(c,x,z)=>x>c.minX&&x<c.maxX&&z>c.minZ&&z<c.maxZ;
test("one shelter covers both established introductory evidence positions",()=>{
  const {shelter,tent,hearth}=INTRO_CAMP;
  for(const [x,z] of [[2.35,-26.5],[4.65,-31.4]]){
    assert.ok(Math.abs(x-shelter.x)<shelter.width/2);
    assert.ok(Math.abs(z-shelter.z)<shelter.depth/2);
  }
  assert.ok(tent.x-tent.width/2>shelter.x+shelter.width/2);
  assert.ok(Math.hypot(tent.x-hearth.x,tent.z-hearth.z)>2);
  assert.ok(shelter.eave>=2.1);
});
test("camp solids keep both desk approaches and original footprints open",()=>{
  const colliders=campColliders(.32);
  for(const [x,z] of [[0,-23],[2.35,-25.35],[4.65,-30.25],[3.7,-29.8],[5,-32.5],[6.8,-35.2]])assert.ok(!colliders.some(c=>inBox(c,x,z)),[x,z]);
  for(const [x,z] of [[INTRO_CAMP.tent.x,INTRO_CAMP.tent.z],[INTRO_CAMP.hearth.x,INTRO_CAMP.hearth.z]])assert.ok(colliders.some(c=>inBox(c,x,z)));
  for(const c of colliders){
    const points=campRecoveryCandidates(c,(c.minX+c.maxX)/2,(c.minZ+c.maxZ)/2);
    assert.ok(points.some(([x,z])=>!colliders.some(b=>inBox(b,x,z))));
  }
});
