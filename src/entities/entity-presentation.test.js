import test from "node:test";
import assert from "node:assert/strict";
import { updateEntityAnimation } from "./entity-presentation.js";

function makeRig() {
  const pivot = () => ({ rotation: { x: 0, y: 0, z: 0 } });
  return {
    position: { y: 0 },
    rotation: { y: 0 },
    visible: false,
    userData: {
      animationRig: {
        head: pivot(),
        arms: [{ pivot: pivot(), side: -1 }, { pivot: pivot(), side: 1 }],
        legs: [{ pivot: pivot(), side: -1 }, { pivot: pivot(), side: 1 }],
      },
    },
  };
}

test("stalking animation drives opposing arm and leg motion", () => {
  const entity = makeRig();
  updateEntityAnimation(entity, { elapsed: 0.5, phase: "stalking" });
  const { arms, legs } = entity.userData.animationRig;
  assert.notEqual(arms[0].pivot.rotation.x, arms[1].pivot.rotation.x);
  assert.notEqual(legs[0].pivot.rotation.x, legs[1].pivot.rotation.x);
  assert.ok(Number.isFinite(entity.position.y));
});

test("chasing animation uses a stronger, faster gait than stalking", () => {
  const stalking = makeRig();
  const chasing = makeRig();
  updateEntityAnimation(stalking, { elapsed: 0.5, phase: "stalking" });
  updateEntityAnimation(chasing, { elapsed: 0.5, phase: "chasing" });
  assert.notEqual(chasing.userData.animationRig.legs[0].pivot.rotation.x, stalking.userData.animationRig.legs[0].pivot.rotation.x);
  assert.ok(Number.isFinite(chasing.position.y));
});

test("watching animation stays subtle and does not advance entity yaw cumulatively", () => {
  const entity = makeRig();
  updateEntityAnimation(entity, { elapsed: 2, swayTime: 3, phase: "watching" });
  const firstYaw = entity.rotation.y;
  updateEntityAnimation(entity, { elapsed: 2, swayTime: 3, phase: "watching" });
  assert.equal(entity.rotation.y, firstYaw);
  assert.ok(Math.abs(entity.userData.animationRig.head.rotation.y) <= 0.045);
});

test("attack animation raises the arms without changing visibility", () => {
  const entity = makeRig();
  updateEntityAnimation(entity, { elapsed: 0.4, phase: "attacking" });
  assert.ok(entity.userData.animationRig.arms.every(({ pivot }) => pivot.rotation.x < -0.48));
  assert.equal(entity.visible, false);
});

test("every procedural animation phase preserves gameplay-owned visibility", () => {
  for (const phase of ["watching", "stalking", "chasing", "attacking", "idle"]) {
    for (const visible of [false, true]) {
      const entity = makeRig();
      entity.visible = visible;
      updateEntityAnimation(entity, { phase, elapsed: 0.8, swayTime: 1.2 });
      assert.equal(entity.visible, visible, phase);
    }
  }
});

test("watching preserves world heading and strikes follow attack progress",()=>{
  const entity=makeRig();
  entity.rotation.y=1.75;
  updateEntityAnimation(entity,{elapsed:1,phase:"watching"});
  assert.equal(entity.rotation.y,1.75);
  const pose=strength=>{
    updateEntityAnimation(entity,{elapsed:1,phase:"attacking",strength});
    return entity.userData.animationRig.arms[0].pivot.rotation.x;
  };
  assert.ok(pose(1)<pose(.5)&&pose(.5)<pose(0));
});
