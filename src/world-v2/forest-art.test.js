import test from "node:test";
import assert from "node:assert/strict";
import { forestVariant, branchLayout } from "./forest-art.js";
test("forest variants are stable at the same coordinate, diverse across a stand",()=>{
  assert.equal(forestVariant(-8, 3), forestVariant(-8, 3));
  assert.equal(new Set(Array.from({length:24},(_,i)=>forestVariant(i*1.7,-i*3.1))).size,3);
});
test("near boughs are varied, bounded, and reduce detail by distance",()=>{
  const counts=[];
  for(let lod=0;lod<3;lod++){
    const a=branchLayout(lod,1);
    assert.deepEqual(a,branchLayout(lod,1));
    assert.notDeepEqual(a,branchLayout(lod,2));
    counts.push(a.length);
    for(const b of a){
      assert.ok(Object.values(b).every(Number.isFinite));
      assert.ok(b.y>=.24 && b.y<=1);
      assert.ok(b.radius>0 && b.radius<=.31);
      assert.ok(b.width>0 && b.width<=.18);
    }
    assert.ok(new Set(a.map(b=>b.y)).size>3);
  }
  assert.ok(counts[0]>counts[1] && counts[1]>counts[2]);
  assert.ok(counts[0]<=65 && counts[2]<=20);
});
