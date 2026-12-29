// Shared proximity-based interaction registry. UI remains a single contextual prompt.
export function createInteractionSystem({ onTargetChange = () => {} } = {}) {
  const targets = new Map();
  let current = null;
  let active = false;

  function register(definition) {
    if (!definition || typeof definition.id !== "string" || typeof definition.getPosition !== "function"
      || typeof definition.action !== "function") {
      throw new TypeError("Interakčný objekt potrebuje id, getPosition a action.");
    }
    const target = {
      id: definition.id,
      priority: Number.isFinite(definition.priority) ? definition.priority : 0,
      radius: Number.isFinite(definition.radius) && definition.radius > 0 ? definition.radius : 2.5,
      getPosition: definition.getPosition,
      isVisible: definition.isVisible ?? (() => true),
      getPrompt: definition.getPrompt ?? (() => ({
        description: "INTERAKCIA",
        actionLabel: "POUŽIŤ",
        disabled: false,
        ariaLabel: "Použiť objekt",
      })),
      action: definition.action,
    };
    targets.set(target.id, target);
    return () => {
      targets.delete(target.id);
      if (current?.id === target.id) setCurrent(null);
    };
  }

  function setCurrent(next) {
    const previousPrompt = current?.getPrompt();
    const nextPrompt = next?.getPrompt();
    const changed = current?.id !== next?.id
      || previousPrompt?.description !== nextPrompt?.description
      || previousPrompt?.actionLabel !== nextPrompt?.actionLabel
      || previousPrompt?.disabled !== nextPrompt?.disabled
      || previousPrompt?.ariaLabel !== nextPrompt?.ariaLabel;
    current = next ?? null;
    if (changed) onTargetChange(current);
  }

  function update(playerPosition, isActive = true) {
    active = isActive;
    if (!active) {
      setCurrent(null);
      return null;
    }
    let nearest = null;
    let nearestDistance = Infinity;
    for (const target of targets.values()) {
      if (!target.isVisible()) continue;
      const position = target.getPosition();
      if (!position || !Number.isFinite(position.x) || !Number.isFinite(position.z)) continue;
      const distance = Math.hypot(playerPosition.x - position.x, playerPosition.z - position.z);
      if (distance > target.radius) continue;
      if (distance < nearestDistance - 0.001
        || (Math.abs(distance - nearestDistance) <= 0.001 && target.priority > (nearest?.priority ?? -Infinity))) {
        nearest = target;
        nearestDistance = distance;
      }
    }
    setCurrent(nearest);
    return current;
  }

  function interact() {
    if (!active || !current || !current.isVisible()) return false;
    const position = current.getPosition();
    if (!position) return false;
    const prompt = current.getPrompt();
    if (prompt.disabled) return false;
    // Re-check range at activation time so a stale prompt cannot trigger an action.
    return current.action() !== false;
  }

  function getCurrent() {
    return current;
  }

  return Object.freeze({ register, update, interact, getCurrent });
}
