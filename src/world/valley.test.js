import test from "node:test";
import assert from "node:assert/strict";
import { bridges, blocked, wet, sites, floorAt, inTimberBuilding, villageOffsets } from "./valley.js";
import { createGridNavigator } from "../entities/entity-navigation.js";
import { MAP_WATER_BODIES, MAP_LANDMARKS } from "./map-layout.js";
import { pixelToWorld } from "./map-projection.js";

test("both bridge decks connect opposite dry banks for player and entity", () => {
  const nav = createGridNavigator({ worldLimit: 540, isBlocked: blocked });
  for (const { x, z, angle } of bridges) {
    const dx = Math.sin(angle),
      dz = -Math.cos(angle);
    assert.ok(wet(x, z));
    assert.ok(blocked(x + dz * 4, z - dx * 4));
    for (const dir of [-1, 1]) assert.ok(!wet(x + dir * 14 * dx, z + dir * 14 * dz));
    assert.ok(nav.hasClearPath(x - 14 * dx, z - 14 * dz, x + 14 * dx, z + 14 * dz));
  }
});

test("lakes, bounds and all outdoor approaches have consistent traversal", () => {
  for (const { id } of MAP_WATER_BODIES) {
    const p = MAP_LANDMARKS.find((l) => l.id === id).anchor;
    const { x, z } = pixelToWorld(p.x, p.y);
    assert.ok(blocked(x, z));
  }
  assert.ok(blocked(536, 0) && blocked(0, 321));
  for (const { x, z, id } of sites) {
    const approach = z + (id === "watchtower" ? 4.1 : 1);
    assert.ok(!blocked(x, approach), id);
    assert.equal(floorAt(x, approach), 0, id);
  }
});

import { createInteractionSystem } from "../core/interaction-system.js";
import { registerPassages } from "./passages.js";
import { terrain } from "./valley.js";

test("both ends of campaign passages honour gate, power and destination collision", () => {
  const interactionSystem = createInteractionSystem(),
    markers = [];
  let gateOpen = false,
    powerRestored = false,
    occupied = false,
    arrived;
  registerPassages({
    sites,
    interactionSystem,
    isBlocked: () => occupied,
    marker: (x, z) => markers.push({ x, z }),
    move: (x, z) => (arrived = { x, z }),
    cave: { getSnapshot: () => ({ gateOpen }) },
    bunker: { getSnapshot: () => ({ powerRestored }) },
  });
  assert.equal(markers.length, 6);
  for (const [i, p] of markers.entries()) {
    interactionSystem.update(p);
    assert.equal(interactionSystem.interact(), i < 2);
  }
  gateOpen = powerRestored = true;
  for (const [i, p] of markers.entries()) {
    interactionSystem.update(p);
    occupied = true;
    assert.equal(interactionSystem.interact(), false);
    occupied = false;
    assert.ok(interactionSystem.interact());
    assert.deepEqual(arrived, markers[i ^ 1]);
  }
});

test("outer chunk vertices and normal samples remain finite", () => {
  for (const x of [-577, -576, 0, 576, 577])
    for (const z of [-385, -384, 0, 384, 385]) assert.ok(Number.isFinite(terrain(x, z)));
});

import { UNDERGROUND_Z } from "./valley.js";
test("subsurface rooms have a separate, bounded zero-height floor", () => {
  for (const x of [-16, -42, -72]) {
    assert.equal(blocked(x, UNDERGROUND_Z - 34.2), false);
    assert.equal(floorAt(x, UNDERGROUND_Z - 34.2), 0);
    for (const z of [-39, -29]) assert.ok(blocked(x, UNDERGROUND_Z + z));
  }
  for (const x of [-79, -13]) assert.ok(blocked(x, UNDERGROUND_Z - 34.2));
});

import { DECK_Y, onDeck, registerLadder } from "./lookout.js";
test("lookout deck supports movement up to the rails and has a safe ladder exit", () => {
  const tower = sites.find((p) => p.kind === "watchtower");
  const player = { x: tower.x, z: tower.z + 4.1 };
  const interactionSystem = createInteractionSystem();
  let obstructed = false;
  registerLadder({
    tower,
    player,
    interactionSystem,
    isBlocked: () => obstructed,
    move: (x, z) => Object.assign(player, { x, z }),
  });
  interactionSystem.update(player);
  assert.ok(interactionSystem.interact());
  assert.equal(floorAt(player.x, player.z), DECK_Y);
  for (const sign of [-1, 1]) {
    assert.ok(onDeck(tower, tower.x + 2.4 * sign, tower.z));
    assert.ok(!onDeck(tower, tower.x, tower.z + 2.6 * sign));
  }
  interactionSystem.update(player);
  obstructed = true;
  assert.equal(interactionSystem.interact(), false);
  obstructed = false;
  assert.ok(interactionSystem.interact());
  assert.equal(floorAt(player.x, player.z), 0);
});

test("wooden floors cover the village and huts but exclude the approaches", () => {
  for (const {x, z, kind, id} of sites) {
    assert.equal(inTimberBuilding(x,z), kind === "settlement" || kind === "hut");
    if (id === "valley-outpost") {
      for (const [dx,dz] of villageOffsets) assert.ok(inTimberBuilding(x+dx,z+dz));
      assert.ok(!inTimberBuilding(x,z+3));
    }
  }
});

test('ladder and campaign passages refuse occupied arrival and allow it after the obstruction leaves',()=>{
 const tower=sites.find(p=>p.kind==='watchtower'),player={x:tower.x,z:tower.z+2.1},system=createInteractionSystem();let occupied=true;
 registerLadder({tower,player,interactionSystem:system,isBlocked:()=>false,isOccupied:()=>occupied,move:(x,z)=>Object.assign(player,{x,z})});
 let target=system.update(player);assert.equal(target.getPrompt().disabled,true);assert.equal(system.interact(),false);assert.ok(onDeck(tower,player.x,player.z));
 occupied=false;assert.equal(target.getPrompt().disabled,false);assert.ok(system.interact());assert.ok(!onDeck(tower,player.x,player.z));
 const portalSystem=createInteractionSystem(),markers=[];let moved=0;occupied=true;
 registerPassages({sites,interactionSystem:portalSystem,isBlocked:()=>false,isOccupied:()=>occupied,move:()=>moved++,marker:(x,z)=>markers.push({x,z}),cave:{getSnapshot:()=>({gateOpen:true})},bunker:{getSnapshot:()=>({powerRestored:true})}});
 target=portalSystem.update(markers[0]);assert.equal(target.getPrompt().disabled,true);assert.equal(portalSystem.interact(),false);assert.equal(moved,0);
 occupied=false;assert.equal(target.getPrompt().disabled,false);assert.ok(portalSystem.interact());assert.equal(moved,1);
});
