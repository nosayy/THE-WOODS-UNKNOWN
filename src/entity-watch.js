const DEFAULTS = Object.freeze({
  holdAfterSeconds: 0.55,
  slipDuration: 1.8,
  slipSpeedMultiplier: 1.12,
});

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function createEntityWatchBehavior(options = {}) {
  const config = { ...DEFAULTS, ...options };
  if (!Object.values(config).every(Number.isFinite)
    || config.holdAfterSeconds < 0
    || config.slipDuration <= 0
    || config.slipSpeedMultiplier < 1
    || config.slipSpeedMultiplier > 1.35) {
    throw new TypeError("Neplatná konfigurácia správania sledujúcej entity.");
  }

  let watchedTime = 0;
  let slipTime = 0;
  let wasWatched = false;

  function update(delta, {
    watched = false,
    hasCover = false,
    canSeePlayer = false,
  } = {}) {
    const safeDelta = Number.isFinite(delta) && delta > 0 ? Math.min(delta, 0.1) : 0;
    const visibleToPlayer = watched && !hasCover;

    if (visibleToPlayer) {
      watchedTime += safeDelta;
      wasWatched = true;
      slipTime = 0;
    } else {
      watchedTime = 0;
      if (wasWatched) {
        slipTime = Math.min(config.slipDuration, slipTime + safeDelta);
        if (slipTime >= config.slipDuration) wasWatched = false;
      }
    }

    const holding = visibleToPlayer && watchedTime >= config.holdAfterSeconds;
    const slipping = !visibleToPlayer && wasWatched && slipTime > 0;
    const speedMultiplier = holding ? 0
      : slipping ? config.slipSpeedMultiplier
        : 1;

    return Object.freeze({
      phase: holding ? "observed" : slipping ? "slipping-away" : "stalking",
      speedMultiplier,
      watchedTime,
      slipTime,
      usesLastKnownPosition: slipping && !canSeePlayer,
    });
  }

  function reset() {
    watchedTime = 0;
    slipTime = 0;
    wasWatched = false;
    return getSnapshot();
  }

  function getSnapshot() {
    return Object.freeze({ watchedTime, slipTime, wasWatched });
  }

  return Object.freeze({ update, reset, getSnapshot });
}
