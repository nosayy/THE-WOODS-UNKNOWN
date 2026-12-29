import test from "node:test";
import assert from "node:assert/strict";
import { createCoopController } from "./coop-controller.js";
import { NETWORK_CONTROL_CHANNEL } from "./network-peerjs.js";

class FakeConnection {
  constructor(peer, label = NETWORK_CONTROL_CHANNEL) {
    this.peer = peer;
    this.label = label;
    this.open = false;
    this.handlers = new Map();
    this.sent = [];
    this.closed = false;
  }
  on(event, handler) {
    const list = this.handlers.get(event) ?? [];
    list.push(handler);
    this.handlers.set(event, list);
    return this;
  }
  off(event, handler) {
    this.handlers.set(event, (this.handlers.get(event) ?? []).filter((item) => item !== handler));
  }
  emit(event, value) {
    for (const handler of this.handlers.get(event) ?? []) handler(value);
  }
  send(message) { this.sent.push(message); }
  close() { this.closed = true; this.open = false; this.emit("close"); }
  openNow() { this.open = true; this.emit("open"); }
}

class FakePeer {
  static instances = [];
  constructor() {
    this.id = "peer-local-123456";
    this.open = false;
    this.handlers = new Map();
    this.connections = [];
    this.destroyed = false;
    FakePeer.instances.push(this);
    queueMicrotask(() => {
      this.open = true;
      this.emit("open", this.id);
    });
  }
  on(event, handler) {
    const list = this.handlers.get(event) ?? [];
    list.push(handler);
    this.handlers.set(event, list);
    return this;
  }
  off(event, handler) {
    this.handlers.set(event, (this.handlers.get(event) ?? []).filter((item) => item !== handler));
  }
  emit(event, value) {
    for (const handler of this.handlers.get(event) ?? []) handler(value);
  }
  connect(remotePeerId, options) {
    const connection = new FakeConnection(remotePeerId, options.label);
    this.connections.push(connection);
    return connection;
  }
  destroy() { this.destroyed = true; }
}

function createHarness(overrides = {}) {
  const events = [];
  const intervals = [];
  const apiCalls = [];
  const api = {
    createInvitation: async (args) => {
      apiCalls.push(["create", args]);
      return { ok: true, code: "ABCDEF-GHJKLM", sessionId: "0123456789abcdef0123456789abcdef", ownerToken: "secret-owner-token", expiresAt: 123456789, ttlSeconds: 600 };
    },
    redeemInvitation: async (args) => {
      apiCalls.push(["redeem", args]);
      return { ok: true, sessionId: "0123456789abcdef0123456789abcdef", hostPeerId: "peer-host-123456", role: "guest" };
    },
    getInvitationStatus: async (args) => {
      apiCalls.push(["status", args]);
      return { ok: true, state: "waiting" };
    },
    revokeInvitation: async (args) => {
      apiCalls.push(["revoke", args]);
      return { ok: true };
    },
    ...overrides.api,
  };
  const controller = createCoopController({
    Peer: FakePeer,
    lobbyApi: api,
    onStatus: (status) => events.push(status),
    onError: (error) => events.push({ state: "error", ...error }),
    setIntervalFn: (callback) => { intervals.push(callback); return intervals.length; },
    clearIntervalFn: () => {},
  });
  return { controller, events, intervals, apiCalls };
}

test("host creates an invite and only accepts the peer that redeemed it", async () => {
  FakePeer.instances = [];
  const { controller, events, intervals, apiCalls } = createHarness({
    api: { getInvitationStatus: async () => ({ ok: true, state: "claimed", guestPeerId: "peer-guest-123456" }) },
  });
  const result = await controller.host();
  assert.equal(result.ok, true);
  assert.equal(result.localPlayerSlot, "player-1");
  assert.equal(result.code, "ABCDEF-GHJKLM");
  assert.equal(intervals.length, 1);

  const peer = FakePeer.instances[0];
  const wrong = new FakeConnection("peer-wrong-123456");
  const guest = new FakeConnection("peer-guest-123456");
  peer.emit("connection", wrong);
  peer.emit("connection", guest);
  assert.equal(wrong.closed, false); // bounded queue waits for server-confirmed guest
  assert.equal(guest.closed, false);

  await intervals[0]();
  assert.equal(wrong.closed, true);
  guest.openNow();
  assert.equal(guest.sent[0].type, "hello");
  assert.equal(guest.sent[0].payload.playerSlot, "player-1");
  assert.ok(events.some((event) => event.state === "connecting"));
  await controller.cancel();
  assert.equal(peer.destroyed, true);
  assert.ok(apiCalls.some(([kind]) => kind === "revoke"));
});

test("guest redeems code and connects to the host in player slot two", async () => {
  FakePeer.instances = [];
  const { controller, events, apiCalls } = createHarness();
  const result = await controller.join({ code: "ABCDEF-GHJKLM" });
  assert.equal(result.ok, true);
  assert.equal(result.localPlayerSlot, "player-2");
  assert.deepEqual(apiCalls[0], ["redeem", { code: "ABCDEF-GHJKLM", guestPeerId: "peer-local-123456" }]);
  const peer = FakePeer.instances[0];
  assert.equal(peer.connections[0].peer, "peer-host-123456");
  assert.equal(peer.connections[0].label, NETWORK_CONTROL_CHANNEL);
  peer.connections[0].openNow();
  assert.equal(peer.connections[0].sent[0].payload.playerSlot, "player-2");
  assert.ok(events.some((event) => event.state === "connecting"));
  await controller.cancel();
  assert.equal(peer.destroyed, true);
});

test("invalid invitation returns a clear failure and destroys the temporary peer", async () => {
  FakePeer.instances = [];
  const { controller } = createHarness({
    api: { redeemInvitation: async () => ({ ok: false, error: "invalid_or_expired_invite" }) },
  });
  const result = await controller.join({ code: "INVALID" });
  assert.equal(result.ok, false);
  assert.equal(result.error, "invalid_or_expired_invite");
  assert.equal(FakePeer.instances[0].destroyed, true);
});
