import test from "node:test";
import assert from "node:assert/strict";
import { createCoopPuzzleSystem, COOP_PUZZLE_CONFIG } from "./coop-puzzle-system.js";
import { createNetworkMessage, validateNetworkMessage } from "./network-protocol.js";

const metadata = {
  sessionId: "0123456789abcdef0123456789abcdef",
  senderId: "peer-host-123456",
  sequence: 0,
};

test("guest activation request is validated by host and authoritative state is synchronized", () => {
  const host = createCoopPuzzleSystem({ role: "host" });
  const guest = createCoopPuzzleSystem({ role: "guest" });
  const request = createNetworkMessage({
    ...metadata, type: "puzzle_request",
    payload: { action: "activate", puzzleId: COOP_PUZZLE_CONFIG.puzzleId, commandId: "player-2-puzzle-1" },
  });
  assert.equal(validateNetworkMessage(request).ok, true);
  const accepted = host.activate("player-2", { commandId: request.payload.commandId, inRange: true, nowMs: 1000 });
  assert.equal(accepted.ok, true);
  const stateMessage = createNetworkMessage({
    ...metadata, type: "puzzle_state", sequence: 1, payload: host.snapshot(),
  });
  assert.equal(validateNetworkMessage(stateMessage).ok, true);
  assert.equal(guest.applySnapshot(stateMessage.payload), true);
  assert.deepEqual(guest.snapshot().activeSlots, ["player-2"]);
});

test("host rejects guest activation outside the plate range and disconnect resets the shared timer", () => {
  const host = createCoopPuzzleSystem({ role: "host" });
  assert.equal(host.activate("player-2", {
    commandId: "player-2-puzzle-1", inRange: false, nowMs: 1000,
  }).reason, "out_of_range");
  assert.equal(host.activate("player-1", {
    commandId: "player-1-puzzle-1", inRange: true, nowMs: 1000,
  }).ok, true);
  assert.equal(host.activate("player-2", {
    commandId: "player-2-puzzle-2", inRange: true, nowMs: 2000,
  }).ok, true);
  assert.equal(host.disconnect("player-2"), true);
  assert.deepEqual(host.snapshot().activeSlots, ["player-1"]);
  assert.equal(host.snapshot().chargingSince, null);
});
