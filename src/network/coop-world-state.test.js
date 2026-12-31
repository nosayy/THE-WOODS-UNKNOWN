import test from "node:test";
import assert from "node:assert/strict";
import { createCoopWorldState } from "./coop-world-state.js";
import { createNetworkMessage, validateNetworkMessage, NETWORK_PROTOCOL_VERSION } from "./network-protocol.js";
const host = () => createCoopWorldState({ role: "host", localPlayerSlot: "player-1" });
const guest = () => createCoopWorldState({ role: "guest", localPlayerSlot: "player-2" });
test("protocol v8 validates bounded world commands, events and snapshots", () => {
  assert.equal(NETWORK_PROTOCOL_VERSION, 8);
  const base = { sessionId: "0123456789abcdef0123456789abcdef", senderId: "peer-host-123456", sequence: 0 };
  const command = createNetworkMessage({ ...base, type: "world_command",
    payload: { commandId: "player-2-1", kind: "pickup_collected", targetId: "battery-1" } });
  assert.equal(validateNetworkMessage(command).ok, true);
  const event = createNetworkMessage({ ...base, type: "world_event",
    payload: { eventId: "1-player-2-1", revision: 1, kind: "pickup_collected", targetId: "battery-1", actorSlot: "player-2" } });
  assert.equal(validateNetworkMessage(event).ok, true);
  const snapshot = createNetworkMessage({ ...base, type: "world_snapshot",
    payload: { revision: 0, collectedPickups: [], doors: {}, unlockedAreas: [], mainQuestStage: "find_notebook", sideQuestProgress: 0, entityState: "dormant", profile:{difficulty:"survival",seed:0} } });
  assert.equal(validateNetworkMessage(snapshot).ok, true);
  assert.equal(validateNetworkMessage({ ...command, payload: { ...command.payload, extra: true } }).ok, false);
});
test("host commits unique world commands and increments one shared revision", () => {
  const state = host();
  const command = state.createCommand("pickup_collected", "battery-1");
  const result = state.commit(command);
  assert.equal(result.ok, true);
  assert.equal(result.event.revision, 1);
  assert.deepEqual(result.snapshot.collectedPickups, ["battery-1"]);
  assert.equal(state.commit(command).reason, "duplicate_command");
  assert.equal(state.commit(state.createCommand("pickup_collected", "battery-1")).reason, "invalid_transition");
});
test("guest cannot authoritatively commit changes but can apply host events once", () => {
  const authority = host();
  const client = guest();
  const command = client.createCommand("door_state_changed", "cabin-door", true);
  assert.equal(client.commit(command, "player-2").reason, "host_authority_required");
  const accepted = authority.commit(command, "player-2");
  assert.equal(client.applyEvent(accepted.event).ok, true);
  assert.equal(client.applyEvent(accepted.event).reason, "duplicate_event");
  assert.equal(client.getSnapshot().doors["cabin-door"], true);
});
test("world progression enforces ordered quest stages and pickup idempotency", () => {
  const state = host();
  assert.equal(state.commit(state.createCommand("quest_stage_changed", "stalking")).reason, "invalid_transition");
  assert.equal(state.commit(state.createCommand("quest_stage_changed", "follow_tracks")).ok, true);
  assert.equal(state.commit(state.createCommand("quest_progress_changed", "side", 1)).ok, true);
  assert.equal(state.commit(state.createCommand("quest_progress_changed", "side", 3)).reason, "invalid_transition");
});
test("guest rejects revision gaps and recovers from an authoritative snapshot", () => {
  const authority = host();
  const client = guest();
  const first = authority.commit(authority.createCommand("pickup_collected", "battery-1"));
  const second = authority.commit(authority.createCommand("door_state_changed", "cabin-door", true));
  assert.equal(client.applyEvent(second.event).reason, "revision_gap");
  assert.equal(client.restoreSnapshot(second.snapshot), true);
  assert.equal(client.applyEvent(second.event).reason, "duplicate_event");
  assert.deepEqual(client.getSnapshot(), second.snapshot);
  assert.equal(client.applyEvent(first.event).reason, "duplicate_event");
});
test("invalid world snapshots and old revisions are rejected", () => {
  const client = guest();
  assert.equal(client.restoreSnapshot({ revision: 1, collectedPickups: ["bad id"], doors: {}, mainQuestStage: "find_notebook", sideQuestProgress: 0, entityState: "dormant" }), false);
  assert.equal(client.restoreSnapshot({ revision: 0, collectedPickups: [], doors: {}, unlockedAreas: [], mainQuestStage: "find_notebook", sideQuestProgress: 0, entityState: "dormant" }), true);
  assert.equal(client.restoreSnapshot({ revision: 0, collectedPickups: [], doors: {}, unlockedAreas: [], mainQuestStage: "find_notebook", sideQuestProgress: 0, entityState: "dormant" }), true);
});

test("co-op forest gate unlock is a shared world event and survives guest snapshot recovery", () => {
  const authority = host();
  const client = guest();
  const command = authority.createCommand("door_state_changed", "forest-gate-01", true);
  const opened = authority.commit(command, "player-2");
  assert.equal(opened.ok, true);
  assert.equal(opened.event.kind, "door_state_changed");
  assert.equal(opened.event.targetId, "forest-gate-01");
  assert.equal(opened.snapshot.doors["forest-gate-01"], true);
  assert.equal(client.applyEvent(opened.event).ok, true);
  assert.equal(client.getSnapshot().doors["forest-gate-01"], true);

  const reconnectingGuest = guest();
  assert.equal(reconnectingGuest.restoreSnapshot(opened.snapshot), true);
  assert.equal(reconnectingGuest.getSnapshot().doors["forest-gate-01"], true);
});


test("area unlock is authoritative, idempotent and survives guest snapshot recovery", () => {
  const authority = host();
  const client = guest();
  const command = authority.createCommand("area_unlocked", "deep-woods");
  const unlocked = authority.commit(command, "player-2");
  assert.equal(unlocked.ok, true);
  assert.deepEqual(unlocked.snapshot.unlockedAreas, ["deep-woods"]);
  assert.equal(client.applyEvent(unlocked.event).ok, true);
  assert.deepEqual(client.getSnapshot().unlockedAreas, ["deep-woods"]);
  assert.equal(authority.commit(authority.createCommand("area_unlocked", "deep-woods")).reason, "invalid_transition");

  const reconnectingGuest = guest();
  assert.equal(reconnectingGuest.restoreSnapshot(unlocked.snapshot), true);
  assert.deepEqual(reconnectingGuest.getSnapshot().unlockedAreas, ["deep-woods"]);
});

test("radio choice votes, outcome and campaign milestone survive shared snapshot recovery", () => {
  const authority = host();
  const client = guest();
  const ready = authority.createCommand("area_unlocked", "story-cabin-response");
  const readyResult = authority.commit(ready);
  assert.equal(readyResult.ok, true);
  assert.equal(client.applyEvent(readyResult.event).ok, true);

  const firstVote = authority.commit(authority.createCommand("area_unlocked", "story-radio-vote-player-1-answer"));
  assert.equal(firstVote.ok, true);
  assert.equal(client.applyEvent(firstVote.event).ok, true);
  assert.equal(firstVote.snapshot.unlockedAreas.includes("story-radio-decision"), false);

  const secondVote = authority.commit(authority.createCommand("area_unlocked", "story-radio-vote-player-2-answer"));
  assert.equal(secondVote.ok, true);
  assert.equal(client.applyEvent(secondVote.event).ok, true);
  const outcome = authority.commit(authority.createCommand("area_unlocked", "story-radio-outcome-answer"));
  assert.equal(outcome.ok, true);
  assert.equal(client.applyEvent(outcome.event).ok, true);
  const resolved = authority.commit(authority.createCommand("area_unlocked", "story-radio-decision"));
  assert.equal(resolved.ok, true);
  assert.equal(client.applyEvent(resolved.event).ok, true);

  const reconnectingGuest = guest();
  assert.equal(reconnectingGuest.restoreSnapshot(resolved.snapshot), true);
  assert.deepEqual(reconnectingGuest.getSnapshot().unlockedAreas, resolved.snapshot.unlockedAreas);
  assert.equal(reconnectingGuest.getSnapshot().unlockedAreas.includes("story-radio-outcome-answer"), true);
});
test("initial snapshots reject malformed arrays before copying", () => {
  const snapshot = host().getSnapshot();
  assert.throws(() => createCoopWorldState({role:"host",localPlayerSlot:"player-1",initialSnapshot:{...snapshot,collectedPickups:"abc"}}), TypeError);
});
