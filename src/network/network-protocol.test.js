import test from "node:test";
import assert from "node:assert/strict";
import { createNetworkMessage, NETWORK_PROTOCOL_VERSION, validateNetworkMessage } from "./network-protocol.js";

const metadata = {
  sessionId: "0123456789abcdef0123456789abcdef",
  senderId: "peer-host-123456",
  sequence: 2,
};

test("protocol v8 accepts bounded host-issued damage for player two", () => {
  const message = createNetworkMessage({
    ...metadata,
    type: "player_damage",
    payload: {
      eventId: "entity-hit-17",
      targetSlot: "player-2",
      amount: 35,
      currentHealth: 30,
    },
  });
  assert.equal(NETWORK_PROTOCOL_VERSION, 8);
  assert.equal(validateNetworkMessage(message).ok, true);
});

test("damage messages reject a player-one target and unknown sources", () => {
  const base = {
    protocolVersion: 8,
    type: "player_damage",
    ...metadata,
    sentAt: Date.now(),
    payload: {
      eventId: "entity-hit-18",
      targetSlot: "player-1",
      amount: 35,
      currentHealth: 30,
    },
  };
  assert.equal(validateNetworkMessage(base).ok, false);
  assert.equal(validateNetworkMessage({
    ...base,
    payload: { ...base.payload, targetSlot: "player-2", eventId: "forged-hit-18" },
  }).ok, false);
});

test("damage messages reject invalid amounts, health and event identifiers", () => {
  const base = {
    protocolVersion: 8,
    type: "player_damage",
    ...metadata,
    sentAt: Date.now(),
    payload: {
      eventId: "entity-hit-19",
      targetSlot: "player-2",
      amount: 35,
      currentHealth: 30,
    },
  };
  for (const payload of [
    { ...base.payload, amount: 0 },
    { ...base.payload, amount: 101 },
    { ...base.payload, amount: 35, currentHealth: -1 },
    { ...base.payload, amount: 35, currentHealth: 101 },
    { ...base.payload, amount: 80, currentHealth: 30 },
  ]) {
    assert.equal(validateNetworkMessage({ ...base, payload }).ok, false);
  }
});


test("protocol accepts bounded revive requests and authoritative revive snapshots", () => {
  const request = createNetworkMessage({
    ...metadata, type: "revive_request", payload: { action: "begin", targetSlot: "player-1" },
  });
  assert.equal(validateNetworkMessage(request).ok, true);
  const state = createNetworkMessage({
    ...metadata, type: "revive_state",
    payload: {
      players: [
        { slot: "player-1", health: 0, status: "downed", downedAt: 1000, bleedoutAt: 61000 },
        { slot: "player-2", health: 100, status: "active", downedAt: null, bleedoutAt: null },
      ],
      revive: { reviverSlot: "player-2", targetSlot: "player-1", startedAt: 2000, completesAt: 7000 },
    },
  });
  assert.equal(validateNetworkMessage(state).ok, true);
  assert.equal(validateNetworkMessage({ ...request, payload: { action: "begin", targetSlot: "player-2" } }).ok, true);
});


test("protocol validates bounded cooperative puzzle commands and snapshots", () => {
  const request = createNetworkMessage({
    ...metadata, type: "puzzle_request",
    payload: { action: "activate", puzzleId: "forest-gate-01", commandId: "player-2-1" },
  });
  assert.equal(validateNetworkMessage(request).ok, true);
  const state = createNetworkMessage({
    ...metadata, type: "puzzle_state",
    payload: {
      puzzleId: "forest-gate-01", revision: 2,
      activeSlots: ["player-1", "player-2"],
      chargingSince: 2000, solved: false, solvedAt: null,
    },
  });
  assert.equal(validateNetworkMessage(state).ok, true);
  assert.equal(validateNetworkMessage({
    ...request, payload: { ...request.payload, puzzleId: "other-puzzle" },
  }).ok, false);
  assert.equal(validateNetworkMessage({
    ...state, payload: { ...state.payload, activeSlots: ["player-1", "player-1"] },
  }).ok, false);
});


test("protocol v8 validates area unlock events and bounded area snapshots", () => {
  const base = { ...metadata, type: "world_event", payload: {
    eventId: "1-player-2-1", revision: 1, kind: "area_unlocked",
    targetId: "deep-woods", actorSlot: "player-2",
  }};
  const event = createNetworkMessage(base);
  assert.equal(validateNetworkMessage(event).ok, true);
  const snapshot = createNetworkMessage({
    ...metadata, type: "world_snapshot", payload: {
      revision: 1, collectedPickups: [], doors: {}, unlockedAreas: ["forest-trail", "deep-woods"],
      mainQuestStage: "find_notebook", sideQuestProgress: 0, entityState: "dormant",profile:{difficulty:"survival",seed:0},
    },
  });
  assert.equal(validateNetworkMessage(snapshot).ok, true);
  assert.equal(validateNetworkMessage({
    ...snapshot, payload: { ...snapshot.payload, unlockedAreas: ["bad area"] },
  }).ok, false);
});

test("support protocol accepts only bounded transfer and fixed radio payloads",()=>{
 const id="player-2-supply-123";
 for(const [type,payload] of [
  ["supply_request",{id,itemId:"flashlight-battery"}],
  ["supply_prepare",{id,itemId:"first-aid-kit",donor:"player-2"}],
  ["supply_ready",{id,accepted:true,slots:[{itemId:"first-aid-kit",quantity:1},...Array(7).fill(null)],reason:"ready"}],
  ["supply_result",{id,itemId:"first-aid-kit",donor:"player-2",committed:true,reason:"ready"}],
  ["supply_ack",{id}],["radio_request",{id:"player-2-radio-2",code:"distract"}],
  ["radio_event",{id:"player-2-radio-2",slot:"player-2",code:"distract",position:[1,1.7,-10]}],
 ])assert.equal(validateNetworkMessage(createNetworkMessage({...metadata,type,payload})).ok,true,type);
 for(const [type,payload] of [
  ["supply_request",{id,itemId:"first-aid-kit",quantity:100}],
  ["supply_request",{id,itemId:"unlimited-loot"}],
  ["supply_ready",{id,accepted:true,slots:[{itemId:"first-aid-kit",quantity:99},...Array(7).fill(null)],reason:"ready"}],
  ["supply_result",{id,itemId:"first-aid-kit",donor:"player-3",committed:true,reason:"ready"}],
  ["radio_request",{id,code:"custom free-form text"}],
  ["radio_request",{id,code:["ready"]}],
  ["radio_event",{id,slot:"player-2",code:"hide",position:[1,1,10001]}],
 ])assert.throws(()=>createNetworkMessage({...metadata,type,payload}),TypeError,type);
});


test("optional predator presentation sync is bounded and backward compatible",()=>{
 const base={tick:1,position:[0,0,9],rotation:[0],visible:true,state:"attacking",alertLevel:.9,phase:"attacking"};
 for(const extra of [{},{visualPhase:"attacking",attackClip:"Pounce",attackTime:1.2,voiceCue:"growl",voiceCueSeq:3},{visualPhase:"turn-right"}])
   assert.equal(validateNetworkMessage(createNetworkMessage({...metadata,type:"entity_snapshot",payload:{...base,...extra}})).ok,true);
 for(const extra of [{visualPhase:"unknown"},{attackClip:"Idle"},{attackTime:-1},{attackTime:4},{attackTime:NaN},{voiceCue:"unknown"},{voiceCueSeq:-1},{voiceCueSeq:1.2}])
   assert.throws(()=>createNetworkMessage({...metadata,type:"entity_snapshot",payload:{...base,...extra}}),TypeError);
});

test('entity snapshot carries bounded optional predator presentation while accepting legacy snapshots',()=>{
 const payload={tick:12,position:[1,0,2],rotation:[0],visible:true,state:'attacking',alertLevel:1,phase:'attacking'};
 const base={...metadata,type:'entity_snapshot',payload};
 assert.ok(validateNetworkMessage(createNetworkMessage(base)).ok);
 const current={...payload,visualPhase:'attacking',attackClip:'Pounce',attackTime:1,voiceCue:'mimic',voiceCueSeq:3};
 assert.ok(validateNetworkMessage(createNetworkMessage({...base,payload:current})).ok);
 for(const field of [{visualPhase:'bad'},{attackClip:'Death'},{attackTime:10},{voiceCue:'bogus'},{voiceCueSeq:-1},{voiceCueSeq:3.1},{evil:1}]){
  assert.equal(validateNetworkMessage({...createNetworkMessage(base),payload:{...current,...field}}).ok,false);
 }
});
