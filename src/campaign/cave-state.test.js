import test from "node:test";
import assert from "node:assert/strict";
import { createCaveState } from "./cave-state.js";

test("cave gate requires the miner record and its progress restores", () => {
  const cave = createCaveState();
  assert.equal(cave.setGateOpen(true), false);
  assert.equal(cave.markRecordRead(), true);
  assert.equal(cave.setGateOpen(true), true);
  assert.equal(cave.markCrystalFound(), true);
  const snapshot = cave.getSnapshot();
  assert.deepEqual(snapshot, { gateOpen: true, recordRead: true, crystalFound: true });

  const restored = createCaveState();
  assert.equal(restored.restore(snapshot), true);
  assert.deepEqual(restored.getSnapshot(), snapshot);
  assert.equal(restored.markRecordRead(), false);
  assert.equal(restored.markCrystalFound(), false);
});

test("cave state rejects impossible and malformed snapshots", () => {
  const cave = createCaveState();
  assert.equal(cave.restore({ gateOpen: true, recordRead: false, crystalFound: false }), false);
  assert.equal(cave.restore({ gateOpen: false, recordRead: "yes", crystalFound: false }), false);
  assert.deepEqual(cave.getSnapshot(), { gateOpen: false, recordRead: false, crystalFound: false });
});

test('stone gate is a one-way campaign release; a host command cannot close it after players pass',()=>{
 const cave=createCaveState();cave.markRecordRead();assert.ok(cave.setGateOpen(true));
 assert.equal(cave.setGateOpen(false),false);
 assert.equal(cave.getSnapshot().gateOpen,true);
});
test('legacy closed-gate checkpoints remain valid and can reopen using physical rear release; remote bypass rejected',async()=>{
 const {canOpenCaveGate,CAVE_GATE_CONTROLS}=await import('./cave-state.js');
 const underground=520,front={x:-32.2,y:1.68,z:underground-32.6},rear={x:-36.1,y:1.68,z:underground-34.2};
 const cave=createCaveState();assert.ok(cave.restore({recordRead:true,gateOpen:false,crystalFound:false}));
 assert.ok(CAVE_GATE_CONTROLS.rear);assert.ok(canOpenCaveGate(cave.getSnapshot(),rear,underground,()=>true));
 assert.ok(canOpenCaveGate(cave.getSnapshot(),front,underground,()=>true));
 assert.ok(!canOpenCaveGate(cave.getSnapshot(),{...front,z:10},underground,()=>true));
 assert.ok(!canOpenCaveGate(cave.getSnapshot(),{...rear,x:-70},underground,()=>true));
 assert.ok(!canOpenCaveGate(cave.getSnapshot(),{...rear,x:-34.8},underground,()=>true));
 assert.ok(!canOpenCaveGate(cave.getSnapshot(),rear,underground,()=>false));
 assert.ok(!canOpenCaveGate({...cave.getSnapshot(),recordRead:false},rear,underground,()=>true));
 assert.ok(cave.setGateOpen(true));assert.ok(!canOpenCaveGate(cave.getSnapshot(),rear,underground,()=>true));
});
