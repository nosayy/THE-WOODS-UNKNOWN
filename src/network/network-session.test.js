import test from "node:test";
import assert from "node:assert/strict";
import { createNetworkSession } from "./network-session.js";
import { createNetworkMessage, NETWORK_PROTOCOL_VERSION } from "./network-protocol.js";

class FakeConnection {
  constructor() { this.open = true; this.handlers = new Map(); this.sent = []; this.dataChannel = { bufferedAmount: 0 }; this.closeCalls = 0; }
  on(event, handler) { const list = this.handlers.get(event) ?? []; list.push(handler); this.handlers.set(event, list); }
  off(event, handler) { this.handlers.set(event, (this.handlers.get(event) ?? []).filter((item) => item !== handler)); }
  send(message) { this.sent.push(message); }
  close() { this.closeCalls++; this.open = false; for (const fn of this.handlers.get("close") ?? []) fn(); }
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

test("protocol v8 assigns complementary player slots in the handshake", () => {
  const { connection, session, states } = createPair("host");
  assert.equal(NETWORK_PROTOCOL_VERSION, 8);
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
 assert.equal(fresh.session.getSnapshot().protocolVersion,8);
 fresh.connection.close();assert.equal(fresh.session.getSnapshot().supportsNewPresentation,false);
});


test("five heartbeat timeouts retire each old control channel and detach its callbacks", () => {
  const sessionId="0123456789abcdef0123456789abcdef", remotePeerId="peer-guest-123456";
  let time=1000, sequence=0;
  const timers=new Map(), channels=[];
  const session=createNetworkSession({sessionId,localPeerId:"peer-host-123456",remotePeerId,role:"host",now:()=>time,
    heartbeatIntervalMs:500,heartbeatTimeoutMs:1200,handshakeTimeoutMs:1000,
    setIntervalFn:fn=>(timers.set(++sequence,fn),sequence),clearIntervalFn:id=>timers.delete(id)});
  for(let i=0;i<5;i++){
    const c=new FakeConnection();channels.push(c);session.attach(c);
    const incoming=(type,payload,seq)=>createNetworkMessage({type,payload,sequence:seq,sessionId,senderId:remotePeerId,sentAt:time});
    c.receive(incoming("hello",{role:"guest",playerSlot:"player-2"},0));
    c.receive(incoming("hello_ack",{accepted:true},1));
    assert.equal(session.getSnapshot().state,"connected");
    const staleMonitor=[...timers.values()][0], staleMessage=c.handlers.get("data")[0];
    time+=1300;staleMonitor();
    assert.equal(session.getSnapshot().state,"disconnected");
    assert.equal(c.closeCalls,1);assert.equal(c.open,false);assert.equal(timers.size,0);
    assert.equal([...c.handlers.values()].flat().length,0);
    staleMessage(incoming("leave",{reason:"stale"},2));staleMonitor();
    assert.equal(session.getSnapshot().state,"disconnected");
  }
  assert.equal(channels.filter(c=>c.open).length,0);
  assert.equal(session.getSnapshot().generation,5);
});

test("handshake timeout retires an open but silent channel",()=>{
 let time=1000,monitor=null;
 const c=new FakeConnection();const session=createNetworkSession({sessionId:"0123456789abcdef0123456789abcdef",localPeerId:"peer-host-123456",remotePeerId:"peer-guest-123456",role:"host",now:()=>time,
 heartbeatIntervalMs:500,heartbeatTimeoutMs:1200,handshakeTimeoutMs:1000,setIntervalFn:fn=>(monitor=fn,1),clearIntervalFn:()=>{monitor=null;}});
 session.attach(c);time+=1001;monitor();assert.equal(session.getSnapshot().state,"disconnected");assert.equal(c.closeCalls,1);assert.equal(monitor,null);
});

test('v7 control handshake is rejected explicitly instead of silently accepting mismatched run profiles',()=>{
 const {connection,session}=createPair('host');
 const stale=createNetworkMessage({type:'hello_ack',sessionId:'0123456789abcdef0123456789abcdef',senderId:'peer-guest-123456',sequence:1,payload:{accepted:true}});
 connection.receive({...stale,protocolVersion:7});
 assert.equal(session.getSnapshot().state,'closed');
 assert.equal(session.getSnapshot().closeReason,'protocol_mismatch');
});
