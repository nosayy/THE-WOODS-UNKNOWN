// Bridges gameplay presentation phases to imported rig clips.
// AI/network state remains authoritative; this module only selects visual actions.
// Meshy/Mixamo libraries commonly use gerund names (Walking/Running), while
// the project's authored asset contract uses short canonical names (Walk/Run).
const PHASE_CLIP_CANDIDATES = Object.freeze({
  watching: Object.freeze(["Idle", "Idle_1", "Standing Idle"]),
  stalking: Object.freeze(["Walk", "Walking", "Walk Forward"]),
  chasing: Object.freeze(["Run", "Running", "Run Forward", "Sprint"]),
  attacking: Object.freeze(["Attack", "Attacking", "Punch", "Claw Attack"]),
  dead: Object.freeze(["Dead", "Death", "Dying"]),
});

function resolvePhaseClip(clipNames, phase) {
  if (!Array.isArray(clipNames)) return null;
  const candidates = PHASE_CLIP_CANDIDATES[phase] ?? PHASE_CLIP_CANDIDATES.watching;
  return candidates.find((name) => clipNames.includes(name)) ?? null;
}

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
  let activeClipName = null;
  let usingRig = false;

  function setController(nextController) {
    if (rigController && rigController !== nextController) rigController.stop?.();
    rigController = nextController ?? null;
    activePhase = null;
    activeClipName = null;
    usingRig = false;
  }

  function update({ elapsed, swayTime = 0, phase = "stalking", delta = 0, speed } = {}) {
    // Movement speed is measured from the real world transform; a slow
    // stalk must not play a full-speed running cycle.
    const locomotion=Number.isFinite(speed)&&(phase==="stalking"||phase==="chasing");
    const rate=locomotion?Math.max(.35,Math.min(1.65,speed/(phase==="stalking"?1.15:3.2))):phase==="attacking"?2.8/2.13:1;
    const clipName = resolvePhaseClip(rigController?.clipNames, phase);

    if (clipName) {
      if (!usingRig || activePhase !== phase || activeClipName !== clipName
        || rigController.activeName !== clipName) {
        const once = phase === "attacking" || phase === "dead";
        const started = rigController.play(clipName, { loop: !once, clampWhenFinished: once, timeScale: rate });
        if (!started) {
          usingRig = false;
          activePhase = null;
          activeClipName = null;
          fallback(entity, { elapsed, swayTime, phase });
          return "fallback";
        }
      }
      usingRig = true;
      activePhase = phase;
      activeClipName = clipName;
      if(locomotion)rigController.setPlaybackRate?.(rate);
      rigController.update(delta);
      return "rig";
    }

    if (usingRig) rigController?.stop?.();
    usingRig = false;
    activePhase = phase;
    activeClipName = null;
    fallback(entity, { elapsed, swayTime, phase });
    return "fallback";
  }

  function dispose() {
    rigController?.dispose?.();
    rigController = null;
    activePhase = null;
    activeClipName = null;
    usingRig = false;
  }

  return Object.freeze({ update, setController, dispose });
}
