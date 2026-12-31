const ENTITY_STATES = new Set(["dormant", "roaming", "listening", "investigating", "chasing", "attacking", "retreating", "defeated"]);
const PHASES = new Set(["hidden", "watching", "stalking", "attacking"]);
const VISUAL_PHASES=new Set(["watching","stalking","chasing","attacking","listening","searching","roaring","staggering","retreating","crawling","turn-left","turn-right"]);
const ATTACK_CLIPS=new Set(["Attack","Pounce"]);
const VOICE_CUES=new Set(["mimic","growl","light-warning"]);
export function validEntityPresentation(s){
  return (s.visualPhase===undefined||VISUAL_PHASES.has(s.visualPhase))
    &&(s.attackClip===undefined||ATTACK_CLIPS.has(s.attackClip))
    &&(s.attackTime===undefined||(Number.isFinite(s.attackTime)&&s.attackTime>=0&&s.attackTime<=2.8))
    &&(s.voiceCue===undefined||VOICE_CUES.has(s.voiceCue))
    &&(s.voiceCueSeq===undefined||Number.isSafeInteger(s.voiceCueSeq)&&s.voiceCueSeq>=0);
}

function validSnapshot(s) {
  return s && typeof s === "object" && Number.isSafeInteger(s.tick) && s.tick >= 0
    && Array.isArray(s.position) && s.position.length === 3
    && s.position.every((v) => Number.isFinite(v) && Math.abs(v) <= 10_000)
    && Array.isArray(s.rotation) && s.rotation.length === 1
    && Number.isFinite(s.rotation[0]) && Math.abs(s.rotation[0]) <= Math.PI
    && typeof s.visible === "boolean" && ENTITY_STATES.has(s.state)
    && Number.isFinite(s.alertLevel) && s.alertLevel >= 0 && s.alertLevel <= 1
    && PHASES.has(s.phase)&&validEntityPresentation(s);
}
const lerpAngle = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
export function createEntitySnapshotBuffer({ interpolationDelayMs = 100, maxSnapshots = 20, staleAfterMs = 1500, now = () => Date.now() } = {}) {
  if (![interpolationDelayMs, maxSnapshots, staleAfterMs].every(Number.isFinite)
    || interpolationDelayMs < 0 || !Number.isInteger(maxSnapshots) || maxSnapshots < 2
    || maxSnapshots > 128 || staleAfterMs <= interpolationDelayMs || typeof now !== "function") {
    throw new TypeError("Neplatná konfigurácia bufferu entity.");
  }
  let snapshots = [];
  function push(snapshot, receivedAt = now()) {
    if (!validSnapshot(snapshot) || !Number.isFinite(receivedAt) || receivedAt < 0) return false;
    if (snapshots.length && snapshot.tick <= snapshots[snapshots.length - 1].tick) return false;
    snapshots.push({ ...snapshot, position: [...snapshot.position], rotation: [...snapshot.rotation], receivedAt });
    if (snapshots.length > maxSnapshots) snapshots.splice(0, snapshots.length - maxSnapshots);
    return true;
  }
  function sample(currentTime = now()) {
    if (!Number.isFinite(currentTime) || currentTime < 0 || !snapshots.length) return null;
    const latest = snapshots[snapshots.length - 1];
    if (currentTime - latest.receivedAt > staleAfterMs) return null;
    const target = currentTime - interpolationDelayMs;
    if (target <= snapshots[0].receivedAt) return { ...snapshots[0], position: [...snapshots[0].position], rotation: [...snapshots[0].rotation] };
    for (let i = 0; i < snapshots.length - 1; i += 1) {
      const a = snapshots[i], b = snapshots[i + 1];
      if (target < a.receivedAt || target > b.receivedAt) continue;
      const t = Math.max(0, Math.min(1, (target - a.receivedAt) / Math.max(1, b.receivedAt - a.receivedAt)));
      if((a.position[2]>400)!==(b.position[2]>400)){
        const frame=t<1?a:b;return {...frame,position:[...frame.position],rotation:[...frame.rotation]};
      }
      const selected=t<.5?a:b;
      const interpolatable=a.state==="attacking"&&b.state==="attacking"&&a.attackClip===b.attackClip&&Number.isFinite(a.attackTime)&&Number.isFinite(b.attackTime)&&b.attackTime>=a.attackTime;
      const attackTime=interpolatable?a.attackTime+(b.attackTime-a.attackTime)*t:selected.attackTime;
      return {
        ...(selected.visualPhase!==undefined?{visualPhase:selected.visualPhase}:{}),
        ...(selected.attackClip!==undefined?{attackClip:selected.attackClip}:{}),
        ...(attackTime!==undefined?{attackTime}:{}),
        ...(selected.voiceCue!==undefined?{voiceCue:selected.voiceCue}:{}),
        ...(selected.voiceCueSeq!==undefined?{voiceCueSeq:selected.voiceCueSeq}:{}),
        tick: Math.round(a.tick + (b.tick - a.tick) * t),
        position: a.position.map((v, axis) => v + (b.position[axis] - v) * t),
        rotation: [lerpAngle(a.rotation[0], b.rotation[0], t)],
        visible: t < 0.5 ? a.visible : b.visible,
        state: t < 0.5 ? a.state : b.state,
        alertLevel: a.alertLevel + (b.alertLevel - a.alertLevel) * t,
        phase: t < 0.5 ? a.phase : b.phase,
        receivedAt: target,
      };
    }
    return { ...latest, position: [...latest.position], rotation: [...latest.rotation] };
  }
  function reset() { snapshots = []; }
  function getSnapshot() { return Object.freeze({ count: snapshots.length, latestTick: snapshots.at(-1)?.tick ?? null }); }
  return Object.freeze({ push, sample, reset, getSnapshot });
}
