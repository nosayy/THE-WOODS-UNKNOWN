// Shared proximity-based interaction registry. UI remains a single contextual prompt.
export function createInteractionSystem({ onTargetChange = () => {}, onInteracted = () => {} } = {}) {
  const targets = new Map();
  let current = null;
  let currentPromptSignature = null;
  let active = false;
  let lastPlayerPosition = null;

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
    const nextTarget = next ?? null;
    const nextPrompt = nextTarget?.getPrompt() ?? null;
    const signature = nextPrompt
      ? [nextPrompt.description, nextPrompt.actionLabel, nextPrompt.disabled, nextPrompt.ariaLabel].join("|")
      : null;
    const changed = current?.id !== nextTarget?.id || currentPromptSignature !== signature;
    current = nextTarget;
    currentPromptSignature = signature;
    if (changed) onTargetChange(current);
  }

  function update(playerPosition, isActive = true) {
    active = isActive;
    lastPlayerPosition = playerPosition ? { x: playerPosition.x, z: playerPosition.z } : null;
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
    if (!active || !current || !lastPlayerPosition || !current.isVisible()) return false;
    const position = current.getPosition();
    if (!position) return false;
    const distance = Math.hypot(lastPlayerPosition.x - position.x, lastPlayerPosition.z - position.z);
    if (distance > current.radius) return false;
    if (current.getPrompt().disabled) return false;
    // Re-check visibility and range at activation time to reject stale taps.
    const id=current.id, point={x:position.x,z:position.z};
    if(current.action()===false)return false;
    onInteracted({id,position:point});
    return true;
  }

  function getCurrent() {
    return current;
  }

  return Object.freeze({ register, update, interact, getCurrent, positionOf: id=>targets.get(id)?.getPosition()??null });
}
