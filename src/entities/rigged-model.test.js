import test from "node:test";
import assert from "node:assert/strict";
import { createRiggedModelController, loadRiggedAsset } from "./rigged-model.js";

function makeAction(name) {
  return {
    name, calls: [], paused: false,
    reset() { this.calls.push("reset"); return this; },
    play() { this.calls.push("play"); return this; },
    stop() { this.calls.push("stop"); return this; },
    setEffectiveTimeScale(value) { this.calls.push(["timeScale", value]); return this; },
    setEffectiveWeight(value) { this.calls.push(["weight", value]); return this; },
    setLoop(mode, repetitions) { this.calls.push(["loop", mode, repetitions]); return this; },
    crossFadeFrom(previous, duration) { this.calls.push(["crossFade", previous.name, duration]); return this; },
  };
}

function makeController(options = {}) {
  const root = { id: "rig-root" };
  const actions = new Map();
  const updates = [];
  let uncached = null;
  const mixer = {
    clipAction(clip) {
      const action = makeAction(clip.name);
      actions.set(clip.name, action);
      return action;
    },
    update(delta) { updates.push(delta); },
    uncacheRoot(value) { uncached = value; },
  };
  const controller = createRiggedModelController({
    root, mixer, clips: [{ name: "idle" }, { name: "walk" }, { name: "attack" }],
    repeatMode: 2201, onceMode: 2200, ...options,
  });
  return { controller, root, actions, updates, get uncached() { return uncached; } };
}

test("controller registers named clips and cross-fades between actions", () => {
  const { controller, actions } = makeController();
  assert.deepEqual(controller.clipNames, ["idle", "walk", "attack"]);
  assert.equal(controller.play("idle"), true);
  assert.equal(controller.play("walk", { fadeDuration: 0.25, timeScale: 0.8 }), true);
  assert.ok(actions.get("walk").calls.some((call) => Array.isArray(call) && call[0] === "crossFade" && call[2] === 0.25));
  assert.equal(controller.activeName, "walk");
});

test("controller supports one-shot clips and rejects unknown names", () => {
  const { controller, actions } = makeController();
  assert.equal(controller.play("attack", { loop: false, clampWhenFinished: true }), true);
  assert.ok(actions.get("attack").calls.some((call) => Array.isArray(call) && call[0] === "loop" && call[1] === 2200 && call[2] === 1));
  assert.equal(actions.get("attack").clampWhenFinished, true);
  assert.equal(controller.play("missing"), false);
});

test("controller clamps large frame deltas and ignores invalid updates", () => {
  const { controller, updates } = makeController();
  assert.equal(controller.update(0.5), true);
  assert.deepEqual(updates, [0.1]);
  assert.equal(controller.update(0), false);
  assert.equal(controller.update(Number.NaN), false);
});

test("dispose stops actions, uncaches the rig and prevents later updates", () => {
  const state = makeController();
  state.controller.play("idle");
  state.controller.dispose();
  assert.equal(state.uncached, state.root);
  assert.ok(state.actions.get("idle").calls.includes("stop"));
  assert.equal(state.controller.update(0.016), false);
  assert.equal(state.controller.play("walk"), false);
});

test("GLB loader wrapper returns the scene and animation clips", async () => {
  const root = { traverse() {} };
  const loader = { load(url, onLoad, onProgress) {
    assert.equal(url, "/models/entity.glb");
    onProgress({ loaded: 10, total: 20 });
    onLoad({ scene: root, animations: [{ name: "Idle" }], scenes: [root] });
  } };
  let progress = null;
  const asset = await loadRiggedAsset(loader, "/models/entity.glb", { onProgress: (event) => { progress = event; } });
  assert.equal(asset.root, root);
  assert.equal(asset.animations[0].name, "Idle");
  assert.equal(progress.loaded, 10);
});

test("GLB loader rejects invalid scenes and missing loader inputs", async () => {
  await assert.rejects(loadRiggedAsset(null, "/models/entity.glb"), TypeError);
  await assert.rejects(loadRiggedAsset({ load(_url, done) { done({ animations: [] }); } }, "/bad.glb"), TypeError);
});

test("locomotion playback rate can change without restarting the current clip",()=>{
  const {controller,actions}=makeController();
  controller.play("walk");
  assert.equal(controller.setPlaybackRate(.62),true);
  assert.equal(controller.setPlaybackRate(1.2),true);
  assert.equal(actions.get("walk").calls.filter(c=>c==="reset").length,1);
  assert.deepEqual(actions.get("walk").calls.at(-1),["timeScale",1.2]);
  assert.equal(controller.setPlaybackRate(NaN),false);
});

test('forward gait carries normalized stance phase but attacks start at frame zero',()=>{
 const {controller,actions}=makeController({clips:['Walk','Run','Attack'].map(name=>({name}))});
 for(const [name,action] of actions){
  action.getClip=()=>({duration:name==='Walk'?1.6:.8});action.time=0;
 }
 controller.play('Walk');actions.get('Walk').time=.8;controller.play('Run');
 assert.equal(actions.get('Run').time,.4);
 controller.play('Attack');assert.equal(actions.get('Attack').time,0);
});
