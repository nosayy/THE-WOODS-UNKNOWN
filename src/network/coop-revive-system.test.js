import test from "node:test";
import assert from "node:assert/strict";
import { createCoopReviveSystem } from "./coop-revive-system.js";

function harness() {
  let time = 1_000;
  const events = [];
  const system = createCoopReviveSystem({ now: () => time, onChange: (_snapshot, event) => events.push(event) });
  return { system, events, setTime: (value) => { time = value; } };
}

test("lethal damage downs a player and starts a bounded bleedout timer", () => {
  const { system, events } = harness();
  const result = system.damage("player-2", 100);
  assert.equal(result.ok, true);
  assert.equal(result.players[1].status, "downed");
  assert.equal(result.players[1].bleedoutAt, 61_000);
  assert.equal(events.at(-1).type, "downed");
});

test("an active teammate can revive a downed player after the revive duration", () => {
  const { system, setTime } = harness();
  system.damage("player-2", 100);
  assert.equal(system.beginRevive("player-1", "player-2").ok, true);
  setTime(5_999);
  assert.equal(system.completeRevive().reason, "revive_incomplete");
  setTime(6_000);
  const result = system.completeRevive();
  assert.equal(result.ok, true);
  assert.equal(result.playerSlot, "player-2");
  assert.equal(result.health, 35);
  assert.equal(result.players[1].status, "active");
});

test("revive rejects self-revive, active targets and unavailable revivers", () => {
  const { system } = harness();
  assert.equal(system.beginRevive("player-1", "player-1").reason, "invalid_players");
  assert.equal(system.beginRevive("player-1", "player-2").reason, "target_not_downed");
  system.damage("player-1", 100);
  system.damage("player-2", 100);
  assert.equal(system.beginRevive("player-1", "player-2").reason, "reviver_unavailable");
});

test("bleedout ends the rescue window and cancels an active revive", () => {
  const { system, setTime } = harness();
  system.damage("player-2", 100);
  system.beginRevive("player-1", "player-2");
  setTime(61_000);
  assert.equal(system.expire(), true);
  assert.equal(system.snapshot().players[1].status, "dead");
  assert.equal(system.snapshot().revive, null);
  assert.equal(system.completeRevive().reason, "no_revive_in_progress");
});

test("revive can be cancelled and a valid state can be restored", () => {
  const { system } = harness();
  system.damage("player-2", 100);
  system.beginRevive("player-1", "player-2");
  assert.equal(system.cancelRevive("reviver_moved"), true);
  assert.equal(system.snapshot().revive, null);
  const state = system.snapshot();
  const fresh = createCoopReviveSystem();
  assert.equal(fresh.restore(state), true);
  assert.equal(fresh.snapshot().players[1].status, "downed");
  assert.equal(fresh.restore({ players: [] }), false);
});


test("revive update cancels when reviver moves or either player leaves range", () => {
  const system = createCoopReviveSystem({ now: () => 0 });
  system.damage("player-1", 100, 1000);
  system.beginRevive("player-2", "player-1", 2000);
  assert.equal(system.update(2500, { reviverMoving: true }).reason, "revive_interrupted");
  assert.equal(system.snapshot().revive, null);
  system.beginRevive("player-2", "player-1", 3000);
  assert.equal(system.update(3500, { reviverDistance: 3, targetDistance: 0 }).reason, "revive_interrupted");
});

test("revive update completes after five seconds while players remain still and close", () => {
  const system = createCoopReviveSystem({ now: () => 0 });
  system.damage("player-1", 100, 1000);
  system.beginRevive("player-2", "player-1", 2000);
  const result = system.update(7000, { reviverDistance: 1.2, targetDistance: 1.2 });
  assert.equal(result.ok, true);
  assert.equal(result.players[0].status, "active");
  assert.equal(result.players[0].health, 35);
});


test("authoritative revive request rejects moving or distant revivers", () => {
  const system = createCoopReviveSystem({ now: () => 0 });
  system.damage("player-1", 100, 1000);
  assert.equal(system.requestRevive({
    requesterSlot: "player-2", targetSlot: "player-1", distance: 3,
  }, 2000).reason, "out_of_range");
  assert.equal(system.requestRevive({
    requesterSlot: "player-2", targetSlot: "player-1", distance: 1, requesterMoving: true,
  }, 2000).reason, "reviver_moving");
  assert.equal(system.requestRevive({
    requesterSlot: "player-2", targetSlot: "player-1", distance: 1,
  }, 2000).ok, true);
});

test("authoritative revive request cannot revive an active or dead target", () => {
  const system = createCoopReviveSystem({ now: () => 0, bleedoutMs: 1000 });
  assert.equal(system.requestRevive({
    requesterSlot: "player-2", targetSlot: "player-1", distance: 1,
  }, 100).reason, "target_not_downed");
  system.damage("player-1", 100, 200);
  assert.equal(system.requestRevive({
    requesterSlot: "player-2", targetSlot: "player-1", distance: 1,
  }, 1201).reason, "target_not_downed");
});

test("expired bleedout produces a network-valid dead player state", () => {
  const system = createCoopReviveSystem({ bleedoutMs: 1000 });
  system.damage("player-1", 100, 100);
  system.expire(1100);
  const player = system.snapshot().players.find((entry) => entry.slot === "player-1");
  assert.deepEqual(
    { status: player.status, health: player.health, downedAt: player.downedAt, bleedoutAt: player.bleedoutAt },
    { status: "dead", health: 0, downedAt: null, bleedoutAt: null },
  );
});

test("restore preserves a valid in-progress revive and rejects inconsistent revive data", () => {
  const system = createCoopReviveSystem();
  const snapshot = {
    players: [
      { slot: "player-1", health: 0, status: "downed", downedAt: 1000, bleedoutAt: 61000 },
      { slot: "player-2", health: 100, status: "active", downedAt: null, bleedoutAt: null },
    ],
    revive: { reviverSlot: "player-2", targetSlot: "player-1", startedAt: 2000, completesAt: 7000 },
  };
  assert.equal(system.restore(snapshot), true);
  assert.deepEqual(system.snapshot().revive, snapshot.revive);
  assert.equal(system.restore({ ...snapshot, revive: { ...snapshot.revive, reviverSlot: "player-1" } }), false);
  assert.deepEqual(system.snapshot().revive, snapshot.revive);
});
