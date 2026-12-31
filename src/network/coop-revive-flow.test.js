import test from "node:test";
import assert from "node:assert/strict";
import { createCoopReviveAuthority } from "./coop-revive-authority.js";
import { createHealthSystem } from "../player/health-system.js";
import { createNetworkMessage, validateNetworkMessage } from "./network-protocol.js";

const metadata = {
  sessionId: "0123456789abcdef0123456789abcdef",
  senderId: "peer-host-123456",
};
let sequence = 0;

function deliver(type, payload, receiver) {
  const message = createNetworkMessage({
    ...metadata, sequence: sequence++, sentAt: 1000, type, payload,
  });
  const validated = validateNetworkMessage(message);
  assert.equal(validated.ok, true, validated.error);
  receiver(validated.message);
}

test("end-to-end co-op damage, downed state, revive request and recovery", () => {
  let now = 1000;
  const hostHealth = createHealthSystem();
  const guestHealth = createHealthSystem();
  const guestState = { latest: null };
  const hostAuthority = createCoopReviveAuthority({ now: () => now });

  const sendSnapshotToGuest = (snapshot) => {
    deliver("revive_state", snapshot, (message) => {
      guestState.latest = message.payload;
      const guest = message.payload.players.find((player) => player.slot === "player-2");
      guestHealth.restore({ current: guest.health, max: 100 });
    });
  };

  hostAuthority.updatePlayer("player-1", [0, 0]);
  hostAuthority.updatePlayer("player-2", [1, 0]);

  const damage = hostAuthority.applyDamage("player-1", 100, now);
  assert.equal(damage.ok, true);
  hostHealth.restore({ current: damage.players[0].health, max: 100 });
  sendSnapshotToGuest(hostAuthority.snapshot());
  assert.equal(guestState.latest.players[0].status, "downed");
  assert.equal(hostHealth.getSnapshot().current, 0);

  deliver("revive_request", { action: "begin", targetSlot: "player-1" }, (message) => {
    assert.equal(hostAuthority.handleRequest("player-2", message.payload, now).ok, true);
  });
  sendSnapshotToGuest(hostAuthority.snapshot());
  assert.equal(guestState.latest.revive.reviverSlot, "player-2");

  now += 5000;
  const completed = hostAuthority.update(now);
  assert.equal(completed.players[0].status, "active");
  assert.equal(completed.players[0].health, 35);
  hostHealth.restore({ current: completed.players[0].health, max: 100 });
  sendSnapshotToGuest(hostAuthority.snapshot());
  assert.equal(hostHealth.getSnapshot().current, 35);
  assert.equal(guestState.latest.players[0].status, "active");
});

test("host damage to guest is reflected in the guest local health model", () => {
  const guestHealth = createHealthSystem();
  const authority = createCoopReviveAuthority();
  const result = authority.applyDamage("player-2", 40, 1000);
  assert.equal(result.ok, true);
  deliver("revive_state", authority.snapshot(), (message) => {
    const guest = message.payload.players.find((player) => player.slot === "player-2");
    guestHealth.restore({ current: guest.health, max: 100 });
  });
  assert.equal(guestHealth.getSnapshot().current, 60);
  assert.equal(guestHealth.getSnapshot().condition, "injured");
});

test("guest can cancel its active revive and receives the authoritative cancelled state", () => {
  const authority = createCoopReviveAuthority();
  const guestState = { latest: null };
  authority.updatePlayer("player-1", [0, 0]);
  authority.updatePlayer("player-2", [1, 0]);
  assert.equal(authority.applyDamage("player-1", 100, 1000).ok, true);

  deliver("revive_request", { action: "begin", targetSlot: "player-1" }, (message) => {
    assert.equal(authority.handleRequest("player-2", message.payload, 2000).ok, true);
  });
  assert.equal(authority.snapshot().revive?.reviverSlot, "player-2");

  deliver("revive_request", { action: "cancel", targetSlot: "player-1" }, (message) => {
    assert.equal(authority.handleRequest("player-2", message.payload, 2500).ok, true);
  });
  deliver("revive_state", authority.snapshot(), (message) => {
    guestState.latest = message.payload;
  });

  assert.equal(guestState.latest.revive, null);
  assert.equal(guestState.latest.players[0].status, "downed");
});

test("reconnect restores an in-progress revive and completes from the saved timer", () => {
  let now = 1000;
  const originalHost = createCoopReviveAuthority({ now: () => now });
  originalHost.updatePlayer("player-1", [0, 0]);
  originalHost.updatePlayer("player-2", [1, 0]);
  assert.equal(originalHost.applyDamage("player-1", 100, now).ok, true);
  assert.equal(originalHost.handleRequest("player-2", { action: "begin", targetSlot: "player-1" }, 2000).ok, true);

  const reconnectSnapshot = originalHost.snapshot();
  const reconnectedHost = createCoopReviveAuthority({ now: () => now });
  assert.equal(reconnectedHost.restore(reconnectSnapshot), true);
  assert.equal(reconnectedHost.snapshot().revive?.reviverSlot, "player-2");

  const guestState = { latest: null };
  deliver("revive_state", reconnectedHost.snapshot(), (message) => {
    guestState.latest = message.payload;
  });
  assert.equal(guestState.latest.revive?.targetSlot, "player-1");

  now = 7000;
  reconnectedHost.updatePlayer("player-1", [0, 0]);
  reconnectedHost.updatePlayer("player-2", [1, 0]);
  const completed = reconnectedHost.update(now);
  assert.equal(completed.players[0].status, "active");
  assert.equal(completed.players[0].health, 35);
  assert.equal(completed.revive, null);
});
