// Player health model. Gameplay state is independent from HUD and damage sources.
export const HEALTH_CONFIG = Object.freeze({
  maxHealth: 100,
  injuredAtOrBelow: 65,
  criticalAtOrBelow: 30,
});

function getCondition(current, config) {
  if (current <= 0) return "incapacitated";
  if (current <= config.criticalAtOrBelow) return "critical";
  if (current <= config.injuredAtOrBelow) return "injured";
  return "healthy";
}

export function createHealthSystem({
  maxHealth = HEALTH_CONFIG.maxHealth,
  initialHealth = maxHealth,
  config = HEALTH_CONFIG,
  onChange = () => {},
} = {}) {
  const safeMax = Number.isFinite(maxHealth) && maxHealth > 0 ? maxHealth : HEALTH_CONFIG.maxHealth;
  let current = Number.isFinite(initialHealth)
    ? Math.min(safeMax, Math.max(0, initialHealth))
    : safeMax;

  function getSnapshot() {
    return {
      current,
      max: safeMax,
      ratio: current / safeMax,
      condition: getCondition(current, config),
      incapacitated: current <= 0,
    };
  }

  function notify(event) {
    onChange(getSnapshot(), event);
  }

  function applyDamage(amount, { type = "unknown", source = "unknown" } = {}) {
    const requested = Number(amount);
    if (!Number.isFinite(requested) || requested <= 0 || current <= 0) {
      return { applied: false, damage: 0, ...getSnapshot() };
    }
    const previous = current;
    current = Math.max(0, current - requested);
    const damage = previous - current;
    const event = { kind: "damage", type, source, amount: damage, previous };
    notify(event);
    return { applied: true, damage, ...getSnapshot() };
  }

  function heal(amount, { source = "unknown" } = {}) {
    const requested = Number(amount);
    if (!Number.isFinite(requested) || requested <= 0 || current <= 0) {
      return { applied: false, healing: 0, ...getSnapshot() };
    }
    const previous = current;
    current = Math.min(safeMax, current + requested);
    const healing = current - previous;
    if (healing <= 0) return { applied: false, healing: 0, ...getSnapshot() };
    notify({ kind: "healing", source, amount: healing, previous });
    return { applied: true, healing, ...getSnapshot() };
  }

  function restore(snapshot) {
    if (!snapshot || snapshot.max !== safeMax || !Number.isFinite(snapshot.current)
      || snapshot.current < 0 || snapshot.current > safeMax) return false;
    current = snapshot.current;
    notify({ kind: "restore" });
    return true;
  }

  notify({ kind: "initialize" });
  return Object.freeze({ getSnapshot, applyDamage, heal, restore });
}
