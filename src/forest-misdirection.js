const EVENTS = Object.freeze(["branch", "rustle", "creak"]);

const DEFAULTS = Object.freeze({
  minimumDelay: 18,
  maximumDelay: 34,
});

export function createForestMisdirection(options = {}) {
  const config = { ...DEFAULTS, ...options };
  const random = typeof options.random === "function" ? options.random : Math.random;
  if (![config.minimumDelay, config.maximumDelay].every(Number.isFinite)
    || config.minimumDelay <= 0 || config.maximumDelay < config.minimumDelay) {
    throw new TypeError("Neplatné intervaly lesných zvukových klamov.");
  }

  let remaining = config.minimumDelay + random() * (config.maximumDelay - config.minimumDelay);
  let eventCount = 0;

  function update(delta, { active = false, environment = "forest" } = {}) {
    const safeDelta = Number.isFinite(delta) && delta > 0 ? Math.min(delta, 0.1) : 0;
    if (!active || environment !== "forest") {
      return Object.freeze({ event: null, remaining, eventCount });
    }

    remaining -= safeDelta;
    if (remaining > 1e-9) return Object.freeze({ event: null, remaining, eventCount });

    const index = Math.min(EVENTS.length - 1, Math.floor(Math.max(0, Math.min(0.999999, random())) * EVENTS.length));
    const event = EVENTS[index];
    eventCount += 1;
    remaining = config.minimumDelay + random() * (config.maximumDelay - config.minimumDelay);
    return Object.freeze({ event, remaining, eventCount });
  }

  function reset() {
    remaining = config.minimumDelay + random() * (config.maximumDelay - config.minimumDelay);
    eventCount = 0;
    return getSnapshot();
  }

  function getSnapshot() {
    return Object.freeze({ remaining, eventCount });
  }

  return Object.freeze({ update, reset, getSnapshot });
}
