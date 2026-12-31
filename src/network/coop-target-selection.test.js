import test from "node:test";
import assert from "node:assert/strict";
import { selectEntityTarget } from "./coop-target-selection.js";

test("selects the nearest visible co-op player", () => {
  const target = selectEntityTarget({
    entityPosition: [0, 0],
    players: [
      { slot: "player-1", position: [2, 0] },
      { slot: "player-2", position: [5, 0] },
    ],
  });
  assert.equal(target.slot, "player-1");
  assert.equal(target.distance, 2);
  assert.equal(target.visible, true);
});

test("visible target takes priority over a closer target behind cover", () => {
  const target = selectEntityTarget({
    entityPosition: [0, 0],
    players: [
      { slot: "player-1", position: [1, 0] },
      { slot: "player-2", position: [4, 0] },
    ],
    lineOfSight: (_x1, _z1, x2) => x2 !== 1,
  });
  assert.equal(target.slot, "player-2");
  assert.equal(target.visible, true);
});

test("keeps the current target inside the hysteresis margin", () => {
  const target = selectEntityTarget({
    entityPosition: [0, 0],
    currentTargetSlot: "player-2",
    switchMargin: 1.5,
    players: [
      { slot: "player-1", position: [3, 0] },
      { slot: "player-2", position: [4, 0] },
    ],
  });
  assert.equal(target.slot, "player-2");
});

test("drops inactive, duplicate, malformed and out-of-range candidates", () => {
  const target = selectEntityTarget({
    entityPosition: [0, 0],
    maxDistance: 8,
    players: [
      { slot: "player-1", position: [1, 0], active: false },
      { slot: "player-2", position: [9, 0] },
      { slot: "player-2", position: [2, 0] },
      { slot: "unknown", position: [0, 0] },
      { slot: "player-1", position: [NaN, 0] },
    ],
  });
  assert.equal(target, null);
});

test("returns null for invalid selector input and breaks ties deterministically", () => {
  assert.equal(selectEntityTarget({ entityPosition: [0], players: [] }), null);
  const target = selectEntityTarget({
    entityPosition: [0, 0],
    players: [
      { slot: "player-2", position: [2, 0] },
      { slot: "player-1", position: [-2, 0] },
    ],
  });
  assert.equal(target.slot, "player-1");
});

test("prefers a target inside the entity's sight cone when both are unobstructed", () => {
  const target = selectEntityTarget({
    entityPosition: [0, 0],
    players: [
      { slot: "player-1", position: [2, 0] },
      { slot: "player-2", position: [0, 5] },
    ],
    isPreferredTarget: (_slot, position) => position[1] > 0,
  });
  assert.equal(target.slot, "player-2");
  assert.equal(target.visible, true);
});

test("prefers the more threatening visible player when distances are close", () => {
  const target = selectEntityTarget({
    entityPosition: [0, 0],
    threatWeight: 3,
    players: [
      { slot: "player-1", position: [4, 0], threat: 0.1 },
      { slot: "player-2", position: [5, 0], threat: 0.9 },
    ],
  });
  assert.equal(target.slot, "player-2");
  assert.equal(target.threat, 0.9);
});

test("current target hysteresis uses threat-adjusted score to prevent rapid switching", () => {
  const target = selectEntityTarget({
    entityPosition: [0, 0],
    currentTargetSlot: "player-2",
    switchMargin: 1.5,
    threatWeight: 2,
    players: [
      { slot: "player-1", position: [2.5, 0], threat: 0.2 },
      { slot: "player-2", position: [4, 0], threat: 0.8 },
    ],
  });
  assert.equal(target.slot, "player-2");
});

test("clamps malformed threat values and rejects invalid threat weights", () => {
  const target = selectEntityTarget({
    entityPosition: [0, 0],
    players: [{ slot: "player-1", position: [2, 0], threat: 4 }],
  });
  assert.equal(target.threat, 1);
  assert.equal(selectEntityTarget({
    entityPosition: [0, 0], players: [], threatWeight: -1,
  }), null);
});

test("a telegraphed attack cannot transfer to another player after target selection",()=>{
  const players=[{slot:"player-1",position:[0,1.3]},{slot:"player-2",position:[0,8]}];
  const base={entityPosition:[0,0],players};
  assert.equal(selectEntityTarget({...base,lockedTargetSlot:"player-2"}).slot,"player-2");
  assert.equal(selectEntityTarget({...base,lockedTargetSlot:"player-2",players:players.slice(0,1)}),null);
  assert.equal(selectEntityTarget({...base,lockedTargetSlot:"player-2",players:[players[0],{...players[1],active:false}]}),null);
});

test('out-of-cone or distant candidates do not invoke expensive geometry raycasts',()=>{
 const rays=[];
 const target=selectEntityTarget({entityPosition:[0,0],players:[
  {slot:'player-1',position:[0,300]},
  {slot:'player-2',position:[0,5]},
 ],isPreferredTarget:(_slot,pos)=>pos[1]<26,lineOfSight:(_x,_z,x,z)=>{rays.push([x,z]);return true;}});
 assert.deepEqual(rays,[[0,5]]);
 assert.equal(target.slot,'player-2');
});
