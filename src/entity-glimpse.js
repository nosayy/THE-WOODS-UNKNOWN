const DEFAULTS = Object.freeze({
  minimumDistance: 11,
  maximumDistance: 24,
  peripheralFacingMin: 0.1,
  peripheralFacingMax: 0.32,
  glimpseDuration: 0.62,
  minimumCooldown: 13,
  maximumCooldown: 22,
});

export function createEntityGlimpse(options = {}) {
  const config = { ...DEFAULTS, ...options };
  const random = typeof options.random === "function" ? options.random : Math.random;
  const numeric = Object.entries(config).filter(([key]) => key !== "random").map(([, value]) => value);
  if (!numeric.every(Number.isFinite)
    || config.minimumDistance < 0 || config.maximumDistance <= config.minimumDistance
    || config.peripheralFacingMin < -1 || config.peripheralFacingMax > 1
    || config.peripheralFacingMax <= config.peripheralFacingMin
    || config.glimpseDuration <= 0
    || config.minimumCooldown <= config.glimpseDuration
    || config.maximumCooldown < config.minimumCooldown) {
    throw new TypeError("Neplatná konfigurácia krátkeho zjavenia entity.");
  }

  let cooldown = nextCooldown();
  let visibleTime = 0;
  let glimpseCount = 0;

  function nextCooldown() {
    return config.minimumCooldown + Math.max(0, Math.min(0.999999, random()))
      * (config.maximumCooldown - config.minimumCooldown);
  }

  function update(delta, {
    active = false,
    facing = -1,
    hasCover = true,
    distance = Number.POSITIVE_INFINITY,
  } = {}) {
    const safeDelta = Number.isFinite(delta) && delta > 0 ? Math.min(delta, 0.1) : 0;
    const valid = active && !hasCover && Number.isFinite(distance)
      && distance >= config.minimumDistance && distance <= config.maximumDistance
      && Number.isFinite(facing)
      && facing >= config.peripheralFacingMin && facing < config.peripheralFacingMax;

    if (!active) {
      visibleTime = 0;
      return Object.freeze({ visible: false, cooldown, glimpseCount });
    }

    if (visibleTime > 0) {
      if (!valid) visibleTime = 0;
      else visibleTime = Math.max(0, visibleTime - safeDelta);
      if (visibleTime > 0) return Object.freeze({ visible: true, cooldown, glimpseCount });
    }

    cooldown = Math.max(0, cooldown - safeDelta);
    if (cooldown <= 0 && valid) {
      visibleTime = config.glimpseDuration;
      glimpseCount += 1;
      cooldown = nextCooldown();
      return Object.freeze({ visible: true, cooldown, glimpseCount });
    }

    return Object.freeze({ visible: false, cooldown, glimpseCount });
  }

  function reset() {
    cooldown = nextCooldown();
    visibleTime = 0;
    glimpseCount = 0;
    return getSnapshot();
  }

  function getSnapshot() {
    return Object.freeze({ cooldown, visibleTime, glimpseCount });
  }

  return Object.freeze({ update, reset, getSnapshot });
}
