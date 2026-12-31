const DEFAULTS = Object.freeze({
  nearDistance: 8,
  farDistance: 20,
  buildRate: 0.22,
  releaseRate: 0.16,
  fastestMultiplier: 1.06,
  slowestMultiplier: 0.78,
});

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function createEntityDirector(options = {}) {
  const config = { ...DEFAULTS, ...options };
  if (!Object.values(config).every(Number.isFinite)
    || config.nearDistance < 0 || config.farDistance <= config.nearDistance
    || config.buildRate <= 0 || config.releaseRate <= 0
    || config.fastestMultiplier <= 0 || config.slowestMultiplier <= 0
    || config.slowestMultiplier > config.fastestMultiplier) {
    throw new TypeError("Neplatná konfigurácia riadenia napätia entity.");
  }

  let tension = 0;

  function update(delta, { active = false, entityDistance = Infinity } = {}) {
    const safeDelta = Number.isFinite(delta) && delta > 0 ? Math.min(delta, 0.1) : 0;
    const validDistance = Number.isFinite(entityDistance) && entityDistance >= 0;
    const targetTension = active && validDistance
      ? 1 - clamp((entityDistance - config.nearDistance)
        / (config.farDistance - config.nearDistance), 0, 1)
      : 0;
    const rate = targetTension > tension ? config.buildRate : config.releaseRate;
    tension += (targetTension - tension) * Math.min(1, safeDelta * rate);
    tension = clamp(tension, 0, 1);
    return getSnapshot();
  }

  function getSnapshot() {
    const phase = tension >= 0.72 ? "release" : tension >= 0.28 ? "build" : "calm";
    const speedMultiplier = config.fastestMultiplier
      + (config.slowestMultiplier - config.fastestMultiplier) * tension;
    return Object.freeze({ tension, phase, speedMultiplier });
  }

  function reset() {
    tension = 0;
    return getSnapshot();
  }

  return Object.freeze({ update, getSnapshot, reset });
}
