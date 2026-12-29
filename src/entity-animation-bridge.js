// Bridges gameplay presentation phases to imported rig clips.
// AI/network state remains authoritative; this module only selects visual actions.
const PHASE_CLIP = Object.freeze({
  watching: "Idle",
  stalking: "Walk",
  attacking: "Attack",
});

export function createEntityAnimationBridge({
  entity,
  fallback,
  controller = null,
} = {}) {
  if (!entity || typeof fallback !== "function") {
    throw new TypeError("An entity and procedural fallback are required.");
  }
  let rigController = controller;
  let activePhase = null;
  let usingRig = false;

  function setController(nextController) {
    if (rigController && rigController !== nextController) rigController.stop?.();
    rigController = nextController ?? null;
    activePhase = null;
    usingRig = false;
  }

  function update({ elapsed, swayTime = 0, phase = "stalking", delta = 0 } = {}) {
    const clipName = PHASE_CLIP[phase] ?? "Idle";
    const available = rigController?.clipNames?.includes(clipName) === true;

    if (available) {
      if (!usingRig || activePhase !== phase || rigController.activeName !== clipName) {
        const started = rigController.play(clipName);
        if (!started) {
          usingRig = false;
          activePhase = null;
          fallback(entity, { elapsed, swayTime, phase });
          return "fallback";
        }
      }
      usingRig = true;
      activePhase = phase;
      rigController.update(delta);
      return "rig";
    }

    if (usingRig) rigController?.stop?.();
    usingRig = false;
    activePhase = phase;
    fallback(entity, { elapsed, swayTime, phase });
    return "fallback";
  }

  function dispose() {
    rigController?.dispose?.();
    rigController = null;
    activePhase = null;
    usingRig = false;
  }

  return Object.freeze({ update, setController, dispose });
}
