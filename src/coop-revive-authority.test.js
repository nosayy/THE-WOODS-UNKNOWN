import test from "node:test";
import assert from "node:assert/strict";
import { createCoopReviveAuthority } from "./coop-revive-authority.js";

function setup() {
  let now = 1000;
  const states = [];
  const rejected = [];
  const authority = createCoopReviveAuthority({
    now: () => now,
    onState: (snapshot, event) => states.push({ snapshot, event }),
    onReject: (slot, reason) => rejected.push({ slot, reason }),
  });
  return { authority, states, rejected, setNow: (value) => { now = value; } };
}

test("host authority accepts a nearby stationary revive request and completes it", () => {
  const { authority, states, setNow } = setup();
  authority.updatePlayer("player-1", [0, 0]);
  authority.updatePlayer("player-2", [1, 0]);
  assert.equal(authority.applyDamage("player-1", 100, 1000).ok, true);
  assert.equal(authority.handleRequest("player-2", { action: "begin", targetSlot: "player-1" }, 2000).ok, true);
  setNow(7000);
  const result = authority.update();
  assert.equal(result.players[0].status, "active");
  assert.equal(result.players[0].health, 35);
  assert.ok(states.some(({ event }) => event.type === "revived"));
});

test("host authority rejects distant, moving and spoofed revive requests", () => {
  const { authority, rejected } = setup();
  authority.updatePlayer("player-1", [0, 0]);
  authority.updatePlayer("player-2", [5, 0]);
  authority.applyDamage("player-1", 100, 1000);
  assert.equal(authority.handleRequest("player-2", { action: "begin", targetSlot: "player-1" }, 2000).reason, "out_of_range");
  authority.updatePlayer("player-2", [1, 0], true);
  assert.equal(authority.handleRequest("player-2", { action: "begin", targetSlot: "player-1" }, 2000).reason, "reviver_moving");
  assert.equal(authority.handleRequest("player-2", { action: "begin", targetSlot: "player-2" }, 2000).reason, "invalid_request");
  assert.equal(rejected.length, 2);
});

test("revive is interrupted when a player moves away and non-host cannot mutate state", () => {
  const { authority } = setup();
  authority.updatePlayer("player-1", [0, 0]);
  authority.updatePlayer("player-2", [1, 0]);
  authority.applyDamage("player-1", 100, 1000);
  authority.handleRequest("player-2", { action: "begin", targetSlot: "player-1" }, 2000);
  authority.updatePlayer("player-2", [4, 0]);
  assert.equal(authority.update(2500).reason, "revive_interrupted");
  const guest = createCoopReviveAuthority({ role: "guest" });
  assert.equal(guest.applyDamage("player-1", 10).reason, "not_authority");
  assert.equal(guest.handleRequest("player-2", { action: "begin", targetSlot: "player-1" }).reason, "not_authority");
});

test("only the active reviver can cancel their revive action", () => {
  const { authority } = setup();
  authority.updatePlayer("player-1", [0, 0]);
  authority.updatePlayer("player-2", [1, 0]);
  authority.applyDamage("player-1", 100, 1000);
  authority.handleRequest("player-2", { action: "begin", targetSlot: "player-1" }, 2000);
  assert.equal(authority.handleRequest("player-1", { action: "cancel", targetSlot: "player-2" }, 2500).reason, "not_revive_owner");
  assert.ok(authority.snapshot().revive);
  assert.equal(authority.handleRequest("player-2", { action: "cancel", targetSlot: "player-1" }, 2500).ok, true);
  assert.equal(authority.snapshot().revive, null);
});

test("both downed players expire to dead without allowing a revive", () => {
  const { authority } = setup();
  authority.updatePlayer("player-1", [0, 0]);
  authority.updatePlayer("player-2", [1, 0]);
  authority.applyDamage("player-1", 100, 1000);
  authority.applyDamage("player-2", 100, 1000);
  const state = authority.update(61001);
  assert.equal(state.players.every((player) => player.status === "dead"), true);
  assert.equal(state.revive, null);
});


test("restored revive waits for player positions after reconnect instead of cancelling", () => {
  const { authority } = setup();
  authority.updatePlayer("player-1", [0, 0]);
  authority.updatePlayer("player-2", [1, 0]);
  authority.applyDamage("player-1", 100, 1000);
  authority.handleRequest("player-2", { action: "begin", targetSlot: "player-1" }, 2000);
  const saved = authority.snapshot();

  const reconnected = createCoopReviveAuthority();
  assert.equal(reconnected.restore(saved), true);
  assert.equal(reconnected.update(3000).revive?.reviverSlot, "player-2");

  reconnected.updatePlayer("player-1", [0, 0]);
  reconnected.updatePlayer("player-2", [1, 0]);
  const completed = reconnected.update(7000);
  assert.equal(completed.players[0].status, "active");
  assert.equal(completed.players[0].health, 35);
  assert.equal(completed.revive, null);
});

test("restored revive still cancels when known positions show players separated", () => {
  const { authority } = setup();
  authority.updatePlayer("player-1", [0, 0]);
  authority.updatePlayer("player-2", [1, 0]);
  authority.applyDamage("player-1", 100, 1000);
  authority.handleRequest("player-2", { action: "begin", targetSlot: "player-1" }, 2000);

  const reconnected = createCoopReviveAuthority();
  assert.equal(reconnected.restore(authority.snapshot()), true);
  reconnected.updatePlayer("player-1", [0, 0]);
  reconnected.updatePlayer("player-2", [4, 0]);
  assert.equal(reconnected.update(3000).reason, "revive_interrupted");
  assert.equal(reconnected.snapshot().revive, null);
});
