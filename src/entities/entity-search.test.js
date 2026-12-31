import test from "node:test";
import assert from "node:assert/strict";
import { getEntitySearchTarget } from "./entity-search.js";

const memory = {
  entityX: 0, entityZ: 0, memoryX: 10, memoryZ: 0, source: "sight",
};

test("entity first checks the last known position before sweeping nearby", () => {
  const first = getEntitySearchTarget({ ...memory, memoryAge: 0.5 });
  const left = getEntitySearchTarget({ ...memory, memoryAge: 2 });
  const right = getEntitySearchTarget({ ...memory, memoryAge: 3.5 });
  assert.deepEqual(first, { x: 10, z: 0, phase: "last-known" });
  assert.equal(left.phase, "sweep-left");
  assert.equal(right.phase, "sweep-right");
  assert.notDeepEqual(left, right);
});

test("search target depends on remembered evidence, never current player coordinates", () => {
  const sight = getEntitySearchTarget({ ...memory, memoryAge: 2 });
  const sound = getEntitySearchTarget({ ...memory, source: "movement", memoryAge: 2 });
  assert.ok(Math.hypot(sight.x - 10, sight.z) > Math.hypot(sound.x - 10, sound.z));
});

test("search expires with perception memory and rejects invalid input", () => {
  assert.equal(getEntitySearchTarget({ ...memory, memoryAge: 7 }), null);
  assert.equal(getEntitySearchTarget({ ...memory, memoryAge: -1 }), null);
  assert.equal(getEntitySearchTarget({ ...memory, memoryAge: 1, source: "unknown" }), null);
  for (const source of ["footstep", "sprint", "jump", "landing"]) {
    assert.ok(getEntitySearchTarget({ ...memory, memoryAge: 2, source }));
  }
});

test('during a sweep the direction stays fixed as the predator moves around remembered evidence',()=>{
 const base={...memory,originX:0,originZ:0,memoryAge:2};
 assert.deepEqual(getEntitySearchTarget(base),getEntitySearchTarget({...base,entityX:9,entityZ:-1}));
});
test('a blocked sweep point is replaced by a connected playable point or abandoned',()=>{
 const p={...memory,originX:0,originZ:0,memoryAge:2};
 const point=getEntitySearchTarget({...p,canApproach:(x,z)=>Math.abs(z)<.1});
 assert.ok(point);assert.ok(Math.abs(point.z)<.1);
 assert.equal(getEntitySearchTarget({...p,canApproach:()=>false}),null);
});
