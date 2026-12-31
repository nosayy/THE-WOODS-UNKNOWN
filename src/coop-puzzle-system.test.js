import test from "node:test";
import assert from "node:assert/strict";
import { createCoopPuzzleSystem, COOP_PUZZLE_CONFIG,COOP_RELAY_CONFIG } from "./coop-puzzle-system.js";

function setup() {
  let now = 1000;
  const changes = [];
  const system = createCoopPuzzleSystem({ now: () => now, onChange: (state) => changes.push(state) });
  return { system, changes, setNow: (value) => { now = value; } };
}
const activate = (system, slot, commandId, nowMs = 1000, inRange = true) =>
  system.activate(slot, { commandId, nowMs, inRange });

test("paired plates solve only after both players hold their own plate", () => {
  const { system, changes } = setup();
  assert.equal(activate(system, "player-1", "p1-1").ok, true);
  assert.equal(system.update(4000).solved, false);
  assert.equal(activate(system, "player-2", "p2-1", 2000).ok, true);
  assert.equal(system.update(3499).solved, false);
  const solved = system.update(3500);
  assert.equal(solved.solved, true);
  assert.deepEqual(solved.activeSlots, ["player-1", "player-2"]);
  assert.ok(changes.some((state) => state.solved));
});

test("leaving a plate resets the shared hold timer", () => {
  const { system } = setup();
  activate(system, "player-1", "p1-1", 1000);
  activate(system, "player-2", "p2-1", 1000);
  assert.equal(system.update(2000).solved, false);
  assert.equal(system.deactivate("player-1", { nowMs: 2001 }).ok, true);
  activate(system, "player-1", "p1-2", 2500);
  assert.equal(system.update(3999).solved, false);
  assert.equal(system.update(4000).solved, true);
});

test("disconnect clears that player's plate and cancels charging", () => {
  const { system } = setup();
  activate(system, "player-1", "p1-1");
  activate(system, "player-2", "p2-1");
  assert.equal(system.disconnect("player-2"), true);
  assert.deepEqual(system.snapshot().activeSlots, ["player-1"]);
  assert.equal(system.snapshot().chargingSince, null);
  assert.equal(system.update(9000).solved, false);
});

test("host validates proximity, duplicate commands and authority", () => {
  const { system } = setup();
  assert.equal(activate(system, "player-1", "p1-1", 1000, false).reason, "out_of_range");
  assert.equal(activate(system, "player-1", "p1-1").ok, true);
  assert.equal(activate(system, "player-1", "p1-1").reason, "duplicate_command");
  const guest = createCoopPuzzleSystem({ role: "guest" });
  assert.equal(activate(guest, "player-1", "guest-1").reason, "host_authority_required");
});

test("snapshot restores charging progress and rejects invalid state", () => {
  const { system } = setup();
  activate(system, "player-1", "p1-1", 1000);
  activate(system, "player-2", "p2-1", 2000);
  const restored = createCoopPuzzleSystem();
  assert.equal(restored.restore(system.snapshot()), true);
  assert.equal(restored.update(3499).solved, false);
  assert.equal(restored.update(3500).solved, true);
  assert.equal(restored.restore({ ...restored.snapshot(), activeSlots: ["player-1", "player-1"] }), false);
  assert.equal(COOP_PUZZLE_CONFIG.holdDurationMs, 1500);
});

test("solved puzzle is persistent and cannot be reset by leaving or disconnect", () => {
  const { system } = setup();
  activate(system, "player-1", "p1-1", 1000);
  activate(system, "player-2", "p2-1", 1000);
  assert.equal(system.update(2500).solved, true);
  assert.equal(system.deactivate("player-1").reason, "not_active");
  assert.equal(system.disconnect("player-2"), false);
  assert.equal(system.snapshot().solved, true);
});


test("guest applies monotonic authoritative snapshots but cannot author state", () => {
  const guest = createCoopPuzzleSystem({ role: "guest" });
  const host = createCoopPuzzleSystem();
  activate(host, "player-1", "host-1", 1000);
  const snapshot = host.snapshot();
  assert.equal(guest.applySnapshot(snapshot), true);
  assert.deepEqual(guest.snapshot(), snapshot);
  assert.equal(guest.applySnapshot(snapshot), true);
  assert.equal(guest.applySnapshot({ ...snapshot, revision: 0 }), false);
  assert.equal(guest.activate("player-2", { commandId: "guest-1", inRange: true }).reason, "host_authority_required");
});


test("LUMEN relay is independent, has a longer simultaneous hold and rejects gate snapshots",()=>{
 const gate=createCoopPuzzleSystem();const relay=createCoopPuzzleSystem({config:COOP_RELAY_CONFIG});
 activate(gate,"player-1","gate-1");activate(gate,"player-2","gate-2");
 activate(relay,"player-1","relay-1");activate(relay,"player-2","relay-2");
 assert.equal(gate.update(2500).solved,true);
 assert.equal(relay.update(2500).solved,false);
 assert.equal(relay.restore(gate.snapshot()),false);
 assert.equal(relay.update(3399).solved,false);
 assert.equal(relay.update(3400).solved,true);
});
