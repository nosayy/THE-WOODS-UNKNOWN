import test from "node:test";
import assert from "node:assert/strict";
import { clearSight } from "./sight.js";

test("walls and trunks interrupt sight only between observer and target", () => {
  for (const obstacle of [
    { type: "box", minX: 2, maxX: 3, minZ: -1, maxZ: 1 },
    { type: "circle", x: 2, z: 0, radius: 0.8 },
  ]) {
    assert.equal(clearSight([obstacle], 0.38, 0, 0, 5, 0), false);
    assert.equal(clearSight([obstacle], 0.38, 5, 0, 0, 0), false);
    assert.equal(clearSight([obstacle], 0.38, 0, 2, 5, 2), true);
    assert.equal(clearSight([obstacle], 0.38, 0, 0, 1, 0), true);
  }
});

import { createEntityAttack } from "../entities/entity-attack.js";
test("a closing door cancels contact and a clear strike deals damage once", () => {
  for (const closed of [true, false]) {
    const attack = createEntityAttack();
    attack.start({ entityX: 0, entityZ: 0, targetX: 1.5, targetZ: 0 });
    const door = { type: "box", minX: 0.6, maxX: 0.8, minZ: -1, maxZ: 1 };
    let damage = 0;
    for (let i = 0; i < 60; i++) {
      damage += attack.update(0.05, {
        entityX: 0,
        entityZ: 0,
        playerX: 1.5,
        playerZ: 0,
        lineOfSight: (...args) => clearSight(closed ? [door] : [], 0.38, ...args),
      }).damage;
    }
    assert.equal(damage, closed ? 0 : 35);
  }
});
