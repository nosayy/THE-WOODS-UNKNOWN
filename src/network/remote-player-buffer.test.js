import test from "node:test";
import assert from "node:assert/strict";
import { createRemotePlayerBuffer } from "./remote-player-buffer.js";
import { createNetworkMessage, validateNetworkMessage, NETWORK_PROTOCOL_VERSION } from "./network-protocol.js";

const sessionId = "0123456789abcdef0123456789abcdef";
const senderId = "peer-guest-123456";
function snapshot(tick, x, yaw = 0, velocity = [1, 0, 0]) {
  return { tick, position: [x, 1.68, 0], rotation: [yaw, 0], velocity,
    grounded: true, moving: true, sprinting: false };
}
test("protocol v8 accepts bounded player snapshots and rejects malformed state", () => {
  const message = createNetworkMessage({ type: "player_snapshot", sessionId, senderId, sequence: 0,
    payload: snapshot(1, 2) });
  assert.equal(NETWORK_PROTOCOL_VERSION, 8);
  assert.equal(validateNetworkMessage(message).ok, true);
  assert.equal(validateNetworkMessage({ ...message, payload: { ...message.payload, position: [Infinity, 0, 0] } }).ok, false);
  assert.equal(validateNetworkMessage({ ...message, payload: { ...message.payload, velocity: [99, 0, 0] } }).ok, false);
  assert.equal(validateNetworkMessage({ ...message, payload: { ...message.payload, unexpected: true } }).ok, false);
});
test("remote snapshots interpolate position and shortest yaw path", () => {
  const buffer = createRemotePlayerBuffer({ interpolationDelayMs: 0 });
  assert.equal(buffer.push(snapshot(1, 0, 3.1), 1000), true);
  assert.equal(buffer.push(snapshot(2, 10, -3.1), 1100), true);
  const state = buffer.sample(1050);
  assert.ok(Math.abs(state.position[0] - 5) < 0.001);
  assert.ok(Math.abs(Math.abs(state.rotation[0]) - Math.PI) < 0.05);
});
test("remote snapshot buffer rejects stale ticks and caps extrapolation", () => {
  const buffer = createRemotePlayerBuffer({ interpolationDelayMs: 0, maxExtrapolationMs: 100 });
  assert.equal(buffer.push(snapshot(2, 0), 1000), true);
  assert.equal(buffer.push(snapshot(1, 5), 1010), false);
  assert.equal(buffer.sample(1200).position[0], 0.1);
  assert.equal(buffer.sample(2600), null);
});
test("remote snapshot buffer prunes history and can reset on disconnect", () => {
  const buffer = createRemotePlayerBuffer({ interpolationDelayMs: 0, maxSnapshots: 2 });
  assert.equal(buffer.push(snapshot(1, 1), 1000), true);
  assert.equal(buffer.push(snapshot(2, 2), 1010), true);
  assert.equal(buffer.push(snapshot(3, 3), 1020), true);
  assert.deepEqual(buffer.getSnapshot(), { count: 2, latestTick: 3 });
  buffer.reset();
  assert.equal(buffer.sample(1030), null);
});

test("host interaction checks use the latest accepted transform rather than delayed visual interpolation",()=>{
  const b=createRemotePlayerBuffer({interpolationDelayMs:100,staleAfterMs:1500});
  const snapshot=(tick,x)=>({tick,position:[x,1.68,0],rotation:[0,0],velocity:[0,0,0],grounded:true,moving:false,sprinting:false});
  assert.ok(b.push(snapshot(1,0),1000));
  assert.ok(b.push(snapshot(2,10),1100));
  assert.equal(b.sample(1100).position[0],0);
  assert.equal(b.latest(1100).position[0],10);
  assert.equal(b.latest(2700),null);
});

test("remote stance and flashlight survive protocol and buffer, legacy snapshots default safely",()=>{
  const state={...snapshot(1,2),crouching:true,flashlightOn:false};
  const message=createNetworkMessage({type:"player_snapshot",sessionId,senderId,sequence:0,payload:state});
  assert.equal(validateNetworkMessage(message).ok,true);
  const buffer=createRemotePlayerBuffer({interpolationDelayMs:0});
  assert.ok(buffer.push(state,1000));
  assert.equal(buffer.sample(1000).crouching,true);
  assert.equal(buffer.sample(1000).flashlightOn,false);
  assert.ok(buffer.push(snapshot(2,3),1100));
  assert.equal(buffer.sample(1100).crouching,false);
  assert.equal(buffer.sample(1100).flashlightOn,true);
  assert.equal(validateNetworkMessage({...message,payload:{...state,crouching:"yes"}}).ok,false);
});
