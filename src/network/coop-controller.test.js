import test from "node:test";
import assert from "node:assert/strict";
import { createCoopController } from "./coop-controller.js";
import { createInvitation, parseInvitation } from "./invite-code.js";
import { NETWORK_CONTROL_CHANNEL, NETWORK_REALTIME_CHANNEL } from "./network-peerjs.js";
import { createNetworkMessage } from "./network-protocol.js";

class FakeConnection {
  constructor(peer, label = NETWORK_CONTROL_CHANNEL, metadata = {}) {
    this.peer = peer;
    this.label = label;
    this.metadata = metadata;
    this.open = false;
    this.handlers = new Map();
    this.sent = [];
    this.closed = false;
  }
  on(event, handler) { const list = this.handlers.get(event) ?? []; list.push(handler); this.handlers.set(event, list); return this; }
  off(event, handler) { this.handlers.set(event, (this.handlers.get(event) ?? []).filter((item) => item !== handler)); }
  emit(event, value) { for (const handler of this.handlers.get(event) ?? []) handler(value); }
  send(message) { this.sent.push(message); }
  close() { this.closed = true; this.open = false; this.emit("close"); }
  openNow() { this.open = true; this.emit("open"); }
}

class FakePeer {
  static instances = [];
  constructor(id, options = {}) {
    this.options = options;
    this.id = "peer-local-123456";
    this.open = false;
    this.handlers = new Map();
    this.connections = [];
    this.destroyed = false;
    FakePeer.instances.push(this);
    queueMicrotask(() => { this.open = true; this.emit("open", this.id); });
  }
  on(event, handler) { const list = this.handlers.get(event) ?? []; list.push(handler); this.handlers.set(event, list); return this; }
  off(event, handler) { this.handlers.set(event, (this.handlers.get(event) ?? []).filter((item) => item !== handler)); }
  emit(event, value) { for (const handler of this.handlers.get(event) ?? []) handler(value); }
  connect(remotePeerId, options) {
    const connection = new FakeConnection(remotePeerId, options.label, options.metadata);
    connection.options = options;
    this.connections.push(connection);
    return connection;
  }
  destroy() { this.destroyed = true; }
}

function createHarness() {
  const events = [];
  const controller = createCoopController({
    Peer: FakePeer,
    onStatus: (status) => events.push(status),
    onError: (error) => events.push({ state: "error", ...error }),
    onRealtimeMessage: (message) => events.push({ state: "realtime-message", message }),
    setTimeoutFn: () => 1,
    clearTimeoutFn: () => {},
  });
  return { controller, events };
}

test("host creates a local invite and rejects invalid or additional guests", async () => {
  FakePeer.instances = [];
  const { controller, events } = createHarness();
  const result = await controller.host();
  assert.equal(result.ok, true);
  assert.equal(result.localPlayerSlot, "player-1");
  const parsed = parseInvitation(result.code);
  assert.equal(parsed.hostPeerId, "peer-local-123456");
  const peer = FakePeer.instances[0];

  const wrong = new FakeConnection("peer-guest-123456", NETWORK_CONTROL_CHANNEL, {
    version: 1, sessionId: parsed.sessionId, token: "wrong-token",
  });
  peer.emit("connection", wrong);
  assert.equal(wrong.closed, true);

  const guest = new FakeConnection("peer-guest-123456", NETWORK_CONTROL_CHANNEL, {
    version: 1, sessionId: parsed.sessionId, token: parsed.token,
  });
  peer.emit("connection", guest);
  assert.equal(guest.closed, false);
  guest.openNow();
  assert.equal(guest.sent[0].type, "hello");
  assert.equal(guest.sent[0].payload.playerSlot, "player-1");

  const second = new FakeConnection("peer-other-123456", NETWORK_CONTROL_CHANNEL, {
    version: 1, sessionId: parsed.sessionId, token: parsed.token,
  });
  peer.emit("connection", second);
  assert.equal(second.closed, true);
  assert.ok(events.some((event) => event.state === "connecting"));
  await controller.cancel();
  assert.equal(peer.destroyed, true);
});

test("guest connects directly to the host and sends invitation proof in metadata", async () => {
  FakePeer.instances = [];
  const hostInvite = createInvitation({ hostPeerId: "peer-host-123456" });
  const { controller } = createHarness();
  const result = await controller.join({ code: hostInvite.code });
  assert.equal(result.ok, true);
  assert.equal(result.localPlayerSlot, "player-2");
  const peer = FakePeer.instances[0];
  const connection = peer.connections[0];
  assert.equal(connection.peer, "peer-host-123456");
  assert.equal(connection.label, NETWORK_CONTROL_CHANNEL);
  assert.equal(connection.metadata.version, 1);
  assert.equal(connection.metadata.sessionId, hostInvite.sessionId);
  assert.equal(connection.metadata.token, hostInvite.token);
  connection.openNow();
  assert.equal(connection.sent[0].payload.playerSlot, "player-2");
  await controller.cancel();
  assert.equal(peer.destroyed, true);
});

test("invalid invitation is rejected before creating a PeerJS peer", async () => {
  FakePeer.instances = [];
  const { controller } = createHarness();
  const result = await controller.join({ code: "INVALID" });
  assert.equal(result.ok, false);
  assert.equal(result.error, "invalid_invite_format");
  assert.equal(FakePeer.instances.length, 0);
});

test("host accepts the same admitted guest again after the original data channel drops", async () => {
  FakePeer.instances = [];
  const { controller } = createHarness();
  const result = await controller.host();
  const parsed = parseInvitation(result.code);
  const peer = FakePeer.instances[0];
  const metadata = { version: 1, sessionId: parsed.sessionId, token: parsed.token };
  const first = new FakeConnection("peer-guest-123456", NETWORK_CONTROL_CHANNEL, metadata);
  peer.emit("connection", first);
  first.close();
  assert.equal(controller.getSnapshot().session.state, "disconnected");

  const replacement = new FakeConnection("peer-guest-123456", NETWORK_CONTROL_CHANNEL, metadata);
  peer.emit("connection", replacement);
  assert.equal(replacement.closed, false);
  assert.equal(controller.getSnapshot().session.state, "connecting");
  assert.equal(controller.getSnapshot().session.generation, 2);

  const impostor = new FakeConnection("peer-impostor-123456", NETWORK_CONTROL_CHANNEL, metadata);
  peer.emit("connection", impostor);
  assert.equal(impostor.closed, true);
  await controller.cancel();
});

test("guest retries with the same invitation after a data-channel drop", async () => {
  FakePeer.instances = [];
  const intervals = new Map();
  let nextTimer = 1;
  const hostInvite = createInvitation({ hostPeerId: "peer-host-123456" });
  const events = [];
  const controller = createCoopController({
    Peer: FakePeer,
    onStatus: (status) => events.push(status),
    onError: (error) => events.push({ state: "error", ...error }),
    setTimeoutFn: () => nextTimer++,
    clearTimeoutFn: () => {},
    setIntervalFn: (callback, delay) => {
      const id = nextTimer++;
      intervals.set(id, { callback, delay });
      return id;
    },
    clearIntervalFn: (id) => intervals.delete(id),
  });
  const result = await controller.join({ code: hostInvite.code });
  assert.equal(result.ok, true);
  const peer = FakePeer.instances[0];
  const first = peer.connections[0];
  first.close();
  assert.equal(controller.getSnapshot().session.state, "connecting");
  assert.equal(controller.getSnapshot().session.generation, 2);
  const retry = [...intervals.values()].find((timer) => timer.delay === 2000);
  assert.ok(retry);
  retry.callback();
  assert.equal(peer.connections.length, 2);
  const second = peer.connections[1];
  assert.equal(second.peer, "peer-host-123456");
  assert.equal(second.metadata.sessionId, hostInvite.sessionId);
  assert.equal(second.metadata.token, hostInvite.token);
  assert.equal(controller.getSnapshot().session.generation, 2);
  second.close();
  await controller.cancel();
  assert.equal(peer.destroyed, true);
  assert.equal(intervals.size, 0);
});

test("a data connection that never opens is closed and enters the reconnect grace period", async () => {
  FakePeer.instances = [];
  const timers = [];
  const controller = createCoopController({
    Peer: FakePeer,
    onStatus: () => {},
    onError: () => {},
    setTimeoutFn: (callback, delay) => {
      const timer = { callback, delay, cleared: false };
      timers.push(timer);
      return timer;
    },
    clearTimeoutFn: (timer) => { if (timer) timer.cleared = true; },
    setIntervalFn: () => 1,
    clearIntervalFn: () => {},
  });
  const result = await controller.host();
  const parsed = parseInvitation(result.code);
  const peer = FakePeer.instances[0];
  const pending = new FakeConnection("peer-guest-123456", NETWORK_CONTROL_CHANNEL, {
    version: 1, sessionId: parsed.sessionId, token: parsed.token,
  });
  peer.emit("connection", pending);
  const timeout = timers.find((timer) => timer.delay === 20_000);
  assert.ok(timeout);
  timeout.callback();
  assert.equal(pending.closed, true);
  assert.equal(controller.getSnapshot().session.state, "disconnected");
  await controller.cancel();
});

test("host authenticates the realtime channel and rejects another peer", async () => {
  FakePeer.instances = [];
  const { controller, events } = createHarness();
  const result = await controller.host();
  const invite = parseInvitation(result.code);
  const peer = FakePeer.instances[0];
  const metadata = { version: 1, sessionId: invite.sessionId, token: invite.token };
  const control = new FakeConnection("peer-guest-123456", NETWORK_CONTROL_CHANNEL, metadata);
  peer.emit("connection", control);
  const realtime = new FakeConnection("peer-guest-123456", NETWORK_REALTIME_CHANNEL, metadata);
  peer.emit("connection", realtime);
  assert.equal(realtime.closed, false);
  const impostor = new FakeConnection("peer-impostor-123456", NETWORK_REALTIME_CHANNEL, metadata);
  peer.emit("connection", impostor);
  assert.equal(impostor.closed, true);
  realtime.emit("data", createNetworkMessage({
    type: "entity_snapshot", sessionId: invite.sessionId, senderId: "peer-guest-123456", sequence: 0,
    payload: { tick: 1, position: [1, 0, 2], rotation: [0.2], visible: true, state: "chasing", alertLevel: 0.82, phase: "stalking" },
  }));
  assert.ok(events.some((event) => event.state === "realtime-message" && event.message.type === "entity_snapshot"));
  await controller.cancel();
  assert.equal(realtime.closed, true);
});

test("guest opens an unordered realtime channel after the reliable control handshake", async () => {
  FakePeer.instances = [];
  const hostInvite = createInvitation({ hostPeerId: "peer-host-123456" });
  const { controller } = createHarness();
  const result = await controller.join({ code: hostInvite.code });
  assert.equal(result.ok, true);
  const peer = FakePeer.instances[0];
  const control = peer.connections[0];
  control.openNow();
  control.emit("data", createNetworkMessage({
    type: "hello", sessionId: hostInvite.sessionId, senderId: "peer-host-123456", sequence: 0,
    payload: { role: "host", playerSlot: "player-1", displayName: "Hostiteľ" },
  }));
  control.emit("data", createNetworkMessage({
    type: "hello_ack", sessionId: hostInvite.sessionId, senderId: "peer-host-123456", sequence: 1,
    payload: { accepted: true },
  }));
  const realtime = peer.connections.find((connection) => connection.label === NETWORK_REALTIME_CHANNEL);
  assert.ok(realtime);
  assert.equal(realtime.options.reliable, false);
  realtime.openNow();
  assert.equal(controller.sendRealtime("player_snapshot", {
    tick: 1, position: [1, 1.68, 2], rotation: [0, 0], velocity: [0, 0, 0],
    grounded: true, moving: false, sprinting: false,
  }), true);
  assert.equal(realtime.sent[0].type, "player_snapshot");
  await controller.cancel();
});


test("controller applies configured ICE servers to every PeerJS peer", async () => {
  FakePeer.instances = [];
  const iceServers = [{ urls: "turn:relay.example:443", username: "test-user", credential: "test-password" }];
  const controller = createCoopController({
    Peer: FakePeer,
    peerOptions: { config: { iceServers } },
    onStatus: () => {},
    onError: () => {},
  });
  const result = await controller.host();
  assert.equal(result.ok, true);
  assert.deepEqual(FakePeer.instances[0].options.config.iceServers, iceServers);
  await controller.cancel();
});

test('unopened WebRTC channel timeout transitions even when close never emits an event',async()=>{
 const events=[],timers=new Map();let seq=0;
 const controller=createCoopController({Peer:FakePeer,onStatus:s=>events.push(s),
  setTimeoutFn:(fn,delay)=>{const id=++seq;timers.set(id,{fn,delay});return id;},
  clearTimeoutFn:id=>timers.delete(id),setIntervalFn:()=>1,clearIntervalFn:()=>{}});
 const host=await controller.host(),invite=parseInvitation(host.code);
 const p=FakePeer.instances.at(-1),connection=new FakeConnection('peer-guest-timeout',NETWORK_CONTROL_CHANNEL,
  {version:1,sessionId:invite.sessionId,token:invite.token});
 connection.close=()=>{connection.closed=true;}; // reproduces unopened PeerJS behavior
 p.emit('connection',connection);
 const deadline=[...timers.values()].find(t=>t.delay===20000);
 assert.ok(deadline);
 deadline.fn();
 assert.equal(controller.getSnapshot().session.state,'disconnected');
 assert.ok(events.some(e=>e.state==='reconnecting'&&e.reason==='connection_timeout'));
 assert.ok(connection.closed);
 await controller.cancel();
});

test("v8 peers without presentation capability receive only legacy predator fields; capable peers receive tactical support",async()=>{
 for(const marker of [false,true]){
  const invite=createInvitation({hostPeerId:"peer-host-123456"}),{controller}=createHarness();
  const result=await controller.join({code:invite.code});assert.equal(result.ok,true);
  const peer=FakePeer.instances.at(-1),control=peer.connections[0];control.openNow();
  control.emit("data",createNetworkMessage({type:"hello",sessionId:invite.sessionId,senderId:"peer-host-123456",sequence:0,
    payload:{role:"host",playerSlot:"player-1",displayName:marker?"Hostiteľ [TWU8]":"Hostiteľ"}}));
  control.emit("data",createNetworkMessage({type:"hello_ack",sessionId:invite.sessionId,senderId:"peer-host-123456",sequence:1,payload:{accepted:true}}));
  const realtime=peer.connections.find(connection=>connection.label===NETWORK_REALTIME_CHANNEL);realtime.openNow();
  assert.equal(controller.sendRealtime("entity_snapshot",{tick:1,position:[0,0,9],rotation:[0],visible:true,state:"attacking",alertLevel:.9,phase:"attacking",visualPhase:"attacking",attackClip:"Pounce",attackTime:1.2,voiceCue:"growl",voiceCueSeq:3}),true);
  assert.equal(Object.hasOwn(realtime.sent.at(-1).payload,"attackClip"),marker);
  assert.equal(Object.hasOwn(realtime.sent.at(-1).payload,"voiceCue"),marker);
  assert.equal(controller.send("radio_request",{id:"player-2-radio-test",code:"ready"}),marker);
  await controller.cancel();
 }
});


function lifecycleHarness(){
 const intervals=new Map(),timeouts=new Map(),events=[];let counter=0;
 const controller=createCoopController({Peer:FakePeer,onStatus:e=>events.push(e),
  setIntervalFn:(fn,delay)=>(intervals.set(++counter,{fn,delay}),counter),clearIntervalFn:id=>intervals.delete(id),
  setTimeoutFn:(fn,delay)=>(timeouts.set(++counter,{fn,delay}),counter),clearTimeoutFn:id=>timeouts.delete(id)});
 return {controller,events,intervals,timeouts};
}
async function connectedGuest(h){
 const invite=createInvitation({hostPeerId:"peer-host-123456"});assert.ok((await h.controller.join({code:invite.code})).ok);
 const peer=FakePeer.instances.at(-1),control=peer.connections[0];control.openNow();
 const incoming=(type,payload,sequence)=>createNetworkMessage({type,payload,sequence,sessionId:invite.sessionId,senderId:"peer-host-123456"});
 control.emit("data",incoming("hello",{role:"host",playerSlot:"player-1"},0));control.emit("data",incoming("hello_ack",{accepted:true},1));
 const realtime=peer.connections.find(c=>c.label===NETWORK_REALTIME_CHANNEL);realtime.openNow();
 return {peer,control,realtime,incoming};
}

test("terminal peer destruction retires realtime transport and all timers",async()=>{
 const h=lifecycleHarness(),{peer,control,realtime}=await connectedGuest(h);
 const oldOpen=peer.handlers.get("open")[0],oldDisconnected=peer.handlers.get("disconnected")[0];
 peer.destroyed=true;peer.emit("close");
 assert.ok(control.closed);assert.ok(realtime.closed);assert.equal(h.intervals.size,0);assert.equal(h.timeouts.size,0);
 assert.equal(h.controller.getSnapshot().session,null);assert.equal(h.controller.getSnapshot().invitation,null);
 const eventCount=h.events.length;oldOpen();oldDisconnected();realtime.emit("close");
 assert.equal(h.events.length,eventCount);assert.equal(h.intervals.size,0);assert.equal(h.timeouts.size,0);
 await h.controller.cancel();
});

test("a remote leave is terminal and destroys the peer rather than leaving a retry loop",async()=>{
 const h=lifecycleHarness(),{peer,control,realtime,incoming}=await connectedGuest(h);
 control.emit("data",incoming("leave",{reason:"guest_left"},2));
 assert.ok(peer.destroyed);assert.ok(control.closed);assert.ok(realtime.closed);assert.equal(h.intervals.size,0);assert.equal(h.timeouts.size,0);
 assert.equal(h.controller.getSnapshot().session,null);assert.equal(h.controller.getSnapshot().invitation,null);
 assert.equal(h.events.at(-1).state,"disconnected");assert.equal(h.events.at(-1).reason,"guest_left");
});

test("cancelled peer setup cannot overwrite or destroy a newer lobby",async()=>{
 const h=lifecycleHarness();
 const first=h.controller.host();const oldPeer=FakePeer.instances.at(-1);
 const second=h.controller.join({code:createInvitation({hostPeerId:"peer-host-123456"}).code});
 const replacement=FakePeer.instances.at(-1);
 assert.notEqual(oldPeer,replacement);
 assert.equal((await first).ok,false);assert.equal((await second).ok,true);
 assert.ok(oldPeer.destroyed);assert.equal(replacement.destroyed,false);
 oldPeer.emit("open",oldPeer.id);oldPeer.emit("disconnected");oldPeer.emit("error",new Error("late event"));
 assert.equal(h.controller.getSnapshot().role,"guest");assert.equal(h.controller.getSnapshot().session.state,"connecting");
 await h.controller.cancel();assert.equal(h.timeouts.size,0);assert.equal(h.intervals.size,0);
});

test("control reconnection closes stale realtime and old callbacks cannot touch replacement",async()=>{
 const h=lifecycleHarness(),{peer,control,realtime,incoming}=await connectedGuest(h);
 const staleOpen=realtime.handlers.get("open")[0],staleClose=realtime.handlers.get("close")[0];
 control.close();assert.ok(realtime.closed);assert.equal(h.controller.getSnapshot().session.generation,2);
 const replacement=peer.connections.filter(c=>c.label===NETWORK_CONTROL_CHANNEL).at(-1);
 replacement.openNow();replacement.emit("data",incoming("hello",{role:"host",playerSlot:"player-1"},0));replacement.emit("data",incoming("hello_ack",{accepted:true},1));
 const fresh=peer.connections.filter(c=>c.label===NETWORK_REALTIME_CHANNEL).at(-1);
 assert.notEqual(fresh,realtime);fresh.openNow();staleOpen();staleClose();
 assert.equal(h.controller.getSnapshot().session.state,"connected");assert.equal(fresh.closed,false);
 assert.equal(h.intervals.size,1); // only the healthy control heartbeat
 assert.equal(h.timeouts.size,0);
 await h.controller.cancel();assert.ok(fresh.closed);assert.equal(h.timeouts.size,0);assert.equal(h.intervals.size,0);
});

test("silent realtime opens time out without retaining a channel or stale deadline",async()=>{
 const h=lifecycleHarness();const invite=createInvitation({hostPeerId:"peer-host-123456"});
 await h.controller.join({code:invite.code});const peer=FakePeer.instances.at(-1),control=peer.connections[0];control.openNow();
 const incoming=(type,payload,sequence)=>createNetworkMessage({type,payload,sequence,sessionId:invite.sessionId,senderId:"peer-host-123456"});
 control.emit("data",incoming("hello",{role:"host",playerSlot:"player-1"},0));control.emit("data",incoming("hello_ack",{accepted:true},1));
 const first=peer.connections.filter(c=>c.label===NETWORK_REALTIME_CHANNEL).at(-1),oldDeadline=[...h.timeouts.values()].find(t=>t.delay===20000).fn;
 oldDeadline();assert.ok(first.closed);
 const second=peer.connections.filter(c=>c.label===NETWORK_REALTIME_CHANNEL).at(-1);assert.notEqual(first,second);
 oldDeadline();assert.equal(second.closed,false);second.openNow();assert.equal(h.timeouts.size,0);assert.equal(h.intervals.size,1);
 await h.controller.cancel();assert.equal(h.intervals.size,0);
});
