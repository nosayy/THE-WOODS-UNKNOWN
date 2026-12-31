// Timed consumable use. Items are consumed only after an uninterrupted action completes.
export function createConsumableSystem({
  inventory,
  health,
  itemId = "first-aid-kit",
  durationSeconds = 3,
  healingAmount = 45,
  onChange = () => {},
} = {}) {
  if (!inventory || !health) throw new TypeError("Consumable system requires inventory and health modules.");
  const safeDuration = Number.isFinite(durationSeconds) && durationSeconds > 0 ? durationSeconds : 3;
  const safeHealing = Number.isFinite(healingAmount) && healingAmount > 0 ? healingAmount : 45;
  let activeUse = null;

  function getSnapshot() {
    if (!activeUse) return { active: false, progress: 0, remaining: 0 };
    return {
      active: true,
      itemId: activeUse.itemId,
      progress: Math.min(1, activeUse.elapsed / safeDuration),
      remaining: Math.max(0, safeDuration - activeUse.elapsed),
    };
  }

  function notify(event) {
    onChange(getSnapshot(), event);
  }

  function start(slotIndex) {
    const currentHealth = health.getSnapshot();
    const slot = inventory.getSnapshot().slots[slotIndex];
    if (activeUse || currentHealth.current >= currentHealth.max
      || !Number.isInteger(slotIndex) || !slot || slot.itemId !== itemId) return false;
    activeUse = { slotIndex, itemId, elapsed: 0 };
    notify({ kind: "started" });
    return true;
  }

  function cancel(reason = "cancelled") {
    if (!activeUse) return false;
    activeUse = null;
    notify({ kind: "cancelled", reason });
    return true;
  }

  function update(delta) {
    if (!activeUse || !Number.isFinite(delta) || delta <= 0) return getSnapshot();
    activeUse.elapsed = Math.min(safeDuration, activeUse.elapsed + delta);
    if (activeUse.elapsed < safeDuration) {
      notify({ kind: "progress" });
      return getSnapshot();
    }

    const completed = activeUse;
    activeUse = null;
    if (inventory.removeFromSlot(completed.slotIndex, 1) !== 1) {
      notify({ kind: "cancelled", reason: "item-unavailable" });
      return getSnapshot();
    }
    const result = health.heal(safeHealing, { source: completed.itemId });
    notify({ kind: "completed", healing: result.healing, health: health.getSnapshot() });
    return getSnapshot();
  }

  return Object.freeze({ start, cancel, update, getSnapshot, isActive: () => Boolean(activeUse) });
}
