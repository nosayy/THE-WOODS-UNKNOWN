import test from "node:test";
import assert from "node:assert/strict";
import { createNetworkSession } from "./network-session.js";
import { createNetworkMessage, NETWORK_PROTOCOL_VERSION } from "./network-protocol.js";

class FakeConnection {
  constructor() { this.open = true; this.handlers = new Map(); this.sent = []; this.dataChannel = { bufferedAmount: 0 }; }
  on(event, handler) { const list = this.handlers.get(event) ?? []; list.push(handler); this.handlers.set(event, list); }
  send(message) { this.sent.push(message); }
  close() { this.open = false; for (const fn of this.handlers.get("close") ?? []) fn(); }
  receive(message) { for (const fn of this.handlers.get("data") ?? []) fn(message); }
}

function createPair(role = "host", remoteSlot = role === "host" ? "player-2" : "player-1",remoteName="Tester") {
  const connection = new FakeConnection();
  const states = [];
  const session = createNetworkSession({
    sessionId: "0123456789abcdef0123456789abcdef",
    localPeerId: role === "host" ? "peer-host-123456" : "peer-guest-123456",
    remotePeerId: role === "host" ? "peer-guest-123456" : "peer-host-123456",
    role,
    setIntervalFn: () => 1,
    clearIntervalFn: () => {},
    onStatus: (snapshot) => states.push(snapshot),
  });
  session.attach(connection);
  const remoteRole = role === "host" ? "guest" : "host";
  connection.receive(createNetworkMessage({
    type: "hello",
    sessionId: "0123456789abcdef0123456789abcdef",
    senderId: role === "host" ? "peer-guest-123456" : "peer-host-123456",
    sequence: 0,
    payload: { role: remoteRole, playerSlot: remoteSlot, displayName: remoteName },
  }));
  return { connection, session, states };
}

test("protocol v7 assigns complementary player slots in the handshake", () => {
  const { connection, session, states } = createPair("host");
  assert.equal(NETWORK_PROTOCOL_VERSION, 7);
  assert.equal(connection.sent[0].type, "hello");
  assert.equal(connection.sent[0].payload.playerSlot, "player-1");
  assert.equal(connection.sent[1].type, "hello_ack");
  connection.receive(createNetworkMessage({
    type: "hello_ack",
    sessionId: "0123456789abcdef0123456789abcdef",
    senderId: "peer-guest-123456",
    sequence: 1,
    payload: { accepted: true },
  }));
  assert.equal(session.getSnapshot().state, "connected");
  assert.equal(session.getSnapshot().localPlayerSlot, "player-1");
  assert.equal(session.getSnapshot().remotePlayerSlot, "player-2");
  assert.ok(states.some((state) => state.state === "connected"));
});

test("guest receives player slot two and validates the host slot", () => {
  const { connection, session } = createPair("guest");
  assert.equal(connection.sent[0].payload.playerSlot, "player-2");
  connection.receive(createNetworkMessage({
    type: "hello_ack",
    sessionId: "0123456789abcdef0123456789abcdef",
    senderId: "peer-host-123456",
    sequence: 1,
    payload: { accepted: true },
  }));
  assert.equal(session.getSnapshot().localPlayerSlot, "player-2");
  assert.equal(session.getSnapshot().remotePlayerSlot, "player-1");
  session.close();
});

test("rejects a peer that claims an occupied player slot", () => {
  const { connection, session } = createPair("host", "player-1");
  assert.equal(session.getSnapshot().state, "closed");
  assert.ok(connection.sent.some((message) => message.type === "hello_ack" && message.payload.accepted === false));
});

test("a dropped data channel can attach a fresh channel with a reset sequence generation", () => {
  const { connection, session, states } = createPair("host");
  connection.receive(createNetworkMessage({
    type: "hello_ack",
    sessionId: "0123456789abcdef0123456789abcdef",
    senderId: "peer-guest-123456",
    sequence: 1,
    payload: { accepted: true },
  }));
  assert.equal(session.getSnapshot().state, "connected");
  connection.close();
  assert.equal(session.getSnapshot().state, "disconnected");

  const replacement = new FakeConnection();
  session.attach(replacement);
  assert.equal(session.getSnapshot().generation, 2);
  assert.equal(replacement.sent[0].type, "hello");
  assert.equal(replacement.sent[0].sequence, 0);

  connection.receive(createNetworkMessage({
    type: "leave",
    sessionId: "0123456789abcdef0123456789abcdef",
    senderId: "peer-guest-123456",
    sequence: 2,
    payload: { reason: "stale_channel" },
  }));
  assert.equal(session.getSnapshot().state, "connecting");

  replacement.receive(createNetworkMessage({
    type: "hello",
    sessionId: "0123456789abcdef0123456789abcdef",
    senderId: "peer-guest-123456",
    sequence: 0,
    payload: { role: "guest", playerSlot: "player-2" },
  }));
  replacement.receive(createNetworkMessage({
    type: "hello_ack",
    sessionId: "0123456789abcdef0123456789abcdef",
    senderId: "peer-guest-123456",
    sequence: 1,
    payload: { accepted: true },
  }));
  assert.equal(session.getSnapshot().state, "connected");
  assert.equal(session.getSnapshot().generation, 2);
  assert.ok(states.some((state) => state.state === "disconnected"));
});

test("validated player snapshots are delivered to the gameplay callback", () => {
  const received = [];
  const connection = new FakeConnection();
  const session = createNetworkSession({
    sessionId: "0123456789abcdef0123456789abcdef",
    localPeerId: "peer-host-123456",
    remotePeerId: "peer-guest-123456",
    role: "host",
    setIntervalFn: () => 1,
    clearIntervalFn: () => {},
    onMessage: (message) => received.push(message),
  });
  session.attach(connection);
  connection.receive(createNetworkMessage({
    type: "hello",
    sessionId: "0123456789abcdef0123456789abcdef",
    senderId: "peer-guest-123456",
    sequence: 0,
    payload: { role: "guest", playerSlot: "player-2" },
  }));
  connection.receive(createNetworkMessage({
    type: "hello_ack",
    sessionId: "0123456789abcdef0123456789abcdef",
    senderId: "peer-guest-123456",
    sequence: 1,
    payload: { accepted: true },
  }));
  const payload = {
    tick: 4, position: [2, 1.68, 3], rotation: [0.2, 0.1], velocity: [1, 0, 0],
    grounded: true, moving: true, sprinting: false,
  };
  connection.receive(createNetworkMessage({
    type: "player_snapshot",
    sessionId: "0123456789abcdef0123456789abcdef",
    senderId: "peer-guest-123456",
    sequence: 2,
    payload,
  }));
  assert.equal(received.length, 1);
  assert.equal(received[0].type, "player_snapshot");
  assert.deepEqual(received[0].payload, payload);
  session.close();
});


test("hello marker negotiates optional support without changing protocol or old handshake",()=>{
 const old=createPair("host");assert.equal(old.session.getSnapshot().supportsNewPresentation,false);
 const fresh=createPair("host","player-2","Hosť [TWU8]");
 assert.equal(fresh.session.getSnapshot().supportsNewPresentation,true);
 assert.equal(fresh.session.getSnapshot().protocolVersion,7);
 fresh.connection.close();assert.equal(fresh.session.getSnapshot().supportsNewPresentation,false);
});
