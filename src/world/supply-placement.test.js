import test from 'node:test';
import assert from 'node:assert/strict';
import { sites, floorAt } from './valley.js';
import { supplyLayout, supplyHeight, restoreSupplySlot, supplyCollider, supplyApproaches } from './supply-placement.js';

test('all authored supply IDs retain their index, count and quest role',()=>{
  const { batteries, medkits }=supplyLayout(sites);
  assert.equal(batteries.length,10); assert.equal(medkits.length,8);
  assert.deepEqual(batteries.map(p=>p.countsForQuest),[true,true,true,false,false,false,false,false,false,false]);
  for(const p of [...batteries,...medkits]){
    assert.ok(p.top>0);assert.ok(p.location);assert.ok(Number.isFinite(p.x+p.z));
    const y=supplyHeight(p.kind,p.x,p.z,floorAt,p);
    assert.ok(y>floorAt(p.x,p.z)+p.top);
    if(p.support==='crate'){
      const c=supplyCollider(p,.32);
      assert.ok(supplyApproaches(c,p.x,p.z).every(([x,z])=>!(x>c.minX&&x<c.maxX&&z>c.minZ&&z<c.maxZ)));
    }
  }
});
test('fixed slots migrate by ID while dropped batteries keep their precise coordinates',()=>{
  const fixed=supplyLayout(sites).batteries[0];
  const saved={x:999,z:999,collected:true,countsForQuest:true};
  assert.deepEqual(restoreSupplySlot(saved,fixed),{...saved,x:fixed.x,z:fixed.z});
  assert.deepEqual(restoreSupplySlot({...saved,collected:false},null),{...saved,collected:false});
  assert.equal(supplyHeight('battery',2,3,()=>7,null),7+.19*.57);
  assert.equal(supplyHeight('medkit',2,3,()=>7,null),7+.19*.75);
});
