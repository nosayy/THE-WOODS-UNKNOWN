import {seededUnit} from "../core/run-profile.js";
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

  let seed=options.seed??0,eventCount=0;
  const sample=(channel,index)=>seed?seededUnit(seed,channel,index):random();
  const delay=()=>config.minimumDelay+sample("forest-delay",eventCount)*(config.maximumDelay-config.minimumDelay);
  let remaining=delay();

  function update(delta, { active = false, environment = "forest" } = {}) {
    const safeDelta = Number.isFinite(delta) && delta > 0 ? Math.min(delta, 0.1) : 0;
    if (!active || environment !== "forest") {
      return Object.freeze({ event: null, remaining, eventCount });
    }

    remaining -= safeDelta;
    if (remaining > 1e-9) return Object.freeze({ event: null, remaining, eventCount });

    const index = Math.min(EVENTS.length - 1, Math.floor(Math.max(0, Math.min(0.999999, sample("forest-event",eventCount))) * EVENTS.length));
    const event = EVENTS[index];
    eventCount += 1;
    remaining = delay();
    return Object.freeze({ event, remaining, eventCount });
  }

  function reset(nextSeed=seed) {
    seed=nextSeed;eventCount=0;remaining=delay();
    return getSnapshot();
  }

  function getSnapshot() {
    return Object.freeze({ remaining, eventCount });
  }

  function validate(s){return s===undefined||Boolean(s&&Number.isFinite(s.remaining)&&s.remaining>=0&&s.remaining<=config.maximumDelay&&Number.isSafeInteger(s.eventCount)&&s.eventCount>=0);}
  function restore(s){if(!validate(s))return false;if(!s){reset();return true;}remaining=s.remaining;eventCount=s.eventCount;return true;}
  return Object.freeze({ update, reset, getSnapshot,validate,restore });
}
