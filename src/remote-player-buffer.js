const DEFAULTS = Object.freeze({
  interpolationDelayMs: 100,
  maxSnapshots: 24,
  maxExtrapolationMs: 150,
  staleAfterMs: 1500,
});
const finiteVector = (value, length) => Array.isArray(value) && value.length === length
  && value.every(Number.isFinite);
function validSnapshot(snapshot) {
  return snapshot !== null && typeof snapshot === "object"
    && Number.isSafeInteger(snapshot.tick) && snapshot.tick >= 0
    && finiteVector(snapshot.position, 3) && finiteVector(snapshot.rotation, 2)
    && finiteVector(snapshot.velocity, 3)
    && snapshot.position.every((value) => Math.abs(value) <= 10_000)
    && snapshot.velocity.every((value) => Math.abs(value) <= 20)
    && Math.abs(snapshot.rotation[0]) <= Math.PI
    && Math.abs(snapshot.rotation[1]) <= 1.6
    && typeof snapshot.grounded === "boolean"
    && typeof snapshot.moving === "boolean"
    && typeof snapshot.sprinting === "boolean"
    && (snapshot.crouching === undefined || typeof snapshot.crouching === "boolean")
    && (snapshot.flashlightOn === undefined || typeof snapshot.flashlightOn === "boolean")
    && !(snapshot.crouching === true && snapshot.sprinting);
}
function shortestAngle(from, to, amount) {
  const difference = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + difference * amount;
}
function copySnapshot(snapshot, receivedAt) {
  return {
    tick: snapshot.tick,
    position: [...snapshot.position],
    rotation: [...snapshot.rotation],
    velocity: [...snapshot.velocity],
    grounded: snapshot.grounded,
    moving: snapshot.moving,
    sprinting: snapshot.sprinting,
    crouching: snapshot.crouching === true,
    flashlightOn: snapshot.flashlightOn !== false,
    receivedAt,
  };
}
export function createRemotePlayerBuffer({
  interpolationDelayMs = DEFAULTS.interpolationDelayMs,
  maxSnapshots = DEFAULTS.maxSnapshots,
  maxExtrapolationMs = DEFAULTS.maxExtrapolationMs,
  staleAfterMs = DEFAULTS.staleAfterMs,
  now = () => Date.now(),
} = {}) {
  if (![interpolationDelayMs, maxSnapshots, maxExtrapolationMs, staleAfterMs].every(Number.isFinite)
    || interpolationDelayMs < 0 || !Number.isInteger(maxSnapshots) || maxSnapshots < 2
    || maxSnapshots > 128 || maxExtrapolationMs < 0 || staleAfterMs <= maxExtrapolationMs
    || typeof now !== "function") {
    throw new TypeError("Neplatná konfigurácia bufferu vzdialeného hráča.");
  }
  let snapshots = [];
  function push(snapshot, receivedAt = now()) {
    if (!validSnapshot(snapshot) || !Number.isFinite(receivedAt) || receivedAt < 0) return false;
    const latest = snapshots[snapshots.length - 1];
    if (latest && snapshot.tick <= latest.tick) return false;
    snapshots.push(copySnapshot(snapshot, receivedAt));
    if (snapshots.length > maxSnapshots) snapshots.splice(0, snapshots.length - maxSnapshots);
    return true;
  }
  function sample(currentTime = now()) {
    if (!Number.isFinite(currentTime) || currentTime < 0 || snapshots.length === 0) return null;
    const latest = snapshots[snapshots.length - 1];
    if (currentTime - latest.receivedAt > staleAfterMs) return null;
    const targetTime = currentTime - interpolationDelayMs;
    if (targetTime <= snapshots[0].receivedAt) return copySnapshot(snapshots[0], snapshots[0].receivedAt);
    for (let index = 0; index < snapshots.length - 1; index += 1) {
      const older = snapshots[index];
      const newer = snapshots[index + 1];
      if (targetTime < older.receivedAt || targetTime > newer.receivedAt) continue;
      const span = Math.max(1, newer.receivedAt - older.receivedAt);
      const amount = Math.max(0, Math.min(1, (targetTime - older.receivedAt) / span));
      if((older.position[2]>400)!==(newer.position[2]>400)){
        const frame=amount<1?older:newer;return copySnapshot(frame,frame.receivedAt);
      }
      return {
        tick: Math.round(older.tick + (newer.tick - older.tick) * amount),
        position: older.position.map((value, axis) => value + (newer.position[axis] - value) * amount),
        rotation: older.rotation.map((value, axis) => shortestAngle(value, newer.rotation[axis], amount)),
        velocity: older.velocity.map((value, axis) => value + (newer.velocity[axis] - value) * amount),
        grounded: amount < 0.5 ? older.grounded : newer.grounded,
        moving: amount < 0.5 ? older.moving : newer.moving,
        sprinting: amount < 0.5 ? older.sprinting : newer.sprinting,
        crouching: amount < 0.5 ? older.crouching : newer.crouching,
        flashlightOn: amount < 0.5 ? older.flashlightOn : newer.flashlightOn,
        receivedAt: targetTime,
      };
    }
    const elapsedMs = Math.max(0, Math.min(maxExtrapolationMs, targetTime - latest.receivedAt));
    const seconds = elapsedMs / 1000;
    return {
      ...copySnapshot(latest, latest.receivedAt),
      position: latest.position.map((value, axis) => value + latest.velocity[axis] * seconds),
    };
  }
  function latest(currentTime=now()){
    const item=snapshots.at(-1);
    if(!item||!Number.isFinite(currentTime)||currentTime<0||currentTime-item.receivedAt>staleAfterMs)return null;
    return copySnapshot(item,item.receivedAt);
  }
  function reset() { snapshots = []; }
  function getSnapshot() { return Object.freeze({ count: snapshots.length, latestTick: snapshots.at(-1)?.tick ?? null }); }
  return Object.freeze({ push, sample, latest, reset, getSnapshot });
}
