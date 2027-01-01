// Runtime controller for Blender-exported glTF/GLB rigs.
// Three.js objects are injected so this module stays deterministic and easy to test.
export function loadRiggedAsset(loader, url, { onProgress } = {}) {
  if (!loader || typeof loader.load !== "function" || typeof url !== "string" || !url.trim()) {
    return Promise.reject(new TypeError("A loader and non-empty asset URL are required."));
  }
  return new Promise((resolve, reject) => {
    loader.load(url, (gltf) => {
      const root = gltf?.scene;
      if (!root || typeof root.traverse !== "function") {
        reject(new TypeError("The glTF asset does not contain a valid scene root."));
        return;
      }
      resolve({
        root,
        animations: Array.isArray(gltf.animations) ? gltf.animations : [],
        scenes: Array.isArray(gltf.scenes) ? gltf.scenes : [root],
        asset: gltf.asset ?? null,
      });
    }, (event) => {
      if (typeof onProgress === "function") onProgress(event);
    }, reject);
  });
}

export function createRiggedModelController({
  root,
  mixer,
  clips = [],
  fadeDuration = 0.18,
  repeatMode,
  onceMode,
} = {}) {
  if (!root || !mixer || typeof mixer.clipAction !== "function"
    || typeof mixer.update !== "function") {
    throw new TypeError("A rig root and a compatible animation mixer are required.");
  }
  if (!Array.isArray(clips)) throw new TypeError("Animation clips must be an array.");
  const safeFade = Number.isFinite(fadeDuration) ? Math.max(0, fadeDuration) : 0.18;
  const actions = new Map();
  for (const clip of clips) {
    if (!clip || typeof clip.name !== "string" || !clip.name.trim()) continue;
    if (actions.has(clip.name)) continue;
    actions.set(clip.name, mixer.clipAction(clip, root));
  }
  let activeName = null;
  let disposed = false;

  function getAction(name) {
    if (disposed) return null;
    return actions.get(name) ?? null;
  }

  function play(name, options = {}) {
    const next = getAction(name);
    if (!next) return false;
    const previous = activeName ? getAction(activeName) : null;
    const duration = Number.isFinite(options.fadeDuration)
      ? Math.max(0, options.fadeDuration)
      : safeFade;

    if (previous === next) {
      next.paused = false;
      next.play();
      return true;
    }

    // Transfer the normalized stance cycle only between forward gaits.
    const forward=n=>n==="Walk"||n==="Run"||n==="Crawl";
    const source=previous?.getClip?.()?.duration, target=next.getClip?.()?.duration;
    const phase=forward(activeName)&&forward(name)&&source>0&&target>0&&Number.isFinite(previous.time)
      ? (previous.time%source)/source : 0;
    next.reset();
    if(phase>0)next.time=phase*target;
    if (typeof next.setEffectiveTimeScale === "function") {
      next.setEffectiveTimeScale(Number.isFinite(options.timeScale) ? options.timeScale : 1);
    }
    if (typeof next.setEffectiveWeight === "function") next.setEffectiveWeight(1);
    if (typeof next.setLoop === "function" && repeatMode !== undefined && onceMode !== undefined) {
      const repeats = options.loop === false ? 1 : Infinity;
      next.setLoop(options.loop === false ? onceMode : repeatMode, repeats);
    }
    next.clampWhenFinished = options.clampWhenFinished === true;
    next.play();

    if (previous && duration > 0 && typeof next.crossFadeFrom === "function") {
      next.crossFadeFrom(previous, duration, false);
    } else if (previous && typeof previous.stop === "function") {
      previous.stop();
    }
    activeName = name;
    return true;
  }

  function setPlaybackRate(rate){
    const action=activeName?getAction(activeName):null;
    if(!action||!Number.isFinite(rate)||rate<=0||typeof action.setEffectiveTimeScale!=="function")return false;
    action.setEffectiveTimeScale(rate);
    return true;
  }
  // Correction for a network/simulation-authoritative contact instant.
  // Seek only the active action; fading and the mixer remain intact.
  function seek(time){
    const action=activeName?getAction(activeName):null;
    if(!action||!Number.isFinite(time)||time<0||typeof action.getClip!=='function')return false;
    action.time=Math.min(action.getClip().duration,time);
    mixer.update(0);
    return true;
  }

  function update(delta) {
    if (disposed || !Number.isFinite(delta) || delta <= 0) return false;
    mixer.update(Math.min(delta, 0.1));
    return true;
  }

  function stop() {
    if (disposed) return;
    for (const action of actions.values()) action.stop?.();
    activeName = null;
  }

  function dispose() {
    if (disposed) return;
    stop();
    mixer.uncacheRoot?.(root);
    actions.clear();
    disposed = true;
  }

  return Object.freeze({
    play,
    setPlaybackRate,
    seek,
    update,
    stop,
    dispose,
    get activeName() { return activeName; },
    get clipNames() { return [...actions.keys()]; },
  });
}
