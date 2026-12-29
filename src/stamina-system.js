// Player stamina model. It is independent from rendering, input devices and DOM.
export const STAMINA_CONFIG = Object.freeze({
  maxStamina: 100,
  sprintDrainPerSecond: 24,
  regenerationPerSecond: 18,
  regenerationDelay: 1,
});

export function createStaminaSystem({
  maxStamina = STAMINA_CONFIG.maxStamina,
  initialStamina = maxStamina,
  sprintDrainPerSecond = STAMINA_CONFIG.sprintDrainPerSecond,
  regenerationPerSecond = STAMINA_CONFIG.regenerationPerSecond,
  regenerationDelay = STAMINA_CONFIG.regenerationDelay,
  onChange = () => {},
} = {}) {
  const safeMax = Number.isFinite(maxStamina) && maxStamina > 0 ? maxStamina : 100;
  const drainRate = Number.isFinite(sprintDrainPerSecond) && sprintDrainPerSecond > 0 ? sprintDrainPerSecond : 24;
  const regenRate = Number.isFinite(regenerationPerSecond) && regenerationPerSecond > 0 ? regenerationPerSecond : 18;
  const regenWait = Number.isFinite(regenerationDelay) && regenerationDelay >= 0 ? regenerationDelay : 1;
  let current = Number.isFinite(initialStamina) ? Math.min(safeMax, Math.max(0, initialStamina)) : safeMax;
  let delayRemaining = 0;
  let wasDraining = false;
  let isRecovering = false;

  function getSnapshot() {
    return Object.freeze({
      current,
      max: safeMax,
      ratio: current / safeMax,
      exhausted: current <= 0,
      sprintAvailable: current > 0,
      regenerating: isRecovering,
    });
  }

  function update(delta, { draining = false, recovering = true, active = true } = {}) {
    if (!Number.isFinite(delta) || delta <= 0) return getSnapshot();
    const previous = current;
    const shouldDrain = Boolean(active && draining && current > 0);
    if (shouldDrain) {
      current = Math.max(0, current - drainRate * delta);
      delayRemaining = regenWait;
    } else if (active && recovering) {
      delayRemaining = Math.max(0, delayRemaining - delta);
      if (delayRemaining <= 0 && current < safeMax) {
        current = Math.min(safeMax, current + regenRate * delta);
      }
    }
    wasDraining = shouldDrain;
    isRecovering = Boolean(active && recovering && !shouldDrain && delayRemaining <= 0 && current < safeMax);
    if (Math.abs(current - previous) > 0.0001) onChange(getSnapshot());
    return getSnapshot();
  }

  function restore(snapshot) {
    if (!snapshot || snapshot.max !== safeMax || !Number.isFinite(snapshot.current)
      || snapshot.current < 0 || snapshot.current > safeMax) return false;
    current = snapshot.current;
    delayRemaining = 0;
    wasDraining = false;
    isRecovering = false;
    onChange(getSnapshot());
    return true;
  }

  return Object.freeze({
    getSnapshot,
    canSprint: () => current > 0,
    update,
    restore,
  });
}
