import test from "node:test";
import assert from "node:assert/strict";
import { createEntityAnimationBridge } from "./entity-animation-bridge.js";

function makeRig(clips = ["Idle", "Walk", "Attack"]) {
  const calls = [];
  let activeName = null;
  return {
    calls,
    get clipNames() { return clips; },
    get activeName() { return activeName; },
    play(name) { calls.push(["play", name]); activeName = name; return true; },
    update(delta) { calls.push(["update", delta]); },
    stop() { calls.push(["stop"]); activeName = null; },
    dispose() { calls.push(["dispose"]); },
  };
}

test("bridge maps gameplay phases to canonical rig clips", () => {
  const entity = {};
  const fallbackCalls = [];
  const rig = makeRig();
  const bridge = createEntityAnimationBridge({
    entity, controller: rig,
    fallback: (_entity, state) => fallbackCalls.push(state),
  });
  assert.equal(bridge.update({ phase: "watching", delta: 0.016 }), "rig");
  assert.equal(bridge.update({ phase: "stalking", delta: 0.016 }), "rig");
  assert.equal(bridge.update({ phase: "attacking", delta: 0.016 }), "rig");
  assert.deepEqual(rig.calls.filter((call) => call[0] === "play").map((call) => call[1]), ["Idle", "Walk", "Attack"]);
  assert.equal(fallbackCalls.length, 0);
});

test("bridge resolves Meshy and Mixamo gerund clip names", () => {
  const rig = makeRig(["Idle", "Walking", "Running", "Attack"]);
  const bridge = createEntityAnimationBridge({ entity: {}, controller: rig, fallback() {} });
  assert.equal(bridge.update({ phase: "watching", delta: 0.016 }), "rig");
  assert.equal(bridge.update({ phase: "stalking", delta: 0.016 }), "rig");
  assert.equal(bridge.update({ phase: "chasing", delta: 0.016 }), "rig");
  assert.equal(bridge.update({ phase: "attacking", delta: 0.016 }), "rig");
  assert.deepEqual(
    rig.calls.filter((call) => call[0] === "play").map((call) => call[1]),
    ["Idle", "Walking", "Running", "Attack"],
  );
});

test("bridge maps the Dead clip to the dead gameplay phase", () => {
  const rig = makeRig(["Idle", "Dead"]);
  const bridge = createEntityAnimationBridge({ entity: {}, controller: rig, fallback() {} });
  assert.equal(bridge.update({ phase: "dead", delta: 0.016 }), "rig");
  assert.deepEqual(
    rig.calls.filter((call) => call[0] === "play").map((call) => call[1]),
    ["Dead"],
  );
});

test("bridge uses procedural fallback when a required clip is missing", () => {
  const fallbackCalls = [];
  const rig = makeRig(["Idle"]);
  const bridge = createEntityAnimationBridge({
    entity: {}, controller: rig,
    fallback: (_entity, state) => fallbackCalls.push(state.phase),
  });
  assert.equal(bridge.update({ phase: "stalking", elapsed: 2 }), "fallback");
  assert.deepEqual(fallbackCalls, ["stalking"]);
});

test("bridge does not restart a clip every frame", () => {
  const rig = makeRig();
  const bridge = createEntityAnimationBridge({ entity: {}, controller: rig, fallback() {} });
  bridge.update({ phase: "stalking", delta: 0.016 });
  bridge.update({ phase: "stalking", delta: 0.016 });
  assert.equal(rig.calls.filter((call) => call[0] === "play").length, 1);
  assert.equal(rig.calls.filter((call) => call[0] === "update").length, 2);
});

test("bridge stops a rig clip before falling back and disposes safely", () => {
  const rig = makeRig(["Idle", "Walk"]);
  const bridge = createEntityAnimationBridge({ entity: {}, controller: rig, fallback() {} });
  bridge.update({ phase: "stalking", delta: 0.016 });
  bridge.update({ phase: "attacking", delta: 0.016 });
  assert.ok(rig.calls.some((call) => call[0] === "stop"));
  bridge.dispose();
  assert.ok(rig.calls.some((call) => call[0] === "dispose"));
});

test("bridge validates required dependencies", () => {
  assert.throws(() => createEntityAnimationBridge({ entity: {} }), TypeError);
});
